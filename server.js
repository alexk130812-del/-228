// Shostka 3D multiplayer server
// Install: npm install ws
// Run: node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const PORT = process.env.PORT || 3000;
const htmlPath = path.join(__dirname, 'shostka_3d_multiplayer.html');
const server = http.createServer((req,res)=>{
  if(req.url==='/' || req.url==='/index.html') {
    if(!fs.existsSync(htmlPath)){res.writeHead(404);return res.end('HTML file missing');}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return fs.createReadStream(htmlPath).pipe(res);
  }
  res.writeHead(404);res.end('Not found');
});
const wss = new WebSocket.Server({server});
const players = new Map();
function send(ws,obj){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj));}
function broadcast(room,obj,except){for(const [id,p] of players)if(p.room===room&&p.ws!==except)send(p.ws,obj);}
wss.on('connection', ws=>{
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw.toString())}catch{return}
    if(m.type==='join'){
      const id=String(m.id||Math.random().toString(36).slice(2));
      const p={id,name:String(m.name||'Игрок').slice(0,18),room:String(m.room||'default'),lon:33.4698,lat:51.8657,yaw:0,ws};
      ws.playerId=id;players.set(id,p);
      send(ws,{type:'state',players:[...players.values()].filter(x=>x.room===p.room).map(({ws,...x})=>x)});
      broadcast(p.room,{type:'player',player:{id:p.id,name:p.name,lon:p.lon,lat:p.lat,yaw:p.yaw}},ws);
    } else if(m.type==='move'&&ws.playerId){
      const p=players.get(ws.playerId);if(!p)return;
      p.lon=Number(m.lon);p.lat=Number(m.lat);p.yaw=Number(m.yaw)||0;
      if(!Number.isFinite(p.lon)||!Number.isFinite(p.lat))return;
      broadcast(p.room,{type:'player',player:{id:p.id,name:p.name,lon:p.lon,lat:p.lat,yaw:p.yaw}},ws);
    }
  });
  ws.on('close',()=>{
    const id=ws.playerId,p=players.get(id);if(p){players.delete(id);broadcast(p.room,{type:'leave',id});}
  });
});
server.listen(PORT,'0.0.0.0',()=>console.log(`Shostka 3D server: http://localhost:${PORT}`));
