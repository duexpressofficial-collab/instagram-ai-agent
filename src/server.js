import http from 'node:http';
import {readFileSync} from 'node:fs';
import {timingSafeEqual} from 'node:crypto';
import {config} from './config.js';
import {Store} from './store.js';
import {respond} from './agent.js';
import {makeAI,makeSender} from './providers.js';
import {validSignature,events} from './webhook.js';

const c=config(), store=new Store(c.db), ai=makeAI(c), send=makeSender(c);
const faq=JSON.parse(readFileSync(new URL('../faq.json',import.meta.url),'utf8'));
const queues=new Map();
function same(a,b) { const x=Buffer.from(a || ''), y=Buffer.from(b || ''); return x.length>0 && x.length===y.length && timingSafeEqual(x,y); }
function enqueue(e) { const prior=queues.get(e.sender) || Promise.resolve(); const next=prior.catch(()=>{}).then(async()=>{ if(!store.claim(e.mid)) return; try { const reply=await respond(store,e.sender,e.text,ai,faq); if(reply) await send(e.sender,reply); store.done(e.mid); } catch(err) { store.release(e.mid); console.error('Event processing failed:',err.message); } }); queues.set(e.sender,next); next.finally(()=>{if(queues.get(e.sender)===next) queues.delete(e.sender)}); }
http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const end=(status,body,type='text/plain')=>{res.writeHead(status,{'content-type':type,'cache-control':'no-store'}); res.end(body);};
  if(req.method==='GET' && url.pathname==='/health') return end(200,'ok');
  if(req.method==='GET' && url.pathname==='/webhook') return url.searchParams.get('hub.mode')==='subscribe' && same(url.searchParams.get('hub.verify_token'),c.verifyToken) && url.searchParams.has('hub.challenge') ? end(200,url.searchParams.get('hub.challenge')) : end(403,'Forbidden');
  if(req.method==='GET' && url.pathname==='/admin') { if(!same(req.headers.authorization?.replace(/^Bearer /,''),c.adminToken)) return end(401,'Unauthorized'); return end(200,JSON.stringify({leads:store.leads(),handoffs:store.handoffs()}),'application/json'); }
  if(req.method==='POST' && url.pathname==='/admin/resume') { if(!same(req.headers.authorization?.replace(/^Bearer /,''),c.adminToken)) return end(401,'Unauthorized'); let raw=''; for await(const chunk of req) { raw+=chunk; if(raw.length>4096) return end(413,'Too large'); } try { const {sender}=JSON.parse(raw); if(typeof sender!=='string'||!sender) return end(400,'Invalid sender'); const s=store.get(sender); store.set(sender,'bot',s.language); return end(200,'ok'); } catch { return end(400,'Invalid JSON'); } }
  if(req.method==='POST' && url.pathname==='/webhook') { let chunks=[],size=0; for await(const chunk of req) { size+=chunk.length; if(size>1048576) return end(413,'Too large'); chunks.push(chunk); } const raw=Buffer.concat(chunks); if(!validSignature(raw,req.headers['x-hub-signature-256'],c.secret)) return end(403,'Invalid signature'); try { const batch=events(JSON.parse(raw)); batch.forEach(enqueue); return end(200,'EVENT_RECEIVED'); } catch { return end(400,'Invalid JSON'); } }
  if(req.method==='POST' && url.pathname==='/demo' && c.mode==='demo') { let raw=''; for await(const chunk of req) { raw+=chunk; if(raw.length>8192) return end(413,'Too large'); } try { const {sender='demo',text}=JSON.parse(raw); if(typeof sender!=='string'||typeof text!=='string'||!text.trim()) return end(400,'Invalid input'); const reply=await respond(store,sender,text.slice(0,4000),ai,faq); return end(200,JSON.stringify({reply,state:store.get(sender).state}),'application/json'); } catch { return end(400,'Invalid request'); } }
  return end(404,'Not found');
}).listen(c.port,()=>console.log(`Listening on ${c.port} (${c.mode})`));
