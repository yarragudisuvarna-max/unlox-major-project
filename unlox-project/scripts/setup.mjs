// Creates .env files from the examples (if missing) and generates a real JWT secret.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {fileURLToPath} from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");

function ensureEnv(dir){
  const example=path.join(root,dir,".env.example"), target=path.join(root,dir,".env");
  if(!fs.existsSync(target)){fs.copyFileSync(example,target);console.log(`Created ${dir}/.env`);}
  else console.log(`Kept existing ${dir}/.env`);
  return target;
}

ensureEnv("unlox-frontend");
const backendEnv=ensureEnv("unlox-backend");
let text=fs.readFileSync(backendEnv,"utf8");
if(/^JWT_SECRET=replace_this/m.test(text)){
  text=text.replace(/^JWT_SECRET=.*$/m,`JWT_SECRET=${crypto.randomBytes(48).toString("hex")}`);
  fs.writeFileSync(backendEnv,text);
  console.log("Generated a random JWT_SECRET in unlox-backend/.env");
}
console.log("\nNext: make sure MongoDB is running (see README), then run: npm run dev");
