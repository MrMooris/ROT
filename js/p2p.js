// Direct connection between the players' browsers (WebRTC, PeerJS).
// Everybody connects to everybody; where that fails, the leader passes the data on.
import {SERVER,ICE} from '../config.js';
const PRE='rot-coop-v1-',LINK=12000,SILENT=15000,now=()=>performance.now();
const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join('');
const make=id=>new window.Peer(id,{debug:0,...SERVER,...(ICE.length?{config:{iceServers:ICE}}:{})});
const small=m=>m&&typeof m==='object'&&!Array.isArray(m);
export const MSG={gone:'No open squad has this code.',taken:'This squad code is taken. Try again.',link:'A direct connection could not be made. Try another network, for example mobile data.',server:'The connection service is not reachable right now. Try again a little later.'};
class Talk extends Error{}
export const told=e=>e instanceof Talk?e.message:null;
/* Our own line to the connection service; the returned object is used like a live room */
export function open(){return new Promise((ok,no)=>{if(!window.Peer||!window.RTCPeerConnection)return no(new Talk('This browser does not support direct connections.'));
  const me=make('h'+rid());let up=false,room=null,card=null;const t=setTimeout(()=>{if(!up){me.destroy();no(new Talk(MSG.server))}},LINK);
  me.on('open',()=>{clearTimeout(t);if(up)return;up=true;ok(api)});me.on('error',e=>{if(!up){clearTimeout(t);me.destroy();no(new Talk(MSG.server))}else room?.fail(e)});me.on('disconnected',()=>{if(up&&!me.destroyed)setTimeout(()=>{try{me.disconnected&&me.reconnect()}catch{}},2500)});
  me.on('connection',c=>room?room.accept(c):c.close());addEventListener('pagehide',()=>{room?.leave();me.destroy()});
  const self=Object.freeze([Object.freeze({peer:me.id,sameTab:true,isMe:true,kind:'viewer',presence:{}})]);
  const api={peers:()=>room?room.peers():self,onPeers(f){setTimeout(()=>f({peers:self,joined:self,left:[],updated:[]}));return()=>{}},onConnection(f){setTimeout(()=>f(true));return()=>{}},connected:()=>true,
    /* only the player card (name, operator, level, best runs) travels here, and only to the squad */
    presence(p){if('u'in p){card=p.u;room?.hello(card)}return Promise.resolve()},
    async join(name,host){room?.leave();const r=room=new Room(me,name,()=>{if(room===r)room=null});r.hello(card);try{await(host?r.openDoor():r.knock())}catch(e){r.leave();throw e}return r}}})}
