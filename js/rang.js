// Ranglista: pályánként a legjobb körök. A saját futások a mentésben vannak, a közös lista az oldal tárhelyén: ranks/<azonosító>, játékosonként egy lap
import {SAVE,save,rankOf,rankTag} from './weapons.js';import {MAPS} from './maps.js';import {SKINS} from './chars.js';import {N,clean,num} from './net.js';
const own=(o,k)=>Object.hasOwn(o,k),KEEP=10,int=(v,a,b,d=0)=>Math.floor(num(v,a,b,d)),MODE=['s','m'],PID=/^p[a-z0-9]{8,20}$/,SK='harang.lb';
/* magasabb hullám, azonos hullámnál több zombi, azonosnál a korábbi */
export const better=(a,b)=>b.w-a.w||b.k-a.k||a.t-b.t;
/* egy kör: i melyik kör, w hullám, k az egész csapat zombijai, o a saját, d nehézség, p játékosok, m többen játszva, t mikor */
const fix=r=>r&&typeof r==='object'?{i:num(r.i,0,1e14),w:int(r.w,0,999),k:int(r.k,-1,1e6,-1),o:int(r.o,-1,1e6,-1),d:int(r.d,0,2,1),p:int(r.p,1,4,1),m:r.m?1:0,t:num(r.t,0,1e14)}:null;
const tidy=L=>{const s=L.sort(better);return[...s.filter(r=>!r.m).slice(0,KEEP),...s.filter(r=>r.m).slice(0,KEEP)]};
/* két lista összefésülése: ugyanabból a körből a jobb marad */
export function joinRuns(a,b){const o={};for(const s of[a,b])for(const k in s||{}){if(!own(MAPS,k)||!Array.isArray(s[k]))continue;const L=o[k]=o[k]||[];for(const q of s[k]){const r=fix(q);if(!r||r.w<1)continue;const i=L.findIndex(x=>x.i===r.i);if(i<0)L.push(r);else if(better(r,L[i])<0)L[i]=r}}for(const k in o)o[k]=tidy(o[k]);return o}
export function joinFriends(a,b){const o={...(a||{})};for(const k in b||{}){const q=b[k];if(q&&typeof q==='object'&&(!o[k]||num(q.t,0,1e14)>num(o[k].t,0,1e14)))o[k]={n:clean(q.n),t:num(q.t,0,1e14),x:q.x?1:0}}return o}
/* ── Saját futások ── */
const runs=m=>(SAVE.lb&&own(SAVE.lb,m)?SAVE.lb[m]:[]);
export const mine=(m,f='',not=null)=>[...runs(m)].filter(r=>r.i!==not&&(!f||(f==='m')===!!r.m)).sort(better)[0]||null;
/* a régi mentés legjobb hullámai is bekerülnek; ott a zombik száma nem ismert */
export function seedRuns(){if(SAVE.lb)return;SAVE.lb={};for(const k in SAVE.best||{}){const q=/^([a-z]+)([012])(m?)$/.exec(k),b=SAVE.best[k];if(!q||!own(MAPS,q[1])||!(b?.w>0))continue;(SAVE.lb[q[1]]=SAVE.lb[q[1]]||[]).push({i:+q[2]+(q[3]?10:1),w:b.w|0,k:-1,o:-1,d:+q[2],p:1,m:q[3]?1:0,t:0})}for(const k in SAVE.lb)SAVE.lb[k]=tidy(SAVE.lb[k])}
/* a kör állása; minden hullámnál és a végén is ugyanazt a sort írja felül */
export function record(m,r){seedRuns();r=fix({...r,t:Date.now()});if(!own(MAPS,m)||r.w<1)return null;const prev=mine(m,'',r.i),was=mine(m,r.m?'m':'s',r.i);SAVE.lb[m]=tidy([...runs(m).filter(x=>x.i!==r.i),r]);save();if(!was||better(r,was)<0)later();return{prev,best:!prev||better(r,prev)<0}}
/* ── Azonosító, barátok ── */
let db=null,uid=null,adm=false,canW=null,state='wait',un=null,onCh=()=>{};
export const onRanks=f=>onCh=f;
export const meId=()=>uid||(PID.test(SAVE.pid||'')?SAVE.pid:(SAVE.pid='p'+Array.from({length:14},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random()*36)]).join(''),save(),SAVE.pid));
const fr=()=>SAVE.fr=SAVE.fr&&typeof SAVE.fr==='object'?SAVE.fr:{};
export const isFriend=id=>own(fr(),id)&&!fr()[id].x;
export function friend(id,on,n=''){if(id===meId())return;fr()[id]={n:clean(n)||fr()[id]?.n||'Player',t:Date.now(),x:on?0:1};save();onCh()}
/* egy jelenlévő tartós azonosítója: a bejelentkezett fióké, vagy a saját gépén kapott (az utóbbi sosem adhatja ki magát fióknak) */
const idOf=p=>p?.by&&typeof p.by==='string'?p.by:PID.test(p?.presence?.u?.i||'')?p.presence.u.i:null;
/* akivel egy csapatban játszottál, barát lesz; akit kivettél, nem kerül vissza magától */
export function meet(){let ch=0;const L=N.room?.peers()||[];for(const o of N.players.values()){const id=o.by||idOf(L.find(p=>p.peer===o.peer));if(!id||id===meId())continue;const f=fr()[id];if(!f){fr()[id]={n:o.name,t:Date.now(),x:0};ch=1}else if(!f.x&&f.n!==o.name){f.n=o.name;ch=1}}if(ch){save();onCh()}}
/* ── Mások lapjai ── */
const shared=new Map(),seen=new Map();{try{const q=JSON.parse(localStorage.getItem(SK)||'[]');for(const[id,v]of q){const e=read(v);if(e&&typeof id==='string')seen.set(id,e)}}catch{}}
const keepSeen=()=>{try{localStorage.setItem(SK,JSON.stringify([...seen].slice(-200).map(([id,e])=>[id,wire(e)])))}catch{}};
/* a tárolt alak: minden szám ellenőrizve, a név tisztítva */
function read(v){if(!v||typeof v!=='object'||!v.b||typeof v.b!=='object')return null;const e={n:clean(v.n)||'Player',s:SKINS.some(s=>s.id===v.s)?v.s:'katona',r:int(v.r,1,100,1),b:{}};for(const m in MAPS){if(!own(v.b,m))continue;for(const q of MODE){const a=v.b[m]?.[q];if(!Array.isArray(a)||a.length<6||a.slice(0,6).some(v=>typeof v!=='number'||!isFinite(v))||a[0]<1||a[0]>300||a[1]>1e5||a[3]>Date.now()+9e7)continue;const r=fix({w:a[0],k:a[1],d:a[2],t:a[3],p:a[4],o:a[5],m:q==='m'});if(r.w>0)(e.b[m]=e.b[m]||{})[q]=r}}return e}
const wire=e=>{const b={};for(const m in e.b)for(const q in e.b[m]){const r=e.b[m][q];(b[m]=b[m]||{})[q]=[r.w,r.k,r.d,r.t,r.p,r.o]}return{v:1,n:e.n,s:e.s,r:e.r,b}};
const joinE=(a,b)=>{const o={n:b.n,s:b.s,r:Math.max(a.r,b.r),b:{}};for(const e of[a,b])for(const m in e.b)for(const q in e.b[m]){const t=o.b[m]=o.b[m]||{};if(!t[q]||better(e.b[m][q],t[q])<0)t[q]=e.b[m][q]}return o};
let base=null;/* a közös listán már fent lévő saját lapom */
function my(){const e={n:clean(SAVE.nick)||'Player',s:SAVE.skin,r:rankOf(SAVE.total),b:{}};for(const m in MAPS)for(const q of MODE){const r=mine(m,q);if(r)(e.b[m]=e.b[m]||{})[q]=r}return base?{...joinE(base,e),n:e.n,s:e.s,r:e.r}:e}
/* ── Közös lista ── */
let busy=false,again=false,last='',pt=0;
export const later=(ms=4000)=>{clearTimeout(pt);pt=setTimeout(push,ms)};
async function push(){if(!db||!uid||canW===false)return;const o=wire(my()),j=JSON.stringify(o);if(!Object.keys(o.b).length||j===last)return;if(busy){again=true;return}busy=true;try{await db.doc('ranks/'+uid).set({...o,t:Date.now()});last=j;canW=true}catch(e){if(e?.code==='invalid_argument'){canW=false;onCh()}else if(e?.code==='unavailable')later(20000)}finally{busy=false;if(again){again=false;later()}}}
/* a mentés kapcsolódása után hívódik; db nélkül csak a helyi eredmények látszanak */
export async function attach(o){if(!o?.db){state='off';onCh();return}db=o.db;uid=o.uid||null;const u=o.user;try{adm=await u?.canEdit?.()||false;if(await u?.can?.('data.write')===false&&!adm)canW=false}catch{}state='idle';if(uid&&canW!==false)try{const s=await db.doc('ranks/'+uid).get();if(s.exists){base=read(s.data());if(base)last=JSON.stringify(wire(base))}push()}catch{later(20000)}if(want)listen();onCh()}
let want=false,lt=0;
export function listen(){want=true;if(!db||un)return;state='load';clearTimeout(lt);lt=setTimeout(()=>{if(state==='load'){state='slow';onCh()}},10000);un=db.collection('ranks').limit(1000).onSnapshot(s=>{shared.clear();for(const d of s.docs){const e=read(d.data());if(e)shared.set(d.id,e)}if(!s.metadata?.fromCache){clearTimeout(lt);state='on'}onCh()},()=>{clearTimeout(lt);un=null;state='fail';onCh()})}
/* ── Aki most itt van: az eredményeit magával hozza, így az is látszik, aki a közös listára nem írhat ── */
export function card(){const l=[],e=my();for(const m in e.b)for(const q in e.b[m]){const r=e.b[m][q];l.push([m,q==='m'?1:0,r.w,r.k,r.d,Math.round(r.t/6e4),r.p,r.o])}return{l,...(uid?{}:{i:meId()}),...(uid&&canW===true?{}:{nw:1})}}
const old=new WeakSet(),sent=new Map();let chain=Promise.resolve();
export function scan(){let ch=0;for(const p of N.room?.peers()||[]){const u=p.presence?.u;if(p.sameTab||p.isMe||p.kind==='agent'||!u||typeof u!=='object'||!Array.isArray(u.l)||old.has(p))continue;old.add(p);const id=idOf(p);if(!id||id===meId())continue;const b={};for(const a of u.l.slice(0,40))if(Array.isArray(a)&&typeof a[0]==='string'&&own(MAPS,a[0]))(b[a[0]]=b[a[0]]||{})[a[1]?'m':'s']=[a[2],a[3],a[4],num(a[5],0,1e9)*6e4,num(a[6],1,4,1),num(a[7],-1,1e6,-1)];let e=read({n:u.n,s:u.s,r:u.r,b});if(!e)continue;const o=seen.get(id);if(o)e=joinE(o,e);seen.delete(id);seen.set(id,e);ch=1;if(u.nw===1&&adm&&db)chain=chain.then(()=>relay(id,e))}if(ch){keepSeen();onCh()}}
/* a játék gazdája felírja annak az eredményét, aki maga nem írhat a közös listára */
async function relay(id,e){const j=JSON.stringify(wire(e).b);if(sent.get(id)===j)return;sent.set(id,j);try{const d=db.doc('ranks/'+id),s=await d.get(),o=s.exists?read(s.data()):null,m=o?joinE(o,e):e;if(!Object.keys(m.b).length||o&&JSON.stringify(wire(o))===JSON.stringify(wire(m)))return;await d.set({...wire(m),t:Date.now()})}catch{sent.delete(id)}}
/* ── Képernyő ── */
const top=(b,f)=>b?(f?b[f]||null:[b.s,b.m].filter(Boolean).sort(better)[0]||null):null;
/* tab: all, friends, me; f: '' mind, s egyedül, m többen */
export function rows(tab,map,f){const id0=meId();if(tab==='me')return[...runs(map)].filter(r=>!f||(f==='m')===!!r.m).sort(better).slice(0,KEEP).map((r,i)=>({n:i+1,id:id0,me:true,r}));
  const E=new Map();for(const S of[seen,shared])for(const[id,e]of S)if(id!==id0)E.set(id,E.has(id)?joinE(E.get(id),e):e);E.set(id0,my());const L=[],no=[];if(tab==='friends')for(const id in fr())if(isFriend(id)&&!E.has(id))no.push({id,e:{n:fr()[id].n,s:'katona',r:1,b:{}},r:null});
  for(const[id,e]of E){if(tab==='friends'&&id!==id0&&!isFriend(id))continue;const r=top(e.b[map],f);if(r)L.push({id,e,r,me:id===id0});else if(tab==='friends'&&id!==id0)no.push({id,e,r:null})}
  L.sort((a,b)=>better(a.r,b.r));L.forEach((x,i)=>x.n=i+1);const c=L.slice(0,100),i=L.findIndex(x=>x.me);if(i>=100)c.push(L[i]);return c.concat(no)}
