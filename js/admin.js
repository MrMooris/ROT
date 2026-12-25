// Chat és admin parancsok. A T gomb nyitja, a / jellel kezdődő sor parancs
import {THREE,V,min,max,clamp,rnd,Q} from './core.js';
import * as Gm from './game.js';import {W,ORDER,CAMO,SAVE,save,TIER,lvXP,rankOf,opOpen} from './weapons.js';
import {PERK,KEYS,pet} from './perks.js';import {BREEDS,breed,unlock,count} from './kennel.js';import {BOSS} from './boss.js';import * as WXR from './ido.js';import {MEL,MKEYS} from './steel.js';import {SKINS,dress} from './chars.js';import {bolt} from './bolt.js';import * as HT from './titok.js';import {N,emit} from './net.js';import * as snd from './audio.js';import {MAPS} from './maps.js';
const {S,P,K,wp}=Gm,$=i=>document.getElementById(i),A=()=>Gm.adm;
const num=(v,a,b,d)=>{const n=parseFloat(v);return isFinite(n)?clamp(n,a,b):d},onoff=(cur,v)=>v==='on'||v==='1'?true:v==='off'||v==='0'?false:!cur,yes=b=>b?'on':'off';
const bad=(what,L)=>{throw Error(`Unknown ${what}. Use: ${L.join(', ')}.`)},of=(v,L,what)=>{v=String(v||'').toLowerCase();return L.find(x=>x.toLowerCase()===v)||L.find(x=>v&&x.toLowerCase().startsWith(v))||bad(what,L)};
const ZT={walker:'walker',runner:'runner',crawler:'walker',bloater:'bloater',brute:'brute',spitter:'spitter',screamer:'screamer',armored:'armored'},GN={pistol:'pistol',mp5:'smg',smg:'smg',shotgun:'shotgun',ak:'akm',akm:'akm',m4:'m4',sniper:'sniper'};
async function put(type,n,o={}){const a=A(),D=Gm.DIFF[S.diff];let k=0;for(let i=0;i<n;i++){if(Gm.horde.list.filter(z=>z.st!=='dead').length>=40)break;const f=o.near,q=f?front(6+rnd(3)):null,[x,z]=q||a.spot(),m=Gm.horde.spawn(type,x,z,{names:Gm.st.S.zombies,wave:max(1,S.wave),hp:D.hp,spd:D.spd,indoor:Gm.st.cfg.indoor,...o});if(m){m.id=a.newId();k++}}Gm.adm.left();return k}
const front=d=>{const w=Gm.st.world;for(let i=0;i<20;i++){const a=P.yaw+rnd(-.5,.5)*(1+i*.15),r=d*(1-i*.02),x=P.pos.x-Math.sin(a)*r,z=P.pos.z-Math.cos(a)*r,c=w.cell(x,z);if(!w.blocked[c]&&w.field[c]<1e8)return[x,z]}return null};
const G='game',L='any';
/* ahova éppen nézel */
const aim=(d=60)=>{const c=Gm.cam,o=c.position.clone(),f=V(0,0,-1).applyQuaternion(c.quaternion),h=Gm.st.world.ray(o,f,d);let t=h.t;for(const z of Gm.horde.list)if(z.st!=='dead'){const x=z.pos.x-o.x,q=z.pos.z-o.z,u=x*f.x+q*f.z;if(u>0&&u<t&&Math.hypot(x-f.x*u,q-f.z*u)<.6)t=u}return o.addScaledVector(f,max(1.5,t-.15))};
const isRain=()=>{const n=WXR.now();return n?/^(rain|storm)$/.test(n):!!Gm.st.cfg.rain};
/* név: [használat, leírás, hol, függvény, rövid alak]; a leírás a /help listában jelenik meg */
export const CMD={
 help:['/help [command]','List every command, or explain one',L,a=>{const n=a[0]&&a[0].replace('/','').toLowerCase(),c=n&&CMD[SHORT[n]||n];if(c)return use(c)+'  '+c[1];for(const k in CMD)say(use(CMD[k]),CMD[k][1],'help');say('/wr','Weather back to normal, same as /weather reset','help');return''},'h'],
 god:['/god [on|off]','You take no damage',G,a=>'God mode '+yes(S.god=onoff(S.god,a[0])),'g'],
 points:['/points 5000','Get points (negative takes them away)',G,a=>{const n=num(a[0],-1e6,1e6,5000);S.pts=max(0,S.pts+n);Gm.uiPts();return`${n<0?'':'+'}${Gm.fmt(n)} points`},'p'],
 cores:['/cores 3','Get boss cores for the top weapon tiers',G,a=>{const n=num(a[0],0,99,3)|0;P.cores=(P.cores||0)+n;Gm.uiPts();return`+${n} boss cores`},'c'],
 ammo:['/ammo [on|off]','Endless ammo, no reloading',G,a=>'Endless ammo '+yes(S.infAmmo=onoff(S.infAmmo,a[0])),'a'],
 max:['/max','Refill every weapon and grenade once',G,()=>{A().fillAll();return'Everything refilled'},'m'],
 nades:['/nades 10','Get grenades',G,a=>{const n=num(a[0],1,99,10)|0;P.nades=min(99,P.nades+n);Gm.adm.ammo();return`+${n} grenades`},'n'],
 give:['/give m4 [tier]','Get a weapon: pistol, mp5, shotgun, akm, m4, sniper',G,async a=>{const k=GN[of(a[0],Object.keys(GN),'weapon')];await Gm.vw.load([k]);A().give(k);if(a[1]!=null)setTimeout(()=>A().tier(k,num(a[1],0,5,0)|0),500);return W[k].n},'gv'],
 heavy:['/heavy [parts]','Get the secret weapon of this map at once, or only its four pieces to assemble at the station',G,a=>{if(a[0]&&a[0].toLowerCase().startsWith('p')){for(let i=0;i<4;i++)HT.fake(i);return'All four pieces are yours, take them to the station'}if(Gm.own.some(o=>o.k==='hh')){A().fillAll();return'You already have it, refilled'}A().heavy();for(let i=0;i<4;i++)HT.fake(i);return W.hh.n},'hh'],
 tier:['/tier 5','Set the upgrade tier of the weapon in your hands, 0 to 5',G,a=>{const t=num(a[0],0,5,5)|0;if(Gm.gun().k==='hh')return'The Heavy Hitter has no tiers';A().tier(Gm.gun().k,t);return`${W[Gm.gun().k].n}: ${TIER[t].n}`},'t'],
 insta:['/insta [on|off]','Every hit kills, bosses too',G,a=>'One-hit kills '+yes(S.oneHit=onoff(S.oneHit,a[0])),'i'],
 perk:['/perk speed 3','Set a trader perk (or: /perk all, /perk none)',G,a=>{const q=String(a[0]||'all').toLowerCase();if(q==='all'||q==='none'){for(const k of KEYS)P.pk[k]=q==='all'?PERK[k].c.length:0}else{const k=of(q,KEYS,'perk');P.pk[k]=num(a[1],0,PERK[k].c.length,PERK[k].c.length)|0}if(P.pk.dog)pet.on||pet.call();else pet.free();return'Perks set'},'pk'],
 dog:['/dog husky','Call a dog of any breed for this run',G,a=>{const id=a[0]?of(a[0],BREEDS.map(b=>b.id),'breed'):SAVE.dog;pet.free();P.pk.dog=max(1,P.pk.dog||0);pet.call(breed(id));return breed(id).n},'d'],
 speed:['/speed 1.5','Your movement speed, 0.5 to 4',G,a=>{S.fast=num(a[0],.5,4,1);return'Speed '+S.fast+'x'},'s'],
 fly:['/fly [on|off]','Fly through walls: jump key up, left Ctrl down',G,a=>{S.fly=onoff(S.fly,a[0]);if(!S.fly){Gm.st.world.collide(P.pos,.4);P.vy=0}return'Flying '+yes(S.fly)},'fl'],
 hp:['/hp 100','Set your health, 1 to 100',G,a=>{P.hp=num(a[0],1,100,100);return'Health '+P.hp},'hl'],
 heal:['/heal','Full health, and back on your feet if you are down',G,()=>{if(P.state===1)Gm.rise(100,'Back on your feet');else if(P.state)return'Too late for that';P.hp=100;return'Healed'},'he'],
 tp:['/tp bench','Teleport: start, bench, crate, box, trader',G,a=>{const M={start:0,bench:'bench',crate:'ammo',box:'box',trader:'vend'},k=of(a[0]||'start',Object.keys(M),'place'),s=k==='start'?null:Gm.shops.find(s=>s.k===M[k]);if(k!=='start'&&!s)return'Not on this map';const q=s?{x:s.p.x,z:s.p.z}:{x:Gm.st.S.start[0],z:Gm.st.S.start[1]};Gm.st.world.collide(q,.4);P.pos.set(q.x,0,q.z);P.y=0;P.vel.set(0,0,0);return'Moved to '+k},'to'],
 wave:['/wave 10','Jump straight to a wave',G,a=>{const n=num(a[0],1,200,S.wave+1)|0;Gm.horde.clear();S.toSpawn=[];S.wave=n-1;S.breakT=0;A().nextWave();return'Wave '+n},'w'],
 skip:['/skip','End this wave now',G,()=>{S.toSpawn=[];A().killAll(true);return'Wave cleared'},'sk'],
 hold:['/hold [on|off]','No new zombies arrive until you turn it off',G,a=>'Waves '+((S.hold=onoff(S.hold,a[0]))?'on hold':'running'),'ho'],
 kill:['/kill','Kill everything on the map, bosses too',G,()=>{A().killAll(true);return'All dead'},'k'],
 spawn:['/spawn runner 5','Zombies: walker, runner, crawler, bloater, brute, spitter, screamer, armored',G,async a=>{const t=of(a[0]||'walker',Object.keys(ZT),'zombie'),n=await put(ZT[t],num(a[1],1,30,1)|0,{near:true,crawl:t==='crawler'});return`${n} x ${t}`},'sp'],
 boss:['/boss ringer','Bosses: ringer, butcher, colonel, matron, brood, oni, knight, foreman, wendigo, ringmaster',G,async a=>{const k0=of(a[0]||'ringer',Object.keys(BOSS).map(k=>k==='porond'?'ringmaster':k),'boss'),k=k0==='ringmaster'?'porond':k0;say('','Loading '+BOSS[k].n+'…');await Promise.all([Gm.horde.one(k),snd.bank(k)]);await put('boss',num(a[1],1,3,1)|0,{near:true,boss:k});return BOSS[k].n},'b'],
 freeze:['/freeze [on|off]','Zombies stand still',G,a=>'Freeze '+yes(Gm.cb.frozen=onoff(Gm.cb.frozen,a[0])),'f'],
 zspeed:['/zspeed 0.5','Zombie speed, 0.1 to 4',G,a=>{Gm.cb.zs=num(a[0],.1,4,1);return'Zombie speed '+Gm.cb.zs+'x'},'zs'],
 zsize:['/zsize 0.5','Size of the zombies that arrive from now on, 0.35 to 2',G,a=>{Gm.horde.zk=num(a[0],.35,2,1);return'Zombie size '+Gm.horde.zk+'x'},'zz'],
 drop:['/drop max','Power-ups: max, x2, insta, nuke',G,a=>{const k=of(a[0]||'max',Object.keys(Gm.DROP),'power-up'),q=front(3)||[P.pos.x,P.pos.z];Gm.drop(q[0],q[1],k);return Gm.DROP[k].n},'dr'],
 bolt:['/bolt','Lightning strikes where you look',G,()=>{const p=aim(80);if(!Gm.st.cfg.indoor)for(let i=0;i<2;i++)bolt(V(p.x+rnd(-9,9),60,p.z+rnd(-9,9)),p,{w:1.5-i*.6,life:.4,lv:7,br:5,amp:.15,c:0x8fb0ff});Gm.explode(p,3.4,900,0);snd.play('thunder',{pos:p,g:1.3,ref:14,far:120,wet:.3});return''},'bt'],
 boom:['/boom','An explosion where you look (it does not hurt you)',G,()=>{Gm.explode(aim(60),5,1600,0);return''},'bm'],
 jump:['/jump 2','How high you jump, 0.5 to 4',G,a=>{S.jmp=num(a[0],.5,4,1);return'Jump '+S.jmp+'x'},'j'],
 gravity:['/gravity 0.3','Gravity, 0.1 to 3',G,a=>{S.grav=num(a[0],.1,3,1);return'Gravity '+S.grav+'x'},'gr'],
 blade:['/blade katana','Choose a blade: knife, katana, sword (add storm for the lightning edge)',G,a=>{const k=of(a[0]||SAVE.mel,MKEYS,'blade');SAVE.mel=k;save();if(a[1]){P.sb=P.sb||{};P.sb[k]=1}return MEL[k].n+(P.sb?.[k]?', storm edge':'')},'bl'],
 weather:['/weather storm','Weather on any map: clear, rain, storm, snow, blizzard, fog, sand, ash, blood, or reset',G,a=>{const k=of(a[0]||'reset',[...WXR.NAMES,'reset'],'weather');Gm.setWx(k==='reset'?null:k);return k==='reset'?'Weather back to normal':WXR.WX[k].n},'wt'],
 night:['/night 1','Time of day: 0 dusk, 1 deep night, or auto',G,a=>{if(a[0]==='auto'||a[0]==null){S.nightF=null;return'Time follows the waves'}S.nightF=num(a[0],0,1,1);return'Night '+S.nightF},'nt'],
 rain:['/rain [on|off]','Rain on or off',G,a=>{const on=onoff(isRain(),a[0]);Gm.setWx(on?'rain':Gm.st.cfg.rain?'dry':null);return'Rain '+yes(on)},'r'],
 slowmo:['/slowmo 0.3','Game speed, 0.1 to 2 (solo only)',G,a=>{if(N.on)return'Solo only';S.rate=num(a[0],.1,2,1);return'Game speed '+S.rate+'x'},'sm'],
 clean:['/clean','Wipe away blood, bodies and shell casings',G,()=>{Gm.clearFx();return'Clean'},'cl'],
 stats:['/stats','Your numbers in this match',G,()=>`Wave ${S.wave}, ${S.kills} kills, ${S.shots?Math.min(100,Math.round(S.hits/S.shots*100)):0}% hits, ${Gm.horde.alive()} zombies alive`,'ss'],
 where:['/where','Your position on the map',G,()=>`x ${P.pos.x.toFixed(1)}, z ${P.pos.z.toFixed(1)}, height ${P.y.toFixed(1)}`,'wh'],
 reset:['/reset','Turn every cheat off again',G,()=>{A().calm();return'All cheats are off'},'rs'],
 op:['/op ronin','Change your operator: '+SKINS.map(s=>s.n.toLowerCase()).join(', '),L,a=>{const n=of(a[0]||'soldier',SKINS.map(s=>s.n),'operator'),s=SKINS.find(s=>s.n===n);SAVE.skin=s.id;if(opOpen(s))save();dress(Gm.vw,s.id);onMenu();return s.n+(opOpen(s)?'':' (only for now, still locked)')},'o'],
 xp:['/xp 5000','Get experience for your level',L,a=>{const n=num(a[0],1,1e6,5000)|0;SAVE.total+=n;const g=Gm.gun();if(S.mode!=='menu'&&g)SAVE.xp[g.k]=(SAVE.xp[g.k]||0)+n;save();onMenu();return`+${Gm.fmt(n)} XP, level ${rankOf(SAVE.total)}`},'x'],
 unlock:['/unlock dogs','Unlock dogs, guns, camos, operators or all',L,a=>{const k=of(a[0]||'all',['dogs','guns','camos','operators','all'],'group');if(k==='operators'||k==='all')SAVE.ops=SKINS.filter(s=>s.u).map(s=>s.id);if(k==='dogs'||k==='all')for(const b of BREEDS)unlock(b.id);if(k==='guns'||k==='all'){let r=rankOf(SAVE.total);const need=max(...ORDER.map(g=>W[g].rank));while(rankOf(SAVE.total)<need)SAVE.total+=500;for(const g of ORDER)SAVE.xp[g]=max(SAVE.xp[g]||0,lvXP(12))}if(k==='camos'||k==='all')for(const g of ORDER)SAVE.kills[g]=max(SAVE.kills[g]||0,...Object.values(CAMO).map(c=>c.k||0));save();onMenu();return'Unlocked: '+k},'u']};
