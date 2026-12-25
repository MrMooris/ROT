// Időjárás: minden pályán állítható, lágyan vált; a talaj nedves vagy havas lesz tőle
import {V,PI,sin,cos,min,max,abs,random,rnd,lerp,clamp,damp,srgb,skyU} from './core.js';
import {skinU,fxU} from './world.js';import {bolt} from './bolt.js';import * as snd from './audio.js';
/* dm, da: köd szorzó és alsó határ; hue, fb, fk: köd színe, fényessége, ereje; sun, hemi, env, sky: fények szorzói; tint: az ég színe */
const N0={rain:0,dm:1,da:0,hue:[1,1,1],fb:1,fk:0,sun:1,sc:[1,1,1],sk:0,hemi:1,env:1,sky:1,tint:[1,1,1],hk:0,wet:0,snow:0,wind:0,gale:0};
export const WX={
 clear:{n:'Clear sky',dm:.30,sun:1.35,hemi:1.08,env:1.1,sky:1.18},
 dry:{n:'No rain'},
 rain:{n:'Rain',rain:.5,dm:1.1,da:.018,hue:[.86,.96,1.08],fk:.55,sun:.5,hemi:.92,sky:.55,tint:[.80,.90,1.0],wet:.8,wind:.55},
 storm:{n:'Thunderstorm',rain:1,dm:1.2,da:.026,hue:[.82,.94,1.12],fb:.8,fk:.75,sun:.28,hemi:.78,env:.8,sky:.34,tint:[.72,.84,1.0],wet:1,wind:1.3,gale:.45,zap:1},
 snow:{n:'Snow',flk:{n:5200,s:.030,c:[.92,.95,1],S:[22,12,22],x:.5,y:-.95,z:.25},dm:1.1,da:.020,hue:[.94,.99,1.08],fb:1.25,fk:.6,sun:.7,sky:.8,snow:.85,wind:.4},
 blizzard:{n:'Blizzard',flk:{n:9000,s:.028,c:[.92,.95,1],S:[20,11,20],x:9,y:-2.5,z:3.4},dm:1.4,da:.075,hue:[.94,.99,1.08],fb:1.5,fk:.9,sun:.35,sky:.7,hk:.8,snow:1,wind:1.4,gale:1},
 fog:{n:'Thick fog',dm:2,da:.070,hue:[.94,1,1.05],fb:1.15,fk:.7,sun:.4,sky:.7,hk:.7,wet:.25,wind:.15},
 sand:{n:'Sandstorm',flk:{n:6500,s:.017,c:[.80,.56,.30],S:[20,10,20],x:10.5,y:-.35,z:2.8},dm:1.4,da:.060,hue:[1.35,.92,.48],fb:1.25,fk:.95,sun:.55,sc:[1,.70,.36],sk:.7,sky:.55,tint:[1.25,.82,.42],hk:.7,wind:1.4,gale:.8},
 ash:{n:'Falling ash',flk:{n:3000,s:.030,c:[.40,.36,.34],hot:.10,S:[24,12,24],x:.7,y:-.60,z:.3},dm:1.2,da:.022,hue:[1.25,.82,.66],fb:.9,fk:.8,sun:.55,sc:[1,.62,.40],sk:.6,sky:.55,tint:[1.15,.72,.52],wind:.35},
 blood:{n:'Blood moon',dm:1.1,da:.020,hue:[1.9,.34,.28],fb:1.0,fk:.9,sun:.95,sc:[1,.24,.16],sk:.85,hemi:.9,sky:.85,tint:[1.5,.34,.26],wind:.5}};