const esc=s=>String(s).replace(/[<>&"]/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[x])),DF=['Easy','Normal','Hard'],fmt=v=>v<0?'–':v.toLocaleString('en-US'),day=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'–';
const face=s=>{const i=Math.max(0,SKINS.findIndex(q=>q.id===s));return`<i class="cp" style="background-position:${i%4/3*100}% ${Math.floor(i/4)/3*100}%"></i>`};
export function html(tab,map,f){const me=tab==='me';return rows(tab,map,f).map(x=>{const r=x.r,fb=me||x.me?'':isFriend(x.id)?`<button class="ln" data-f="${esc(x.id)}" data-on="0">Remove friend</button>`:`<button class="ln" data-f="${esc(x.id)}" data-on="1">Add friend</button>`;
  const who=me?'':`<td class="who"><div>${face(x.e.s)}<span><b>${esc(x.e.n)}${x.me?' <u>You</u>':''}</b><small>Level ${x.e.r} ${rankTag(x.e.r)}</small></span></div></td>`;
  if(!r)return`<tr class="no"><td class="n">–</td>${who}<td colspan="4">No run on this map yet</td><td class="f">${fb}</td></tr>`;
  return`<tr class="${x.me&&!me?'me ':''}${x.n<4?'t'+x.n:''}"><td class="n">${x.n}</td>${who}<td class="w">${r.w}</td><td class="k">${fmt(r.k)}${r.m&&r.o>=0?`<small>${fmt(r.o)} by ${me||x.me?'you':'this player'}</small>`:''}</td><td class="m">${r.m?`Multiplayer<small>${r.p>1?r.p+' players, ':''}${DF[r.d]}</small>`:`Solo<small>${DF[r.d]}</small>`}</td><td class="d">${day(r.t)}</td><td class="f">${fb}</td></tr>`}).join('')}
/* mit érdemes tudni az éppen látott listáról */
export function note(tab,map,f){const n=rows(tab,map,f),L=[],mo=f==='s'?'solo ':f==='m'?'multiplayer ':'';if(tab==='me')return n.length?'':`You have no ${mo}run on this map yet.`;
  if(tab==='friends'&&!Object.keys(fr()).some(isFriend))L.push('No friends yet. Play a match in a squad and your teammates appear here, or press Add friend on the Global tab.');else if(!n.some(x=>x.r))L.push(`Nobody has a ${mo}run on this map yet. Be the first.`);
  if(state==='wait'||state==='load')L.push('Loading scores…');else if(state==='slow')L.push('The shared list is not answering yet, so this may be out of date.');else if(state==='fail')L.push('The shared list could not be loaded. Try again later.');else if(state==='off')L.push('Here you see your own scores and those of the players you have been in a squad with.');else if(canW===false||!uid)L.push('Your own scores join the shared list the next time you are online together with the owner of the game.');return L.join(' ')}