import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { body, validationResult } from "express-validator";
import { Therapist, Client, Availability, Session, SessionNote, Payment, SubscriptionTierConfig } from "./models/index.js";
import { requireAuth } from "./middleware/auth.js";
import { canAccess } from "./services/entitlementService.js";
import { notify } from "./services/notificationService.js";
import { makeSlug } from "./utils/slug.js";

const app=express();
const origins=(process.env.CLIENT_URL||"http://localhost:5173,http://127.0.0.1:5173").split(",").map(o=>o.trim()).filter(Boolean);
app.use(cors({origin:origins}));
app.use(express.json({limit:"1mb"}));
const api=express.Router();
// Express 4 does not catch errors thrown inside async handlers. This wrapper forwards them to the error handler
// at the bottom instead of letting a bad request crash the whole server.
for(const method of ["get","post","put","patch","delete"]){
  const original=api[method].bind(api);
  api[method]=(path,...handlers)=>original(path,...handlers.map(h=>typeof h==="function"?(req,res,next)=>Promise.resolve(h(req,res,next)).catch(next):h));
}
api.get("/health",(req,res)=>res.json({ok:true,service:"Unlox API"}));

api.post("/auth/register",[
  body("name").trim().notEmpty(),body("email").isEmail(),body("password").isLength({min:8})
],async(req,res)=>{
  const errors=validationResult(req); if(!errors.isEmpty()) return res.status(400).json({message:"Check name, email and password (minimum 8 characters)."});
  try {
    const {name,email,password}=req.body;
    if(await Therapist.findOne({email:email.toLowerCase()})) return res.status(409).json({message:"Email already registered"});
    const slug=await uniqueSlug(name);
    const therapist=await Therapist.create({name:name.trim(),email,passwordHash:await bcrypt.hash(password,12),slug});
    const token=jwt.sign({id:therapist._id},process.env.JWT_SECRET,{expiresIn:"7d"});
    res.status(201).json({token,therapist:publicTherapist(therapist)});
  } catch(e){res.status(500).json({message:e.message});}
});
api.post("/auth/login",async(req,res)=>{
  try {
    const t=await Therapist.findOne({email:String(req.body.email||"").toLowerCase()});
    if(!t || !await bcrypt.compare(req.body.password||"",t.passwordHash)) return res.status(401).json({message:"Incorrect email or password"});
    const token=jwt.sign({id:t._id},process.env.JWT_SECRET,{expiresIn:"7d"});
    res.json({token,therapist:publicTherapist(t)});
  } catch(e){res.status(500).json({message:e.message});}
});
// Public profile pages live at /<slug>, so a slug must never clash with an app page or another therapist.
const RESERVED_SLUGS=new Set(["login","signup","auth","dashboard","clients","schedule","notes","payments","analytics","settings","chat","api","admin"]);
async function uniqueSlug(name,selfId){
  const base=makeSlug(name)||"therapist"; let slug=base,n=1;
  while(RESERVED_SLUGS.has(slug)||await Therapist.exists({slug,...(selfId?{_id:{$ne:selfId}}:{})})) slug=`${base}-${++n}`;
  return slug;
}
function publicTherapist(t){return {id:t._id,name:t.name,email:t.email,slug:t.slug,bio:t.bio,specializations:t.specializations,languages:t.languages,tier:t.tier};}
api.get("/profile/:slug",async(req,res)=>{
  const t=await Therapist.findOne({slug:req.params.slug}).select("name slug bio specializations languages");
  if(!t) return res.status(404).json({message:"Profile not found"});
  res.json(t);
});
api.get("/me",requireAuth,async(req,res)=>{const t=await Therapist.findById(req.user.id);if(!t)return res.sendStatus(404);res.json(publicTherapist(t));});
api.put("/me",requireAuth,async(req,res)=>{
  const fields=["name","bio","specializations","languages"];
  const update={}; for(const f of fields) if(req.body[f]!==undefined) update[f]=req.body[f];
  if(update.name) update.slug=await uniqueSlug(update.name,req.user.id);
  try {const t=await Therapist.findByIdAndUpdate(req.user.id,update,{new:true,runValidators:true});res.json(publicTherapist(t));}
  catch(e){res.status(400).json({message:e.message});}
});

