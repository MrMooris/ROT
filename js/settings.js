// Beállítások: alapértékek, alkalmazás, gombkiosztás, füles menü
import {Q,setQuality,clamp} from './core.js';
import {SAVE,save} from './weapons.js';import * as snd from './audio.js';
export const BIND={fwd:['KeyW','Move forward'],back:['KeyS','Move back'],left:['KeyA','Move left'],right:['KeyD','Move right'],sprint:['ShiftLeft','Sprint'],jump:['Space','Jump'],leanL:['KeyQ','Lean left'],leanR:['KeyE','Lean right'],use:['KeyF','Use, buy, talk, revive'],reload:['KeyR','Reload'],melee:['KeyV','Quick melee'],nade:['KeyG','Grenade'],dash:['KeyC','Dash, once bought'],torch:['KeyX','Flashlight'],insp:['KeyH','Inspect weapon'],w1:['Digit1','Weapon 1'],w2:['Digit2','Weapon 2'],w3:['Digit3','Weapon 3'],w4:['Digit4','Melee weapon'],w5:['Digit5','Heavy Hitter'],craft:['KeyK','Forge the Heavy Hitter, at the station'],chat:['KeyT','Chat and commands'],pause:['KeyP','Pause']};
const DEF={shadow:'a',ao:'a',aa:'a',grass:'a',res:1,bloom:1,bright:1,grain:1,ca:1,vig:1,sharp:1,fov:74,gfov:56,cap:0,parts:1,dyn:true,
 fx:1,voice:1,music:.8,amb:1,ui:1,hrtf:false,night:false,mute:true,
 ads:1,scope:1,inv:false,adsT:false,runT:false,leanT:false,relA:true,smooth:0,pad:true,psens:1,pdead:.14,
 shake:1,bob:1,blood:2,marker:true,hsnd:true,dmg:true,tips:true,
 cross:'cross',ccol:'#ffffff',csize:1,cgap:1,cthick:2,cdyn:true,hud:1,hop:1,feed:true};
export const O=new Proxy({},{get:(_,k)=>SAVE.o?.[k]??DEF[k],set:(_,k,v)=>{(SAVE.o=SAVE.o||{})[k]=v;return true}});
export const key=a=>SAVE.bind?.[a]||BIND[a][0];
export const keyName=c=>({Space:'Space',ShiftLeft:'L Shift',ShiftRight:'R Shift',ControlLeft:'L Ctrl',ControlRight:'R Ctrl',AltLeft:'L Alt',AltRight:'R Alt',Tab:'Tab',CapsLock:'Caps',Backquote:'`',Mouse1:'Middle mouse',Mouse3:'Mouse 4',Mouse4:'Mouse 5'}[c]||c.replace(/^Key|^Digit/,'').replace('Arrow','Arrow ').replace('Numpad','Num '));
export const action=c=>{for(const a in BIND)if(key(a)===c)return a;return null};
/* a füleken belüli sorok: [kulcs, felirat, típus, …] */
const pc=v=>Math.round(v*100)+'%',x2=v=>v.toFixed(2)+'x',TABS={
 Graphics:[['_q','Quality preset','sel',[['a','Automatic'],['0','Low'],['1','Medium'],['2','High'],['3','Ultra']],'Automatic keeps the game smooth on your machine.'],
  ['res','Resolution scale','rng',.5,1.5,.05,pc],['shadow','Shadows','sel',[['a','From preset'],['0','Off'],['1','Low'],['2','High'],['3','Ultra']]],['ao','Ambient occlusion','sel',[['a','From preset'],['0','Off'],['1','On']]],['aa','Anti-aliasing','sel',[['a','From preset'],['0','Off'],['2','MSAA 2x'],['4','MSAA 4x'],['8','MSAA 8x']]],['grass','Vegetation density','sel',[['a','From preset'],['0.2','Low'],['0.6','Medium'],['1','High']],'Applies when the next map loads.'],
  '#Image',['bright','Brightness','rng',.6,1.6,.05,pc],['bloom','Bloom','rng',0,2,.1,pc],['sharp','Sharpening','rng',0,2,.1,pc],['grain','Film grain','rng',0,2,.1,pc],['ca','Chromatic aberration','rng',0,2,.1,pc],['vig','Vignette','rng',0,1.5,.1,pc],
  '#Performance',['dyn','Steady frame rate','chk','Lowers the resolution a little when a scene gets heavy, and raises it back afterwards.'],['cap','Frame rate limit','sel',[[0,'Unlimited'],[30,'30'],[60,'60'],[90,'90'],[120,'120'],[144,'144']]],['parts','Particles','rng',.3,1.5,.1,pc],['_fps','Show frame rate','chk']],
 Audio:[['_vol','Master volume','rng',0,1,.02,pc],['fx','Weapons and effects','rng',0,1.5,.05,pc],['voice','Zombies and voices','rng',0,1.5,.05,pc],['music','Music','rng',0,1.5,.05,pc],['amb','Ambience','rng',0,1.5,.05,pc],['ui','Interface','rng',0,1.5,.05,pc],
  '#Output',['hrtf','3D sound for headphones','chk','You can hear whether a zombie is in front of you or behind.'],['night','Night mode','chk','Quiet sounds get louder, gunshots get softer.'],['mute','Mute when the window is in the background','chk']],
 Controls:[['_sens','Look sensitivity','rng',.1,4,.05,x2],['ads','Aiming multiplier','rng',.2,2,.05,x2],['scope','Scope multiplier','rng',.2,2,.05,x2],['smooth','Mouse smoothing','rng',0,.8,.05,pc],['inv','Invert vertical look','chk'],
  '#Behaviour',['adsT','Aim: press once instead of holding','chk'],['runT','Sprint: press once instead of holding','chk'],['leanT','Lean: press once instead of holding','chk'],['relA','Reload automatically when empty','chk'],
  '#Controller',['pad','Use a gamepad when connected','chk'],['psens','Stick sensitivity','rng',.2,3,.05,x2],['pdead','Stick dead zone','rng',.02,.4,.01,pc],
  '#Keys','@bind'],
 Gameplay:[['fov','Field of view','rng',60,105,1,v=>Math.round(v)+'°'],['gfov','Weapon field of view','rng',46,72,1,v=>Math.round(v)+'°'],['shake','Camera shake','rng',0,1.5,.1,pc],['bob','Head bob','rng',0,1.5,.1,pc],['blood','Blood and gore','sel',[[2,'Full'],[1,'Reduced'],[0,'Off']]],
  '#Feedback',['marker','Hit marker','chk'],['hsnd','Hit sound','chk'],['dmg','Damage numbers','chk'],['tips','Tips at the start of waves','chk']],
 HUD:[['cross','Crosshair','sel',[['cross','Cross'],['dotc','Cross with dot'],['dot','Dot'],['circle','Circle'],['none','None']]],['ccol','Crosshair colour','col',['#ffffff','#7dff6a','#5ad8ff','#ffe14a','#ff5a4a','#ff7ae0']],['csize','Crosshair size','rng',.5,2,.1,pc],['cthick','Crosshair thickness','rng',1,4,.5,v=>v+' px'],['cgap','Crosshair gap','rng',0,2,.1,pc],['cdyn','Crosshair opens with spread','chk'],'@prev',
  '#Display',['hud','HUD size','rng',.7,1.3,.05,pc],['hop','HUD opacity','rng',.3,1,.05,pc],['feed','Score feed','chk']]};
