import {useEffect,useState} from "react";
import {useParams} from "react-router-dom";
import api from "../api/axiosInstance";

export default function PublicProfile(){
  const {slug}=useParams();
  const [profile,setProfile]=useState(null),[err,setErr]=useState("");
  const [form,setForm]=useState({clientName:"",clientEmail:"",startsAt:"",durationMinutes:60,concern:""});
  const [msg,setMsg]=useState(""),[ok,setOk]=useState(false);

  useEffect(()=>{
    api.get(`/profile/${slug}`).then(r=>setProfile(r.data)).catch(()=>setErr("Therapist profile not found"));
  },[slug]);

  async function book(e){
    e.preventDefault();setMsg("");setOk(false);
    try{
      const r=await api.post("/bookings",{...form,therapistSlug:slug,startsAt:new Date(form.startsAt).toISOString()});
      setMsg(r.data.message||"Booking confirmed");setOk(true);
      setForm({clientName:"",clientEmail:"",startsAt:"",durationMinutes:60,concern:""});
    }catch(error){setMsg(error.response?.data?.message||"Could not book this time");}
  }

  if(err)return <p style={{padding:24}}>{err}</p>;
  if(!profile)return <p style={{padding:24}}>Loading profile…</p>;
  return <div className="public-profile">
    <div className="logo">✳ unlox</div>
    <span className="eyebrow">THERAPIST PROFILE</span>
    <h1>{profile.name}</h1>
    <p>{profile.bio||"A supportive space for your wellbeing journey."}</p>
    <h3>Specializations</h3>
    <div className="tags">{(profile.specializations||[]).map(s=><span className="tag" key={s}>{s}</span>)}</div>
    <h3>Languages</h3>
    <p>{(profile.languages||[]).join(" · ")}</p>
    <h3>Request a session</h3>
    <p className="muted">Pick a time inside the therapist's weekly availability.</p>
    <form onSubmit={book}>
      <label>Your name<input required value={form.clientName} onChange={e=>setForm({...form,clientName:e.target.value})}/></label>
      <label>Your email<input required type="email" value={form.clientEmail} onChange={e=>setForm({...form,clientEmail:e.target.value})}/></label>
      <label>Date and time<input required type="datetime-local" value={form.startsAt} onChange={e=>setForm({...form,startsAt:e.target.value})}/></label>
      <label>Session length<select value={form.durationMinutes} onChange={e=>setForm({...form,durationMinutes:Number(e.target.value)})}>{[30,45,60,90].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label>
      <label>What would you like help with? (optional)<textarea value={form.concern} onChange={e=>setForm({...form,concern:e.target.value})}/></label>
      {msg&&<p className={ok?"muted":"error"}>{msg}</p>}
      <button className="btn">Request session</button>
    </form>
  </div>;
}
