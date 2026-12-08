import mongoose from "mongoose";

const therapistSchema = new mongoose.Schema({
  name: {type:String, required:true, trim:true},
  email: {type:String, required:true, unique:true, lowercase:true, trim:true},
  passwordHash: {type:String, required:true},
  slug: {type:String, required:true, unique:true, lowercase:true},
  bio: {type:String, default:""},
  specializations: {type:[String], default:[]},
  languages: {type:[String], default:["English"]},
  tier: {type:String, default:"starter"}
}, {timestamps:true});

const clientSchema = new mongoose.Schema({
  therapist:{type:mongoose.Schema.Types.ObjectId, ref:"Therapist", required:true, index:true},
  name:{type:String, required:true},
  email:{type:String, default:""},
  phone:{type:String, default:""},
  concern:{type:String, default:""},
  history:{type:String, default:""},
  consent:{accepted:{type:Boolean, default:false}, acceptedAt:Date},
  tags:{type:[String], default:[]},
  status:{type:String, enum:["active","inactive"], default:"active"}
}, {timestamps:true});

const availabilitySchema = new mongoose.Schema({
  therapist:{type:mongoose.Schema.Types.ObjectId, ref:"Therapist", required:true, index:true},
  dayOfWeek:{type:Number, min:0, max:6, required:true},
  startTime:{type:String, required:true},
  endTime:{type:String, required:true},
  durationMinutes:{type:Number, enum:[30,45,60,90], default:60},
  bufferMinutes:{type:Number, default:0}
}, {timestamps:true});

const sessionSchema = new mongoose.Schema({
  therapist:{type:mongoose.Schema.Types.ObjectId, ref:"Therapist", required:true, index:true},
  client:{type:mongoose.Schema.Types.ObjectId, ref:"Client", required:true},
  startsAt:{type:Date, required:true},
  endsAt:{type:Date, required:true},
  status:{type:String, enum:["booked","cancelled","completed","no-show"], default:"booked"}
}, {timestamps:true});
sessionSchema.index({therapist:1, startsAt:1}, {unique:true, partialFilterExpression:{status:"booked"}});

const noteSchema = new mongoose.Schema({
  therapist:{type:mongoose.Schema.Types.ObjectId, ref:"Therapist", required:true, index:true},
  client:{type:mongoose.Schema.Types.ObjectId, ref:"Client", required:true},
  session:{type:mongoose.Schema.Types.ObjectId, ref:"Session"},
  type:{type:String, enum:["private","shared"], required:true},
  title:{type:String, default:"Session note"},
  content:{type:String, required:true}
}, {timestamps:true});

const paymentSchema = new mongoose.Schema({
  therapist:{type:mongoose.Schema.Types.ObjectId, ref:"Therapist", required:true, index:true},
  client:{type:mongoose.Schema.Types.ObjectId, ref:"Client", required:true},
  amountPaise:{type:Number, required:true, min:1},
  currency:{type:String, default:"INR"},
  status:{type:String, enum:["created","paid","failed"], default:"created"},
  gatewayTransactionId:{type:String, default:"DEMO"}
}, {timestamps:true});

const tierSchema = new mongoose.Schema({
  name:{type:String, unique:true, required:true},
  caps:{activeClients:{type:Number, default:20}},
  features:{advancedAnalytics:{type:Boolean, default:false}, soapNotes:{type:Boolean, default:false}, chat:{type:Boolean, default:true}}
});

export const Therapist = mongoose.model("Therapist", therapistSchema);
export const Client = mongoose.model("Client", clientSchema);
export const Availability = mongoose.model("Availability", availabilitySchema);
export const Session = mongoose.model("Session", sessionSchema);
export const SessionNote = mongoose.model("SessionNote", noteSchema);
export const Payment = mongoose.model("Payment", paymentSchema);
export const SubscriptionTierConfig = mongoose.model("SubscriptionTierConfig", tierSchema);
