import {useEffect,useRef,useState} from "react";
import {io} from "socket.io-client";

export default function Chat(){
  const [room,setRoom]=useState("demo-room"),[sender,setSender]=useState("Therapist"),[text,setText]=useState(""),[messages,setMessages]=useState([]);
  const socketRef=useRef(null);

  useEffect(()=>{
    const socket=io(import.meta.env.VITE_SOCKET_URL||"http://localhost:5000");
    socketRef.current=socket;
    socket.on("connect",()=>socket.emit("join-room",room)); // also re-joins after a reconnect
    socket.on("new-message",m=>setMessages(old=>[...old,m]));
    return()=>{socket.disconnect();socketRef.current=null;};
  },[room]);

  function send(e){
    e.preventDefault();
    if(!text.trim()||!socketRef.current)return;
    socketRef.current.emit("send-message",{room,sender,text});
    setText("");
  }

  return <section className="panel">
    <h3>Real-time chat demonstration</h3>
    <p className="notice">Demo chat: messages are not saved to the database. Open this page in two browser windows using the same room to test.</p>
    <label>Room<input value={room} onChange={e=>{setRoom(e.target.value);setMessages([]);}}/></label>
    <label>Display name<input value={sender} onChange={e=>setSender(e.target.value)}/></label>
    <div className="chat-log">{messages.map((m,i)=><p key={i}><b>{m.sender}</b> <small>{new Date(m.sentAt).toLocaleTimeString()}</small><br/>{m.text}</p>)}</div>
    <form className="chat-form" onSubmit={send}>
      <input value={text} onChange={e=>setText(e.target.value)} placeholder="Write a message…"/>
      <button className="btn">Send</button>
    </form>
  </section>;
}
