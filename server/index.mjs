import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { Chess } from 'chess.js';
const rooms = new Map();
const token = () => randomBytes(24).toString('hex');
const fail = (message, status=400) => Object.assign(new Error(message), {status});
const root = resolve('dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.ico':'image/x-icon'};
function state(r,side){return {code:r.code,side,joined:!!r.players.b,online:!!r.players.b&&Date.now()-r.players[side==='w'?'b':'w'].seen<15000,moves:r.moves,ready:!!r.players.b&&r.players.w.ack===r.moves.length&&r.players.b.ack===r.moves.length,game:r.game,votes:r.votes};}
async function body(req){let s='';for await(const chunk of req){s+=chunk;if(s.length>8192)throw fail('Request too large',413);}try{return JSON.parse(s||'{}');}catch{throw fail('Invalid JSON');}}
function auth(r,t){const side=['w','b'].find(c=>r.players[c]?.token===t);if(!side)throw fail('Invalid room session',403);r.players[side].seen=Date.now();return side;}
function player(){return {token:token(),ack:0,seen:Date.now()};}
function json(res,data,status=200){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname.startsWith('/api/')){
  if(req.method!=='POST')throw fail('Use POST',405);
  const b=await body(req);const action=url.pathname.slice(5);
  if(action==='create'){
   if(rooms.size>=500)throw fail('Server room limit reached',503);
   let code;do{code=randomBytes(4).toString('hex').toUpperCase();}while(rooms.has(code));
   const r={code,chess:new Chess(),moves:[],players:{w:player(),b:null},game:0,votes:[],updated:Date.now()};rooms.set(code,r);return json(res,{...state(r,'w'),token:r.players.w.token});
  }
  const r=rooms.get(String(b.code||'').toUpperCase());if(!r)throw fail('Room not found',404);
  if(action==='join'){if(r.players.b)throw fail('Room is full',409);r.players.b=player();r.updated=Date.now();return json(res,{...state(r,'b'),token:r.players.b.token});}
  const side=auth(r,b.token);r.updated=Date.now();
  if(action==='move'){
   if(b.game!==r.game||b.ply!==r.moves.length)throw fail('Position changed; try again',409);
   if(!state(r,side).ready||r.chess.turn()!==side||r.chess.isGameOver())throw fail('Not your turn or animation pending',409);
   let m;try{m=r.chess.move({from:b.from,to:b.to,...(b.promotion?{promotion:b.promotion}:{})});}catch{throw fail('Illegal move');}
   r.moves.push({from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})});
  }else if(action==='ack'){
   if(b.game===r.game&&Number.isInteger(b.ply)&&b.ply>=r.players[side].ack&&b.ply<=r.moves.length)r.players[side].ack=b.ply;
  }else if(action==='rematch'){
   if(!r.chess.isGameOver()||!state(r,side).ready)throw fail('Match has not ended or animations pending',409);
   if(!r.votes.includes(side))r.votes.push(side);
   if(r.votes.length===2){r.game++;r.chess.reset();r.moves=[];r.votes=[];r.players.w.ack=0;r.players.b.ack=0;}
  }else if(action!=='state')throw fail('Unknown action',404);
  return json(res,state(r,side));
 }
 if(req.method!=='GET'&&req.method!=='HEAD')throw fail('Method not allowed',405);
 let path=resolve(root,'.'+decodeURIComponent(url.pathname));if(path!==root&&!path.startsWith(root+sep))throw fail('Not found',404);
 if(path===root)path=resolve(root,'index.html');
 let data;try{data=await readFile(path);}catch{throw fail('File not found. Run npm run build first.',404);}
 res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:data);
}catch(e){json(res,{error:e.status?e.message:'Server error'},e.status||500);}});
setInterval(()=>{for(const [code,r] of rooms)if(Date.now()-r.updated>86400000)rooms.delete(code);},60000).unref();
server.listen(Number(process.env.PORT||3001),'0.0.0.0',()=>console.log('Battle Chess multiplayer server ready on port '+(process.env.PORT||3001)));