let H={},root,tab='Graphics',wait=null;
export function quality(){const a=SAVE.q==null,l=a?2:+SAVE.q;setQuality(min3(l));overrides(l);H.resize?.()}
const min3=l=>l>2?2:l;
export function overrides(l=Q.level){if(SAVE.q==='3'||l===3){Q.shadow=4096;Q.msaa=8;Q.dpr=2;Q.grass=1.25}const o=O;if(o.shadow!=='a'){const s=+o.shadow;Q.shadow=[512,1024,2048,4096][s];Q.spotShadow=s>1;Q.noShadow=s===0}else Q.noShadow=false;if(o.ao!=='a')Q.ao=o.ao==='1';if(o.aa!=='a')Q.msaa=+o.aa;if(o.grass!=='a')Q.grass=+o.grass;Q.user=o.res}
export function apply(k){const R=H.R?.(),st=H.st?.();if(!k||/^(_q|res|shadow|ao|aa)$/.test(k)){if(k)quality();else overrides()}if(R){const G=R.G;G.bright.value=O.bright;G.bloom.value=.055*O.bloom;G.sharp.value=.45*O.sharp;G.grain.value=O.grain;G.ca.value=O.ca;G.vig.value=.42*O.vig}for(const b of['fx','voice','music','amb','ui'])snd.setBus(b,O[b]);snd.S.hrtf=O.hrtf;if(!k||k==='night')snd.night(O.night);if(!k||k==='_vol')snd.vol(SAVE.vol);
  const s=document.documentElement.style;s.setProperty('--hud',O.hud);s.setProperty('--hop',O.hop);s.setProperty('--cc',O.ccol);s.setProperty('--ct',O.cthick+'px');s.setProperty('--cs',8*O.csize+'px');for(const id of['cross','cprev']){const e=document.getElementById(id);if(e)e.className='x-'+O.cross}H.applied?.(k)}