api.get("/clients",requireAuth,async(req,res)=>res.json(await Client.find({therapist:req.user.id}).sort({createdAt:-1})));
api.post("/clients",requireAuth,async(req,res)=>{
  const access=await canAccess(req.user.id,"activeClient");
  if(!access.allowed) return res.status(403).json({message:access.reason,upgradeRequired:true,limit:access.limit});
  const {name,email,phone,concern,history,tags}=req.body;
  if(!name?.trim()) return res.status(400).json({message:"Client name is required"});
  const client=await Client.create({therapist:req.user.id,name,email,phone,concern,history,tags});
  notify("client.created",{client:client.name,therapist:req.user.id});res.status(201).json(client);
});
api.patch("/clients/:id",requireAuth,async(req,res)=>{
  const allowed=["name","email","phone","concern","history","tags","status","consent"];
  const update={}; for(const k of allowed) if(req.body[k]!==undefined) update[k]=req.body[k];
  const c=await Client.findOneAndUpdate({_id:req.params.id,therapist:req.user.id},update,{new:true});
  if(!c)return res.sendStatus(404);res.json(c);
});
api.delete("/clients/:id",requireAuth,async(req,res)=>{
  const c=await Client.findOneAndDelete({_id:req.params.id,therapist:req.user.id});
  if(!c)return res.sendStatus(404);
  await SessionNote.deleteMany({client:c._id,therapist:req.user.id});
  res.json({message:"Client removed"});
});

