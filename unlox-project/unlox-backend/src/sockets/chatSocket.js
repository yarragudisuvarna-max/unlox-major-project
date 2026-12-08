export function registerChat(io) {
  io.on("connection", socket => {
    socket.on("join-room", room => { if(typeof room==="string" && room.length<100) socket.join(room); });
    socket.on("send-message", payload => {
      if(!payload || typeof payload.room!=="string" || typeof payload.text!=="string" || !payload.text.trim()) return;
      io.to(payload.room).emit("new-message",{text:payload.text.slice(0,2000),sender:String(payload.sender||"User").slice(0,80),sentAt:new Date().toISOString()});
    });
  });
}