/* rövid alakok: /g ugyanaz, mint /god. A teljes névnek mindig elsőbbsége van */
export const SHORT={},ALSO={wr:['weather','reset']};for(const k in CMD)if(CMD[k][4])SHORT[CMD[k][4]]=k;
const use=c=>c[4]?c[0]+'  (/'+c[4]+')':c[0],SOFT=/^(help|weather|rain|night|stats|where|clean|op)$/;
/* a csapatvezető időjárása a társaknál is átvált */
export function sync(t){const p=t.slice(1).split(/\s+/),k=(p[0]||'').toLowerCase();if((k==='weather'||k==='rain'||k==='night')&&Gm.live())try{CMD[k][3](p.slice(1))}catch{}}
let onMenu=()=>{};
/* ── Napló: minden szöveg szövegként kerül ki, sosem kódként ── */
export function say(who,text,cls='',col){const b=$('clog'),d=document.createElement('p');if(cls)d.className=cls;if(who){const s=document.createElement('b');s.textContent=who;if(col)s.style.color=col;d.append(s,' ')}d.append(text);b.append(d);while(b.children.length>60)b.firstChild.remove();b.scrollTop=1e6;if(!S.chat){d.classList.add('fly');setTimeout(()=>d.classList.remove('fly'),9000)}return d}
export async function run(line){let t=line.slice(1).trim().split(/\s+/),n=(t.shift()||'').toLowerCase();if(!CMD[n]){if(ALSO[n]){t=ALSO[n].slice(1).concat(t);n=ALSO[n][0]}else if(SHORT[n])n=SHORT[n]}const c=CMD[n];if(!c){const near=Object.keys(CMD).filter(k=>n&&k.startsWith(n[0])).slice(0,4);say('',`No such command: /${n}. ${near.length?'Did you mean '+near.map(k=>'/'+k).join(', ')+'? ':''}Type /help for the list.`,'err');return}
  if(c[2]===G){if(!Gm.live()){say('','Start a match first, then type this again.','err');return}if(N.on&&!N.host){say('','Only the squad leader can use this one.','err');return}}
  try{const r=await c[3](t);if(r)say('',r,'ok');if(c[2]===G&&n!=='help'){if(!S.admin&&!SOFT.test(n)){S.admin=true;count.off=true;say('','Admin run: records, missions and operator unlocks do not count until the next match.')}snd.play('uok',{g:.6,wet:0});if(N.on&&N.host)emit('c','/'+n+(t.length?' '+t.join(' '):''))}}catch(e){say('',e.message,'err')}}
