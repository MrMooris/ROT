// Simogatás: a játékos leguggol a társához, és a bal keze a fejétől a nyaka felé simít
import {THREE,V,PI,sin,cos,abs,min,max,hypot,clamp,lerp,damp,smooth} from './core.js';
import * as Gm from './game.js';import {Hand} from './reload.js';import {dress} from './chars.js';import {SAVE} from './weapons.js';import {play} from './audio.js';import {pet,trade} from './perks.js';
const wrap=a=>{a%=2*PI;return a>PI?a-2*PI:a<-PI?a+2*PI:a},v=V(),TOPS=new Map();
/* a hátvonal pontjai a modellen: homlok, fejtető, tarkó, nyak, mar. Fajtánként egyszer keresi meg */
function topline(d){const g=d.d0.geometry;if(TOPS.has(g))return TOPS.get(g);const P=g.attributes.position,I=g.attributes.skinIndex,W=g.attributes.skinWeight,B=d.d0.skeleton.bones,bone=i=>{let b=0;for(let k=1;k<4;k++)if(W.getComponent(i,k)>W.getComponent(i,b))b=k;return B[I.getComponent(i,b)].name},iv=d.d0.skeleton.boneInverses,H=B.findIndex(b=>b.name==='head'),C=B.findIndex(b=>b.name==='chest'),hz=v.setFromMatrixPosition(iv[H].clone().invert()).z,cz=v.setFromMatrixPosition(iv[C].clone().invert()).z,N=7,best=Array(N).fill(-1);
  const z0=hz+.035,z1=lerp(hz,cz,.75);for(let i=0;i<P.count;i++){if(abs(P.getX(i))>.016)continue;const n=bone(i);if(!/^(head|neck|chest)$/.test(n))continue;const u=(P.getZ(i)-z0)/(z1-z0)*(N-1),k=Math.round(u);if(k<0||k>=N||abs(u-k)>.35)continue;if(best[k]<0||P.getY(i)>P.getY(best[k]))best[k]=i}const L=best.filter(i=>i>=0);TOPS.set(g,L);return L}
/* a pontok helye a világban, az éppen látott testtartásban */
function line(d){d.root.updateMatrixWorld(true);d.d0.skeleton.update();return topline(d).map(i=>{const p=V();d.d0.getVertexPosition(i,p);return p.applyMatrix4(d.d0.matrixWorld)})}
const at=(L,t)=>{const k=clamp(t,0,1)*(L.length-1),i=min(L.length-2,Math.floor(k));return v.lerpVectors(L[i],L[i+1],k-i).clone()};
export const patK=()=>Gm.P.pat?smooth(Gm.P.pat.k):0;
export function patStart(){const{P,wp,S}=Gm;if(P.pat||P.state||wp.rel||S.upg||P.y-Gm.lift()>.6||!pet.b?.d)return false;P.pat={t:0,k:0,end:0,p0:P.pitch,st:0,s:0,lift:1};wp.adsOn=false;wp.fire=false;wp.press=0;wp.act=null;play('cloth',{g:.45,wet:0});return true}
/* mozgás, lövés, sérülés vagy közeli ellenfél félbeszakítja */
export function patTick(dt){const{P,S,wp}=Gm,p=P.pat;if(!p)return;const d=pet.b?.d,h=Gm.held('use')||Gm.inp.use,[x,z]=Gm.moveIn();p.t+=dt;if(!d||!pet.on||P.state||S.mode!=='play'||wp.fire||wp.press>0||wp.adsOn||hypot(x,z)>.1||S.time-P.lastHurt<.4&&p.t>.1||S.upg||trade.on||pet.tg||S.chat||wp.rel||wp.act||wp.melee>0||wp.sw>0||P.dash>0)p.end=1;else if(!h&&p.t>1.7&&p.s<.08)p.end=1;p.k=clamp(p.k+dt*(p.end?-3.4:2.3),0,1);if(p.k<=0&&p.end||!d){P.pat=null;P.pitch=p.p0??P.pitch;return}
  const L=line(d),c=at(L,.18),K=smooth(p.k);p.y=damp(p.y??c.y,c.y,10,dt);const dx=P.pos.x-c.x,dz=P.pos.z-c.z,l=hypot(dx,dz)||1,R=pet.B.cat?.48:.60;if(!p.end){P.pos.x+=(c.x+dx/l*R-P.pos.x)*min(1,dt*5.5);P.pos.z+=(c.z+dz/l*R-P.pos.z)*min(1,dt*5.5);P.yaw+=wrap(Math.atan2(dx,dz)-P.yaw)*min(1,dt*7);P.pitch+=(Math.atan2(-.46,max(.35,hypot(P.pos.x-c.x,P.pos.z-c.z)))-P.pitch)*min(1,dt*6)}else P.pitch+=(p.p0-P.pitch)*min(1,dt*7);
  /* a simítás üteme: lassan hátra, felemelve vissza */
  const T=1.35,u=(p.t%T)/T,o=p.u||0;p.u=u;if(u<.64){p.s=smooth(u/.64);p.lift=0}else{const q=(u-.64)/.36;p.s=1-smooth(q);p.lift=sin(q*PI)}if(u<o||p.st===0){p.st++;if(p.k>.4)play('cloth',{g:.20,r:.72,wet:0});if(p.st===2)pet.happy()}}
