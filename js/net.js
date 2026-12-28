import {open,told} from './p2p.js';
// Kapcsolat: szobák, jelenlét, megbízható eseménynapló (minden üzenet a saját állapotunk része, ezért nem vész el)
export const N={on:false,host:false,ready:null,room:null,ch:null,code:'',me:null,name:'',players:new Map(),w:null,ep:0,rid:0,hooks:{},hostPeer:null,seq:0,q:[],acks:{},conn:false};
const CH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const clean=s=>String(s??'').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim().slice(0,16);
export const num=(v,a=-1e6,b=1e6,d=0)=>typeof v==='number'&&isFinite(v)?Math.min(b,Math.max(a,v)):d;
const codeOk=c=>typeof c==='string'&&/^[A-Z2-9]{4}$/.test(c);
/* Csatlakozás az oldal élő csatornájához. null: ez a néző nem tud online játszani */
export async function init(){if(N.ready!==null)return N.ready;if(N.opening)return N.opening;return N.opening=(async()=>{try{N.room=await open()}catch(e){N.why=told(e)||'Could not connect. Try again.';N.opening=null;return false}N.ready=true;
  N.room.onPeers(()=>{N.me=N.room.peers().find(p=>p.sameTab)?.peer??N.me;N.hooks.lobby?.()});N.room.onConnection(c=>{N.conn=c;N.dropT=performance.now();N.hooks.lobby?.()});return true})()}
export const PLAT={people:false,link:true};
/* everyone who has the page open: name, operator, level, squad; and an invite addressed to one of them */
let mine={},iv=null;const uid=()=>Math.random().toString(36).slice(2,9);
export const hello=u=>{mine=u;N.room?.presence({u}).catch(()=>{})};
export function people(){if(!N.room)return[];const me=N.room.peers().find(p=>p.sameTab)?.peer,o=[];for(const p of N.room.peers()){const u=p.presence?.u;if(p.sameTab||p.kind==='agent'||!u||typeof u!=='object')continue;const v=p.presence.iv;o.push({peer:p.peer,n:clean(u.n)||'Player',r:num(u.r,1,10000,1)|0,c:codeOk(u.c)?u.c:'',inv:v&&typeof v==='object'&&v.to===me&&codeOk(v.c)&&typeof v.id==='string'?{id:p.peer+v.id.slice(0,12),c:v.c}:null})}return o}
export function invite(to,c){iv={to,c,id:uid()};N.room?.presence({iv}).catch(()=>{})}
export function games(){if(!N.room)return[];const o=[];for(const p of N.room.peers()){const g=p.presence?.g;if(p.sameTab||!g||typeof g!=='object'||!codeOk(g.c))continue;o.push({c:g.c,m:String(g.m),n:num(g.n,1,4,1),w:num(g.w,0,999),h:clean(g.h)||'Someone'})}return o}
export const advertise=g=>N.room?.presence({g}).catch(()=>{});
export async function join(code,host){code=String(code).toUpperCase().replace(/[^A-Z2-9]/g,'');if(!codeOk(code))throw Error('A squad code is four letters or digits.');
  const ch=await N.room.join(code.toLowerCase(),host);N.named=true;
  N.ch=ch;N.code=code;N.on=true;N.host=host;N.ep=host?1:0;N.players.clear();N.seq=0;N.q=[];N.acks={};N.w=null;N.hostPeer=null;N.dropT=performance.now();
  N.un=ch.onPeers(c=>{for(const p of c.left)drop(p.peer);for(const p of c.joined)take(p);for(const p of c.updated)take(p)},()=>N.hooks.lost?.());for(const p of ch.peers())take(p);send({c:code,n:N.name});
  if(!host){const t=performance.now();while(!N.hostPeer&&performance.now()-t<9000)await new Promise(r=>setTimeout(r,120));if(!N.hostPeer){leave();throw Error('No open squad has this code.')}if(N.players.size>=4){leave();throw Error('This squad is full, four players at most.')}}
  return true}
export function leave(){if(!N.on)return;N.on=false;try{N.un?.()}catch{}const ch=N.ch;ch?.presence({c:null,n:null,p:null,e:null,a:null,w:null,z:null}).catch(()=>{});if(N.named)ch.leave().catch(()=>{});advertise(null);for(const k of[...N.players.keys()])drop(k);N.ch=null;N.host=false;N.w=null;N.hostPeer=null;N.code=''}
function drop(k){const p=N.players.get(k);if(!p)return;N.players.delete(k);delete N.acks[k];N.hooks.left?.(p)}
function take(p){if(p.sameTab||p.kind==='agent'){if(p.sameTab)N.me=p.peer;return}const d=p.presence;if(!d||d.c!==N.code){if(N.players.has(p.peer))drop(p.peer);return}
  let o=N.players.get(p.peer);const now=performance.now();if(!o){o={peer:p.peer,seq:0,buf:[],name:'',first:true,ack:0};N.players.set(p.peer,o)}o.name=clean(d.n)||'Player';o.at=now;if(typeof p.by==='string')o.by=p.by;
  const a=d.a;if(a&&typeof a==='object'&&N.me)o.ack=num(a[N.me],0,1e9);
  const w=d.w;if(w&&typeof w==='object'){const ep=num(w.ep,0,1e6);if(N.host&&(ep>N.ep||(ep===N.ep&&p.peer<N.me))){N.host=false;N.ch?.dropDoor?.();N.hooks.demoted?.()}if(!N.host&&(ep>N.ep||(ep===N.ep&&(!N.hostPeer||N.hostPeer===p.peer||!N.players.has(N.hostPeer))))){N.ep=ep;N.hostPeer=p.peer;N.w=w}}
  if(Array.isArray(d.p))N.hooks.state?.(o,d.p,now);const ev=Array.isArray(d.e)?d.e:[];if(o.first){o.first=false;if(!N.fresh)for(const e of ev)o.seq=Math.max(o.seq,num(e?.[0],0,1e9))}
  if(N.hostPeer===p.peer&&!N.host)N.hooks.world?.(w,d.z,now);
  for(const e of ev){if(!Array.isArray(e))continue;const s=num(e[0],0,1e9);if(s<=o.seq)continue;o.seq=s;try{N.hooks.event?.(o,e[1],e.slice(2))}catch(x){console.warn('event',x)}}N.acks[p.peer]=o.seq;N.hooks.lobby?.()}
export function emit(t,...d){if(N.on)N.q.push({s:++N.seq,t:performance.now(),e:[N.seq,t,...d]})}
export function send(patch){if(!N.on||!N.ch)return;const now=performance.now();let lo=Infinity;for(const p of N.players.values())lo=Math.min(lo,p.ack);N.q=N.q.filter(q=>now-q.t<4000&&(q.s>lo||now-q.t<120));if(!N.players.size)N.q.length=0;
  const base=JSON.stringify(patch).length+260+(N.named?0:JSON.stringify(mine).length);let left=3900-base;const e=[];for(const q of N.q){const l=JSON.stringify(q.e).length+1;if(l>left)break;left-=l;e.push(q.e)}N.ch.presence({...patch,e,a:{...N.acks}}).catch(()=>{})}
export const newCode=()=>Array.from({length:4},()=>CH[Math.floor(Math.random()*CH.length)]).join('');
export const mates=()=>[...N.players.values()];
