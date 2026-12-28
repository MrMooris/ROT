// Lobby: the squad stands on the selected map, name plates and invite slots follow the figures
import {THREE,V,PI,sin,cos,min,max,abs,clamp,lerp,damp,srgb} from './core.js';
import * as Gm from './game.js';import {Body,skinSrc,slot} from './mp.js';import {N,mates} from './net.js';
import {SAVE,ORDER,attOf,lvCode} from './weapons.js';import {lobbyDog,freeLobbyDog} from './pound.js';
const figs=new Map(),SL=[[0,0],[1.02,.55],[-1.02,.55],[.54,1.5]],SI=[[0,0],[.92,.6],[-.92,.6],[.40,1.55]];
export const lob={cards:[],drag:0,yaw:0,t:0,figs};const cp=V(),ct=V(),pv=V(),fw=V(),rt=V();let ready_=false;
/* who stands where: you in the middle, then the others in squad order */
export function crew(){const L=[{id:'me',name:N.name||SAVE.nick||'You',skin:SAVE.skin,k:SAVE.start,camo:attOf(SAVE.start).camo||'none',rank:lvCode(),ready:Gm.S.ready,host:!N.on||N.host,me:true}];if(N.on)for(const o of mates().sort((a,b)=>slot(a.peer)-slot(b.peer)))L.push({id:o.peer,name:o.name,skin:o.skin||'katona',k:o.k||'smg',camo:o.camo||'none',rank:o.rank||1,ready:o.ready,host:o.peer===N.hostPeer,away:o.state!=null&&o.state<3});return L.slice(0,4)}
export function clearLobby(){for(const f of figs.values())f.b?.free();figs.clear();freeLobbyDog()}
export function lobbyStep(dt){const st=Gm.st,D=st.S.lobby;if(!D)return;lob.t+=dt;const L=crew(),slots=D.slots?SI:SL;const nar=innerWidth/innerHeight<1;fw.set(D.f[0],0,D.f[1]).normalize();rt.set(fw.z,0,-fw.x);const sq=nar?.82:1;
  for(const[id,f]of figs)if(!L.some(m=>m.id===id)){f.b?.free();figs.delete(id)}
  L.forEach((m,i)=>{let f=figs.get(m.id);if(!f){f={t:0};figs.set(m.id,f)}if(f.b&&(f.b.skin!==m.skin||f.w!==st.world)){f.b.free();f.b=null}if(!f.b){const s=skinSrc(m.skin);if(s){f.b=new Body(i,s,m.skin);f.w=st.world;f.t=0;f.b.dot.visible=false}}if(!f.b)return;f.t+=dt;
    if(Gm.vw.g[m.k]){if(f.b.k!==m.k||f.b.cam_!==m.camo)f.b.gun(m.k,m.camo,0)}else if(!f.ld){f.ld=true;Gm.vw.load([m.k]).finally(()=>f.ld=false)}
    const[x,z]=slots[i];pv.set(D.at[0],0,D.at[1]).addScaledVector(rt,x*sq).addScaledVector(fw,-z);const yaw=Math.atan2(-fw.x,-fw.z)+PI*0+(m.me?lob.yaw:-x*.16)+sin(lob.t*.31+i*2)*.03;
    f.b.update({pos:{x:pv.x,y:0,z:pv.z},yaw,pitch:0,vx:0,vz:0,state:0,ok:true,rest:1,look:sin(lob.t*.37+i*1.7)*.22},dt);f.b.dot.visible=false});
  {const n=nar?.52:.74;pv.set(D.at[0],0,D.at[1]).addScaledVector(rt,-n).addScaledVector(fw,.42);lobbyDog(dt,st.world,st.scene,pv.x,pv.z,Math.atan2(fw.x,fw.z)+.38)}
  if(!lob.drag)lob.yaw=damp(lob.yaw,0,1.2,dt)}
export function lobbyCam(cam,dt){const D=Gm.st.S.lobby;if(!D)return false;const nar=innerWidth/innerHeight<1,n=crew().length;fw.set(D.f[0],0,D.f[1]).normalize();rt.set(fw.z,0,-fw.x);const d=nar?6.6:D.d||6.2,sh=nar?0:.12,t=lob.t;cp.set(D.at[0],(D.cy||1.32)+sin(t*.23)*.02,D.at[1]).addScaledVector(fw,d).addScaledVector(rt,(D.o||0)+sh+sin(t*.17)*.06);ct.set(D.at[0],nar?.22:D.ty||.97,D.at[1]).addScaledVector(rt,sh);cam.position.copy(cp);cam.lookAt(ct);const f=nar?50:31;if(abs(cam.fov-f)>.01){cam.fov=f;cam.updateProjectionMatrix()}return true}
/* key light from the left, coloured rim from behind; uses the torch and muzzle lights that every map already has */
export function lobbyLight(){const st=Gm.st,D=st.S.lobby;if(!D)return;const T=st.torch;T.color.set(0xffe6c8);T.intensity=(D.key||22)*(crew()[0].skin==='zero'?.85:1);T.position.set(D.at[0],3.1,D.at[1]).addScaledVector(fw,3.4).addScaledVector(rt,-2.6);if(D.lowy)T.position.y=D.lowy;st.lampOn();st.tt.position.set(D.at[0],.95,D.at[1]).addScaledVector(rt,.3);st.R.F.torch.value.w=0;st.flash.color.set(D.rim||0xff7a3a);st.flash.position.set(D.at[0],2.1,D.at[1]).addScaledVector(fw,-2.3).addScaledVector(rt,1.5);st.flash.intensity=D.ri||26}
export function lobbyDark(){const st=Gm.st;st.torch.color.set(0xfff1d8);st.torch.intensity=0;st.flash.intensity=0}
/* screen positions of the plates */
export function plates(cb){const D=Gm.st?.S?.lobby;if(!D)return;const L=crew(),slots=D.slots?SI:SL,nar=innerWidth/innerHeight<1,sq=nar?.82:1,cam=Gm.cam;for(let i=0;i<4;i++){const m=L[i],[x,z]=slots[i];pv.set(D.at[0],m?1.90:1.08,D.at[1]).addScaledVector(rt,x*sq).addScaledVector(fw,-z);if(m?.skin==='zero')pv.y=1.86;if(m?.skin==='bolond')pv.y=2.08;if(m?.skin==='ronin')pv.y=2.27;if(m?.skin==='fox')pv.y=2.10;if(m?.skin==='cserkesz')pv.y=2.02;pv.project(cam);cb(i,m,(pv.x+1)/2*innerWidth,max(m?nar||innerWidth<=820?150:innerHeight<560?98:112:0,(1-pv.y)/2*innerHeight-(m&&i===3?nar?40:50:0)))}}
Object.assign(Gm.LB,{step:lobbyStep,cam:lobbyCam,light:lobbyLight,dark:lobbyDark,clear:clearLobby});
