import {BrowserRouter,Routes,Route,Navigate} from "react-router-dom";
import {useAuth} from "./context/AuthContext";
import Layout from "./components/Layout";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Clients from "./pages/Clients";
import Schedule from "./pages/Schedule";
import Notes from "./pages/Notes";
import Payments from "./pages/Payments";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import Chat from "./pages/Chat";
import PublicProfile from "./pages/PublicProfile";

// Pages inside <Private/> need a logged-in therapist; everyone else is sent to /login.
function Private(){
  const {user,loading}=useAuth();
  if(loading) return <div className="loading">Loading Unlox…</div>;
  return user?<Layout/>:<Navigate to="/login" replace/>;
}

export default function App(){
  return <BrowserRouter>
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace/>}/>
      <Route path="/login" element={<Auth key="login" mode="login"/>}/>
      <Route path="/signup" element={<Auth key="signup" mode="signup"/>}/>
      <Route path="/auth" element={<Navigate to="/login" replace/>}/>
      <Route element={<Private/>}>
        <Route path="/dashboard" element={<Dashboard/>}/>
        <Route path="/clients" element={<Clients/>}/>
        <Route path="/schedule" element={<Schedule/>}/>
        <Route path="/notes" element={<Notes/>}/>
        <Route path="/payments" element={<Payments/>}/>
        <Route path="/analytics" element={<Analytics/>}/>
        <Route path="/settings" element={<Settings/>}/>
        <Route path="/chat" element={<Chat/>}/>
      </Route>
      <Route path="/:slug" element={<PublicProfile/>}/>
    </Routes>
  </BrowserRouter>;
}
