import {useState} from "react";
import {Link,Navigate} from "react-router-dom";
import {useAuth} from "../context/AuthContext";

// One component, two pages: /login (mode="login") and /signup (mode="signup").
export default function Auth({mode="login"}){
  const isLogin=mode==="login";
  const {user,loading,login,register}=useAuth();
  const [form,setForm]=useState({name:"",email:"",password:""}),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  const change=e=>setForm({...form,[e.target.name]:e.target.value});

  // Already signed in (including right after login/signup): go to the dashboard.
  if(!loading&&user) return <Navigate to="/dashboard" replace/>;

  async function submit(e){
    e.preventDefault();setError("");setBusy(true);
    try{
      if(isLogin) await login(form.email,form.password);
      else await register(form);
    }catch(err){
      setError(err.response?.data?.message||(err.request?"Cannot reach the server. Is the backend running on port 5000?":"Something went wrong"));
    }finally{setBusy(false);}
  }

  return <div className="auth-wrap">
    <form className="auth-card" onSubmit={submit}>
      <div className="logo">✳ unlox</div>
      <p className="muted">THERAPIST PRACTICE, SIMPLIFIED</p>
      <h1>{isLogin?"Welcome back":"Create your practice"}</h1>
      {!isLogin&&<label>Your name<input name="name" value={form.name} onChange={change} required/></label>}
      <label>Email<input type="email" name="email" value={form.email} onChange={change} required/></label>
      <label>Password<input type="password" name="password" value={form.password} onChange={change} minLength="8" required/></label>
      {error&&<p className="error">{error}</p>}
      <button className="btn full" disabled={busy}>{busy?"Please wait…":isLogin?"Sign in":"Create account"}</button>
      <p className="muted center">{isLogin?"New to Unlox?":"Already registered?"} <Link className="link" to={isLogin?"/signup":"/login"}>{isLogin?"Create account":"Sign in"}</Link></p>
    </form>
  </div>;
}
