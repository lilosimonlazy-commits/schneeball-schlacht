const http=require("http"),fs=require("fs"),path=require("path"),{WebSocketServer}=require("ws");
// Nimmt automatisch die Datei mit der höchsten Nummer: spiel-v2.html, spiel-v3.html, ...
const files=fs.readdirSync(__dirname).filter(f=>/^spiel-v\d+\.html$/.test(f)).sort((a,b)=>parseInt(b.slice(7))-parseInt(a.slice(7)));
const file=files[0]||"spiel.html";
const html=fs.readFileSync(path.join(__dirname,file));
console.log("Spiel-Datei:",file);
const srv=http.createServer((req,res)=>{
  if(req.url==="/health"){res.end("ok");return}
  res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache"});res.end(html);
});
const wss=new WebSocketServer({server:srv,maxPayload:4096});
let nid=1;const cl=new Map();
function bc(from,o){const s=JSON.stringify(o);for(const[k,c]of cl)if(k!==from&&c.ws.readyState===1)c.ws.send(s)}
wss.on("connection",ws=>{
  if(cl.size>=60){ws.close();return}
  const id="p"+(nid++);cl.set(id,{ws,p:null});
  const snap={};for(const[k,c]of cl)if(c.p&&k!==id)snap[k]=c.p;
  ws.send(JSON.stringify({k:"hello",id,peers:snap}));
  ws.on("message",raw=>{let m;try{m=JSON.parse(raw)}catch(e){return}
    if(m.k==="p"&&m.p&&typeof m.p==="object"){cl.get(id).p=m.p;bc(id,{k:"p",id,p:m.p})}
    else if(m.k==="e"&&(m.t==="throw"||m.t==="start"))bc(id,{k:"e",id,t:m.t,d:m.d})});
  ws.on("close",()=>{cl.delete(id);bc(id,{k:"l",id})});
  ws.on("error",()=>{});
});
srv.listen(process.env.PORT||3000,()=>console.log("Schneeball Royale läuft"));
