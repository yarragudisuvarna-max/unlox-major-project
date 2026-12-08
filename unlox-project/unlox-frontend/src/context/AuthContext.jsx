import {createContext,useContext,useEffect,useState} from "react";
import api from "../api/axiosInstance";
const AuthContext=createContext(null);
export function AuthProvider({children}){
 const [user,setUser]=useState(null),[loading,setLoading]=useState(true);
 useEffect(()=>{if(localStorage.getItem("unlox_token"))api.get("/me").then(r=>setUser(r.data)).catch(()=>localStorage.removeItem("unlox_token")).finally(()=>setLoading(false));else setLoading(false);},[]);
 const login=async(email,password)=>{const r=await api.post("/auth/login",{email,password});localStorage.setItem("unlox_token",r.data.token);setUser(r.data.therapist);};
 const register=async(data)=>{const r=await api.post("/auth/register",data);localStorage.setItem("unlox_token",r.data.token);setUser(r.data.therapist);};
 const logout=()=>{localStorage.removeItem("unlox_token");setUser(null);};
 return <AuthContext.Provider value={{user,loading,login,register,logout,setUser}}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