export const NAMES=Object.keys(WX).filter(k=>k!=='dry');
const E=JSON.parse(JSON.stringify(N0)),ho=V();let cur=null,zt=6,hold=0,flkOn=false,fl=0;
export const now=()=>cur;
const goal=st=>{const X=cur?{...N0,...WX[cur]}:{...N0};if(!cur)X.rain=st.cfg.rain?.47:0;return X};
/* a fények és a köd átírása; a Stage.setNight hívja a végén */
export function apply(st){const F=st.R.F,L=c=>c.r*.3+c.g*.55+c.b*.15;if(E.fk>.001){const b=L(F.fogC.value)*E.fb;for(const[u,k]of[[F.fogC,1],[F.fogS,1.35]]){const c=u.value;c.r=lerp(c.r,E.hue[0]*b*k,E.fk);c.g=lerp(c.g,E.hue[1]*b*k,E.fk);c.b=lerp(c.b,E.hue[2]*b*k,E.fk)}}
  F.den.value=max(F.den.value*E.dm,E.da);F.hgt.value=lerp(F.hgt.value,.022,E.hk);const s=st.sun;s.intensity=st.si0=st.si0*E.sun;s.color.r=lerp(s.color.r,E.sc[0],E.sk);s.color.g=lerp(s.color.g,E.sc[1],E.sk);s.color.b=lerp(s.color.b,E.sc[2],E.sk);const h=st.hemi;h.intensity*=E.hemi;const t=q=>lerp(1,E.tint[q],.35);h.color.r*=t(0);h.color.g*=t(1);h.color.b*=t(2);st.scene.environmentIntensity*=E.env;st.envI*=E.env;skyU.eA.value*=E.sky;skyU.eB.value*=E.sky;skyU.tA.value.setRGB(...E.tint);skyU.tB.value.setRGB(...E.tint)}
/* hangok */
export function sounds(st,on=true){if(!cur){snd.loop('gale',0);return}const X=WX[cur],c=st.cfg,r=X.rain||0;snd.loop('rain',on&&r?(c.indoor?.30:.42)+.45*r:0);snd.loop('wind',on?max(c.wind*.4,X.wind||0)*(c.indoor?.25:.5):0);if(on&&X.gale)snd.bank('terep');snd.loop('gale',on?(X.gale||0)*(c.indoor?.3:.8):0)}
export function set(st,name,quick){const was=cur;cur=name&&WX[name]?name:null;const w=st.world,f=cur?WX[cur].flk:null;if(w){if(f){st.setFlakes(f);flkOn=true}else if(cur||flkOn||was){st.setFlakes(cur?null:w.flakes);flkOn=false}}st.wxOn=!!cur;if(w)w.wxo=!!cur;zt=2.5;hold=0;if(quick){const X=goal(st);for(const k in N0)if(Array.isArray(N0[k]))E[k]=[...X[k]];else E[k]=X[k];st.setNight(st.night);rains(st);skinU.wet.value=E.wet;skinU.snow.value=st.cfg.indoor?0:E.snow}}
const rains=st=>{const k=E.rain;st.setRain(k>.004);if(st.rain){st.rain.geometry.instanceCount=Math.floor(3600*k);st.rain.material.uniforms.lit.value=fxU.lit.value}};
export function step(dt,st,cam,live,flash){const X=goal(st);let d=0;for(const k in N0){if(k==='wet'||k==='snow'){const T=k==='snow'&&st.cfg.indoor?0:X[k];E[k]+=clamp(T-E[k],-dt*.22,dt*.22);continue}if(Array.isArray(N0[k]))for(let i=0;i<3;i++){const o=E[k][i];E[k][i]=damp(o,X[k][i],1.5,dt);d=max(d,abs(o-E[k][i]))}else{const o=E[k];E[k]=damp(o,X[k],1.5,dt);d=max(d,abs(o-E[k]))}}
  if(d>.0004){st.setNight(st.night);rains(st)}skinU.wet.value=E.wet;skinU.snow.value=E.snow;
  /* a Kunyhó saját hóvihara igazodik a kért időhöz */if(cur&&st.world.storm&&(hold-=dt)<0){hold=4;st.world.storm(cur==='blizzard'?1:0)}
  if(cur&&WX[cur].zap&&live&&(zt-=dt)<0){zt=rnd(4.5,12);strike(st,cam,flash)}}
/* távoli villám: fény, ág, később a dörgés */
export function strike(st,cam,flash){const a=random()*6.28,r=rnd(38,105),x=cam.position.x+cos(a)*r,z=cam.position.z+sin(a)*r;if(!st.cfg.indoor)for(let i=0;i<2;i++)bolt(V(x+rnd(-16,16),78,z+rnd(-16,16)),V(x+i*rnd(-9,9),-1,z+i*rnd(-9,9)),{w:2.6-i,life:.42,lv:7,br:6-i*3,amp:.17,c:0x8fb0ff});flash?.(.5);ho.set(cam.position.x+cos(a)*24,6,cam.position.z+sin(a)*24);snd.play('thunder',{pos:ho.clone(),ref:16,far:120,g:clamp(1.6-r/90,.55,1.3),wet:.4,t:.15+r/170,bus:'amb'})}