const get=k=>k==='_q'?SAVE.q??'a':k==='_vol'?SAVE.vol:k==='_sens'?SAVE.sens:k==='_fps'?!!SAVE.fps:O[k];
const put=(k,v)=>{if(k==='_q')SAVE.q=v==='a'?null:v;else if(k==='_vol')SAVE.vol=v;else if(k==='_sens')SAVE.sens=v;else if(k==='_fps')SAVE.fps=v;else O[k]=v;save();apply(k);H.dirty?.()};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
function rowOf(r){if(r==='@bind'){const g=el('div','binds');for(const a in BIND){const b=el('button','bind');b.dataset.a=a;b.append(el('span','',BIND[a][1]),el('kbd','',keyName(key(a))));b.onclick=()=>{for(const q of g.children)q.classList.remove('w');wait=a;b.classList.add('w');b.lastChild.textContent='Press a key'};g.append(b)}return g}
  if(r==='@prev'){const p=el('div','cprev');p.innerHTML='<div id="cprev"><i></i><i></i><i></i><i></i><i></i></div>';return p}
  if(typeof r==='string')return el('h3','',r.slice(1));const[k,n,t]=r,id='s-'+k,d=el('div','row t-'+t),L=el('label','',n);L.htmlFor=id;d.append(L);const v=get(k);let hint;
  if(t==='rng'){const[, , ,a,b,s,f]=r,i=el('input');Object.assign(i,{type:'range',id,min:a,max:b,step:s,value:v});const o=el('output','',f(+v));i.oninput=()=>{o.textContent=f(+i.value);put(k,+i.value)};d.append(i,o)}
  else if(t==='sel'){const i=el('select');i.id=id;for(const[a,b]of r[3]){const o=el('option','',b);o.value=a;i.append(o)}i.value=String(v);i.onchange=()=>{const q=r[3].find(x=>String(x[0])===i.value);put(k,q[0])};d.append(i);hint=r[4]}
  else if(t==='chk'){const i=el('input');Object.assign(i,{type:'checkbox',id,checked:!!v});i.onchange=()=>put(k,i.checked);d.append(i);hint=r[3]}
  else if(t==='col'){const w=el('div','cols');w.setAttribute('role','radiogroup');for(const c of r[3]){const b=el('button');b.style.background=c;b.setAttribute('role','radio');b.setAttribute('aria-label',c);b.setAttribute('aria-checked',c===v);b.onclick=()=>{put(k,c);for(const q of w.children)q.setAttribute('aria-checked',q===b)};w.append(b)}d.append(w)}
  if(hint)d.append(el('small','',hint));return d}
function draw(){const T=root.querySelector('.stabs'),B=root.querySelector('.sbody');T.replaceChildren(...Object.keys(TABS).map(n=>{const b=el('button','',n);b.setAttribute('role','tab');b.setAttribute('aria-selected',n===tab);b.onclick=()=>{tab=n;snd.play('uopen',{g:.5,wet:0});draw()};return b}));B.replaceChildren(...TABS[tab].map(rowOf));B.scrollTop=0;apply('x')}
export function open(){draw()}
export const waiting=()=>!!wait;
/* gomb átállítása: ha már foglalt, a két művelet gombot cserél */
export function capture(code){if(!wait)return false;const a=wait;wait=null;if(code!=='Escape'){const o=action(code),old=key(a);SAVE.bind=SAVE.bind||{};if(o&&o!==a)SAVE.bind[o]=old;SAVE.bind[a]=code;save();H.dirty?.()}draw2();H.bound?.();return true}
const draw2=()=>{const B=root.querySelector('.sbody'),y=B.scrollTop;draw();B.scrollTop=y};
export function reset(){const ks=TABS[tab].filter(r=>Array.isArray(r)).map(r=>r[0]);for(const k of ks){if(k==='_q')SAVE.q=null;else if(k==='_vol')SAVE.vol=.8;else if(k==='_sens')SAVE.sens=1;else if(k==='_fps')SAVE.fps=false;else if(SAVE.o)delete SAVE.o[k]}if(tab==='Controls')delete SAVE.bind;save();quality();apply();draw();H.bound?.();H.dirty?.()}
export function init(r,h){root=r;H=h}
/* ── Kontroller ── */
const pb={};
export function pad(dt,f){if(!O.pad||!navigator.getGamepads)return;let g;try{g=[...navigator.getGamepads()].find(p=>p&&p.connected&&p.mapping==='standard')}catch{return}if(!g){if(pb.on){pb.on=false;f.move(0,0)}return}pb.on=true;const d=O.pdead,ax=(x,y)=>{const l=Math.hypot(x,y);if(l<d)return[0,0];const k=Math.min(1,(l-d)/(1-d))/l;return[x*k,y*k]};const[a,b]=ax(g.axes[0],g.axes[1]),[c,e]=ax(g.axes[2],g.axes[3]);f.move(a,b);if(c||e)f.look(c*Math.abs(c)*1700*O.psens*dt,e*Math.abs(e)*1100*O.psens*dt);
  g.buttons.forEach((q,i)=>{const on=q.value>.4;if(on!==!!pb[i]){pb[i]=on;f.btn(i,on)}})}