/* ── Beviteli mező ── */
const hist=[];let hi_=0,close_=()=>{};
const inp=()=>$('cin');
export function open(){if(S.chat)return;S.chat=true;for(const k in K)K[k]=false;wp.fire=false;wp.adsOn=false;$('chat').classList.add('on');$('cform').hidden=false;const i=inp();i.value='';hint();$('clog').scrollTop=1e6;setTimeout(()=>i.focus({preventScroll:true}),0)}
export function close(){if(!S.chat)return;S.chat=false;$('chat').classList.remove('on');$('cform').hidden=true;$('chint').replaceChildren();inp().blur();close_()}
function hint(){const v=inp().value,b=$('chint');if(v[0]!=='/'){b.replaceChildren();return}const n=v.slice(1).split(/\s/)[0].toLowerCase(),full=SHORT[n]||(ALSO[n]&&ALSO[n][0]),L=(v.includes(' ')?Object.keys(CMD).filter(k=>k===n||k===full):[...new Set([full,...Object.keys(CMD).filter(k=>k.startsWith(n))].filter(Boolean))]).slice(0,7);b.replaceChildren(...L.map(k=>{const d=document.createElement('button'),a=document.createElement('b');d.type='button';a.textContent=use(CMD[k]);d.append(a,' '+CMD[k][1]);d.onclick=()=>{inp().value='/'+k+' ';inp().focus();hint()};return d}))}
export function init(o){onMenu=o.menu||onMenu;close_=o.closed||close_;const i=inp();i.maxLength=140;i.oninput=hint;$('cform').onsubmit=e=>{e.preventDefault();const v=i.value.trim();if(v){hist.push(v);hi_=hist.length;if(v[0]==='/')run(v);else{say(N.name||SAVE.nick||'You',v,'',o.col?.());if(N.on)emit('c',v);else if(!said){said=true;say('','You are playing alone. Commands start with a slash, for example /help.')}}}close()};
  i.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='Tab'){e.preventDefault();const b=$('chint').firstChild;b?.click()}else if(e.key==='ArrowUp'||e.key==='ArrowDown'){if(!hist.length)return;e.preventDefault();hi_=clamp(hi_+(e.key==='ArrowUp'?-1:1),0,hist.length);i.value=hist[hi_]||'';hint()}};i.onkeyup=e=>e.stopPropagation()}
let said=false;