/* szemmagasság simogatás közben */
export const patEye=y=>{const p=Gm.P.pat;return p&&p.y!=null?lerp(y,p.y+(pet.B?.cat?.40:.50),smooth(p.k)):y};
/* ── A kéz ── */
let H=null,G=null;const m4=new THREE.Matrix4(),X=V(),Y=V(),Z=V(),q=new THREE.Quaternion(),f=V(),u_=V(),n=V(),e1=V();
export function patDraw(cam){const vw=Gm.vw,p=Gm.P.pat,d=pet.b?.d;if(!p||!d||!vw.R){if(G)G.visible=false;return}if(!H){G=new THREE.Group();vw.scene.add(G);H=new Hand('L',vw.hm,vw.R.sl.geometry,vw.sm);G.add(H.g);vw.hs=[...(vw.hs||[vw.L,vw.R]),H];dress(vw,vw.skin||SAVE.skin)}
  G.visible=p.k>.02;H.pose('flatL','openL',.35);const L=line(d),t=.10+.80*p.s,a=at(L,max(0,t-.08)),b=at(L,min(1,t+.08)),c=at(L,t);
  /* a világból a kéz képterébe: más a látószög, ezért oldalirányban arányosítani kell */
  const s=Math.tan(vw.cam.fov*PI/360)/Math.tan(cam.fov*PI/360),toV=w=>{w.applyMatrix4(cam.matrixWorldInverse);w.x*=s;w.y*=s;return w};toV(a);toV(b);toV(c);
  /* a felszín iránya: a hátvonalra merőleges, kissé a néző felé és balra */
  Z.subVectors(a,b);if(Z.z<0)Z.negate();Z.normalize();n.set(0,1,0).transformDirection(cam.matrixWorldInverse);n.x-=.14;n.addScaledVector(Z,-.75*n.dot(Z)).normalize();
  /* az ujjak a simítás irányába, enyhén jobbra */f.set(.34,.10,-1).normalize();f.addScaledVector(n,-f.dot(n)).normalize();X.copy(n).negate();Z.copy(f).negate();Y.crossVectors(Z,X);m4.makeBasis(X,Y,Z);q.setFromRotationMatrix(m4);
  const K=smooth(p.k);c.addScaledVector(n,.020+.050*p.lift);c.addScaledVector(X,-.012).addScaledVector(Z,.085);c.lerp(e1.set(-.30,-.62,-.18),1-K);H.g.position.copy(c);H.g.quaternion.copy(q);
  /* könyök balra lent, váll fölötte: az alkar a kézfej egyenesét folytatja */
  const iq=q.clone().invert();f.set(-.24,-.46,-.20).sub(c).normalize();u_.set(-.10,-.16,.5).normalize();H.limb(f.applyQuaternion(iq),u_.applyQuaternion(iq),.55)}