class Room{
  constructor(me,code,bye){this.me=me;this.id=me.id;this.code=code;this.bye=bye;this.links=new Map;this.P=new Map;this.C=new Map;this.u=null;this.mine={};this.n=0;this.L=new Set;this.ch={j:new Map,u:new Map,l:new Map};this.hub=null;this.door=null;this.out=null;this.iv=setInterval(()=>this.sweep(),2000)}
  /* The leader's door: the squad code is reachable under this name */
  openDoor(){this.isHub=true;return new Promise((ok,no)=>{let done=false;const d=this.door=make(PRE+this.code);const t=setTimeout(()=>{if(!done){done=true;d.destroy();no(new Talk(MSG.server))}},LINK);
    d.on('open',()=>{clearTimeout(t);done=true;ok()});d.on('error',e=>{if(done)return;clearTimeout(t);done=true;d.destroy();no(new Talk(e.type==='unavailable-id'?MSG.taken:MSG.server))});d.on('disconnected',()=>setTimeout(()=>{try{!d.destroyed&&d.disconnected&&d.reconnect()}catch{}},2500));
    d.on('connection',c=>{c.on('open',()=>{c.send({t:'in',ids:[this.id,...this.links.keys()]});setTimeout(()=>c.close(),4000)});c.on('error',()=>{})})})}
  /* Joining: the door tells who is inside, then we connect to each of them */
  knock(){return new Promise((ok,no)=>{let done=false;const fin=(f,x)=>{if(done)return;done=true;clearTimeout(t);this.onFail=null;f(x)},t=setTimeout(()=>fin(no,new Talk(MSG.link)),LINK*1.6);this.onFail=e=>{if(e.type==='peer-unavailable'){if(String(e.message).includes(PRE+this.code))fin(no,new Talk(MSG.gone))}else if(e.type==='network'||e.type==='server-error')fin(no,new Talk(MSG.server))};
    const c=this.me.connect(PRE+this.code,{serialization:'json',reliable:true});if(!c)return fin(no,new Talk(MSG.server));c.on('error',()=>{});c.on('data',m=>{if(!small(m)||m.t!=='in'||!Array.isArray(m.ids)||this.hub)return;const ids=m.ids.filter(i=>typeof i==='string'&&/^h[a-z0-9]{12}$/.test(i)&&i!==this.id).slice(0,8);this.hub=ids[0]??null;c.close();if(!ids.length)return;for(const i of ids)this.dial(i).then(()=>{if(i===this.hub)fin(ok)},()=>{if(i===this.hub)fin(no,new Talk(MSG.link))})})})}
  fail(e){this.onFail?.(e)}
  dial(id){return new Promise((ok,no)=>{const c=this.me.connect(id,{serialization:'json',reliable:false,metadata:{c:this.code}});if(!c)return no();const t=setTimeout(()=>{c.close();no()},LINK);c.on('open',()=>{clearTimeout(t);if(this.gone){c.close();return no()}this.bind(c,id);ok()});c.on('error',()=>{clearTimeout(t);no()})})}
  accept(c){if(c.metadata?.c!==this.code||this.links.size>=8||this.gone){c.on('open',()=>c.close());return}c.on('open',()=>this.gone?c.close():this.bind(c,c.peer));c.on('error',()=>{})}
  bind(c,id){const old=this.links.get(id);if(old&&old.c!==c)old.c.close();const l={c,at:now()};this.links.set(id,l);c.on('data',m=>{if(this.links.get(id)!==l)return;l.at=now();this.hear(id,m)});c.on('close',()=>{if(this.links.get(id)===l)this.lose(id)});this.tx(c,{t:'u',u:this.u});this.push()}
  hear(id,m){if(!small(m))return;const l=this.links.get(id);if(m.t==='p'){if(m.h)this.hub=id;else if(this.hub===id&&this.isHub!==true)this.hub=null;l.know=Array.isArray(m.l)?m.l.slice(0,8):[];this.put(id,m.s,m.d);if(this.isHub)for(const o of this.far(id))this.tx(o,{t:'f',o:id,s:m.s,d:m.d})}
    else if(m.t==='f'&&id===this.hub&&typeof m.o==='string'&&m.o!==this.id&&!this.links.has(m.o)){this.put(m.o,m.s,m.d);const p=this.P.get(m.o);if(p)p.via=now()}
    else if(m.t==='u'){this.wear(id,m.u);if(this.isHub)for(const o of this.far(id))this.tx(o,{t:'v',o:id,u:m.u})}
    else if(m.t==='v'&&id===this.hub&&typeof m.o==='string'&&m.o!==this.id&&!this.links.has(m.o))this.wear(m.o,m.u)
    else if(m.t==='x'){l.c.close();this.lose(id)}else if(m.t==='g'&&id===this.hub&&typeof m.o==='string'&&!this.links.has(m.o))this.del(m.o)}
  /* those in the squad who have no direct line to this player */
  far(id){const r=[];for(const[k,o]of this.links)if(k!==id&&o.know&&!o.know.includes(id))r.push(o.c);return r}
  /* the player card rarely changes, so it does not travel with every position update */
  hello(u){this.u=small(u)?u:null;for(const l of this.links.values())this.tx(l.c,{t:'u',u:this.u})}
  wear(id,u){if(small(u)&&(this.C.has(id)||this.C.size<16)&&JSON.stringify(u).length<4000)this.C.set(id,u)}
  put(id,s,d){if(!small(d)||typeof s!=='number')return;const o=this.P.get(id);if(o&&s<=o.s)return;const u=this.C.get(id),p=Object.freeze({peer:id,sameTab:false,isMe:false,kind:'viewer',guest:false,by:null,presence:u?{...d,u}:d,updatedAt:Date.now()});this.P.set(id,{s,p,via:o?.via});this.ch[o?'u':'j'].set(id,p);this.fire()}
  del(id){this.C.delete(id);const o=this.P.get(id);if(!o)return;this.P.delete(id);this.ch.j.delete(id);this.ch.u.delete(id);this.ch.l.set(id,o.p);this.fire()}
  lose(id){const l=this.links.get(id);if(!l)return;this.links.delete(id);if(this.isHub)for(const o of this.links.values())this.tx(o.c,{t:'g',o:id});const was=this.hub===id;if(was)this.hub=null;this.del(id);if(was&&!this.gone)for(const k of this.P.keys())if(!this.links.has(k)&&this.id<k)this.dial(k).catch(()=>{})}
  sweep(){const t=now();for(const[id,l]of[...this.links])if(t-l.at>SILENT){l.c.close();this.lose(id)}else this.tx(l.c,{t:'u',u:this.u});for(const[id,o]of[...this.P])if(!this.links.has(id)&&o.via&&t-o.via>SILENT)this.del(id)}
  tx(c,m){try{if(c.open&&(c.dataChannel?.bufferedAmount||0)<65536)c.send(m)}catch{}}
  fire(){if(this.fq)return;this.fq=setTimeout(()=>{this.fq=null;const c={peers:this.peers(),joined:[...this.ch.j.values()],updated:[...this.ch.u.values()],left:[...this.ch.l.values()]};this.ch={j:new Map,u:new Map,l:new Map};for(const f of this.L)f(c)},0)}
  push(){if(this.out||this.gone)return;const w=Math.max(0,30-(now()-(this.sent||0)));this.out=setTimeout(()=>{this.out=null;this.sent=now();const m={t:'p',s:++this.n,d:this.mine,l:[...this.links.keys()]};if(this.isHub)m.h=1;for(const l of this.links.values())this.tx(l.c,m)},w)}
  presence(p){for(const k in p)if(p[k]===null)delete this.mine[k];else this.mine[k]=p[k];this.push();return Promise.resolve()}
  peers(){return[{peer:this.id,sameTab:true,isMe:true,kind:'viewer',presence:this.mine},...[...this.P.values()].map(o=>o.p)]}
  onPeers(f){this.L.add(f);setTimeout(()=>f({peers:this.peers(),joined:[...this.P.values()].map(o=>o.p),updated:[],left:[]}));return()=>this.L.delete(f)}
  /* New leader: takes over the squad code as soon as the old one is free */
  async takeDoor(){this.isHub=true;for(let i=0;i<40&&this.isHub&&!this.gone;i++){try{await this.openDoor();if(!this.isHub||this.gone)this.door?.destroy();return}catch{this.isHub=!this.gone&&this.isHub;await new Promise(r=>setTimeout(r,3000))}}}
  dropDoor(){this.isHub=false;this.door?.destroy();this.door=null}
  leave(){if(this.gone)return Promise.resolve();this.gone=true;clearInterval(this.iv);for(const l of this.links.values()){this.tx(l.c,{t:'x'});const c=l.c;setTimeout(()=>c.close(),250)}this.links.clear();this.L.clear();this.isHub=false;this.door?.destroy();this.bye();return Promise.resolve()}}