api.get("/availability",requireAuth,async(req,res)=>res.json(await Availability.find({therapist:req.user.id})));
api.post("/availability",requireAuth,async(req,res)=>{
  const {dayOfWeek,startTime,endTime,durationMinutes=60,bufferMinutes=0}=req.body;
  if(!Number.isInteger(Number(dayOfWeek))||!/^\d{2}:\d{2}$/.test(startTime)||!/^\d{2}:\d{2}$/.test(endTime)||startTime>=endTime) return res.status(400).json({message:"Enter a valid weekday and time range"});
  const a=await Availability.create({therapist:req.user.id,dayOfWeek,startTime,endTime,durationMinutes,bufferMinutes});res.status(201).json(a);
});
api.delete("/availability/:id",requireAuth,async(req,res)=>{await Availability.deleteOne({_id:req.params.id,therapist:req.user.id});res.json({message:"Availability removed"});});
api.get("/bookings",requireAuth,async(req,res)=>res.json(await Session.find({therapist:req.user.id}).populate("client","name email").sort({startsAt:1})));
api.post("/bookings",async(req,res)=>{
  try {
    const {therapistSlug,clientName,clientEmail,startsAt,concern=""}=req.body;
    const durationMinutes=Number(req.body.durationMinutes||60);
    const name=String(clientName||"").trim(), email=String(clientEmail||"").trim().toLowerCase();
    if(!name||!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({message:"Please enter your name and a valid email"});
    if(![30,45,60,90].includes(durationMinutes)) return res.status(400).json({message:"Choose a 30, 45, 60 or 90 minute session"});
    const therapist=await Therapist.findOne({slug:String(therapistSlug||"")});if(!therapist)return res.status(404).json({message:"Therapist profile not found"});
    const start=new Date(startsAt);if(Number.isNaN(start.getTime())||start<=new Date())return res.status(400).json({message:"Choose a future appointment"});
    const day=start.getDay(), time=`${String(start.getHours()).padStart(2,"0")}:${String(start.getMinutes()).padStart(2,"0")}`;
    const availability=await Availability.findOne({therapist:therapist._id,dayOfWeek:day,startTime:{$lte:time},endTime:{$gt:time}});
    if(!availability)return res.status(400).json({message:"This time is outside the therapist's saved availability"});
    const end=new Date(start.getTime()+durationMinutes*60000);
    if(await Session.exists({therapist:therapist._id,status:"booked",startsAt:{$lt:end},endsAt:{$gt:start}})) return res.status(409).json({message:"That slot has already been booked"});
    const set={name}; if(String(concern).trim()) set.concern=String(concern).slice(0,1000);
    const client=await Client.findOneAndUpdate({therapist:therapist._id,email},{$set:set},{new:true,upsert:true});
    const booking=await Session.create({therapist:therapist._id,client:client._id,startsAt:start,endsAt:end});
    notify("booking.confirmed",{client:name,startsAt:start.toISOString()});
    res.status(201).json({booking,message:"Booking confirmed"});
  } catch(e){res.status(e.code===11000?409:400).json({message:e.code===11000?"That slot has already been booked":e.message});}
});

api.get("/notes",requireAuth,async(req,res)=>res.json(await SessionNote.find({therapist:req.user.id}).populate("client","name").sort({createdAt:-1})));
api.post("/notes",requireAuth,async(req,res)=>{
  const {clientId,type,title,content}=req.body;
  if(!["private","shared"].includes(type)||!content?.trim())return res.status(400).json({message:"Valid note type and content required"});
  if(!await Client.exists({_id:clientId,therapist:req.user.id}))return res.status(404).json({message:"Client not found"});
  const n=await SessionNote.create({therapist:req.user.id,client:clientId,type,title,content});res.status(201).json(n);
});
// Public/client-facing endpoint: explicitly filters to shared notes only.
api.get("/portal/:slug/clients/:clientId/shared-notes",async(req,res)=>{
  const t=await Therapist.findOne({slug:req.params.slug});if(!t)return res.sendStatus(404);
  if(!await Client.exists({_id:req.params.clientId,therapist:t._id}))return res.sendStatus(404);
  res.json(await SessionNote.find({therapist:t._id,client:req.params.clientId,type:"shared"}).select("title content createdAt"));
});

api.post("/payments/demo",requireAuth,async(req,res)=>{
  const {clientId,amountRupees}=req.body;
  if(!await Client.exists({_id:clientId,therapist:req.user.id}))return res.status(404).json({message:"Client not found"});
  const amount=Number(amountRupees);
  if(!Number.isFinite(amount)||amount<=0||amount>1000000)return res.status(400).json({message:"Enter a valid demo amount"});
  const payment=await Payment.create({therapist:req.user.id,client:clientId,amountPaise:Math.round(amount*100),status:"paid",gatewayTransactionId:`DEMO-${Date.now()}`});
  notify("payment.demo-paid",{paymentId:payment._id});
  res.status(201).json({message:"Demo payment recorded. No real money was charged.",payment});
});
api.get("/payments",requireAuth,async(req,res)=>res.json(await Payment.find({therapist:req.user.id}).populate("client","name").sort({createdAt:-1})));

api.get("/entitlements",requireAuth,async(req,res)=>{
  const tier=await (await import("./models/index.js")).Therapist.findById(req.user.id);
  const config=await SubscriptionTierConfig.findOne({name:tier.tier});
  res.json({tier:tier.tier,config});
});
api.post("/entitlements/check",requireAuth,async(req,res)=>res.json(await canAccess(req.user.id,req.body.featureKey)));
api.post("/upgrade-demo",requireAuth,async(req,res)=>{
  const {tier}=req.body;if(!["starter","growth","professional"].includes(tier))return res.status(400).json({message:"Unknown tier"});
  const t=await (await import("./models/index.js")).Therapist.findByIdAndUpdate(req.user.id,{tier},{new:true});
  res.json({tier:t.tier,message:"Demo tier changed"});
});
api.get("/analytics",requireAuth,async(req,res)=>{
  const therapist=req.user.id;
  const [activeClients, totalSessions, payments, statuses]=await Promise.all([
    Client.countDocuments({therapist,status:"active"}),
    Session.countDocuments({therapist}),
    Payment.find({therapist,status:"paid"}),
    Session.aggregate([{$match:{therapist:(await import("mongoose")).default.Types.ObjectId.createFromHexString(therapist)}},{$group:{_id:"$status",count:{$sum:1}}}])
  ]);
  const revenue=payments.reduce((sum,p)=>sum+p.amountPaise,0)/100;
  const noShows=statuses.find(s=>s._id==="no-show")?.count||0;
  res.json({activeClients,totalSessions,revenue,noShowRate:totalSessions?Math.round(noShows/totalSessions*100):0,statuses});
});

app.use("/api",api);
app.use((err,req,res,next)=>{
  if(err.name==="CastError") return res.status(400).json({message:"Invalid id or value"});
  if(err.name==="ValidationError") return res.status(400).json({message:err.message});
  console.error(err);res.status(500).json({message:"Server error"});
});
export default app;
