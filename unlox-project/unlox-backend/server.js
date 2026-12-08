import "dotenv/config";
import dns from "node:dns";
// Some networks block the DNS lookup that mongodb+srv:// needs; public DNS servers avoid that.
dns.setServers(["8.8.8.8","1.1.1.1"]);
import http from "http";
import { Server } from "socket.io";
import app from "./src/app.js";
import { connectDB } from "./src/config/db.js";
import { seedTiers } from "./src/services/entitlementService.js";
import { registerChat } from "./src/sockets/chatSocket.js";

const server=http.createServer(app);
const origins=(process.env.CLIENT_URL||"http://localhost:5173,http://127.0.0.1:5173").split(",").map(o=>o.trim()).filter(Boolean);
const io=new Server(server,{cors:{origin:origins}});
registerChat(io);
const port=process.env.PORT||5000;
try {
  if(!process.env.JWT_SECRET) throw new Error("JWT_SECRET is missing");
  if(process.env.JWT_SECRET.startsWith("replace_this")) console.warn("WARNING: JWT_SECRET is still the example value. Run `npm run setup` from the project root to generate a real one.");
  await connectDB(); await seedTiers();
  server.listen(port,()=>console.log(`Unlox API running at http://localhost:${port}`));
} catch(error) { console.error("Startup failed:",error.message); process.exit(1); }
