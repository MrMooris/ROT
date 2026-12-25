// Kutyaválasztó előnézete és a lobbyban a játékos mellett ülő kutya
import {THREE,V,PI,sin,cos,max,min,clamp,damp,rnd,random} from './core.js';
import {Dog,loadDog} from './dog.js';import {breed,mine} from './kennel.js';import {play} from './audio.js';
let sc=null,cur=null,id='',t=0,bark=0;const cam=new THREE.PerspectiveCamera(24,1,.05,30);
export const mk=async i=>new Dog(await loadDog(i),breed(i).s,i==='shiba'||i==='husky');
/* hang és ugatás a kiválasztáskor */
export const voice=(i,growl)=>{play((growl?'r_':'w_')+i,{g:.9,wet:.1});if(!growl)bark=1};
export function dogPreview(dt,prev,env){if(!sc){sc=new THREE.Scene();const h=new THREE.HemisphereLight(0xc8d4e0,0x40352c,.62),k=new THREE.DirectionalLight(0xffe6c8,1.55),r=new THREE.DirectionalLight(0xff7a44,1.0),f=new THREE.DirectionalLight(0xa8c0ff,.4);k.position.set(-1.6,2.4,2.2);r.position.set(2,1.4,-2);f.position.set(2,.5,2);sc.add(h,k,r,f)}sc.environment=env;sc.environmentIntensity=.28;
  if(prev.dog!==id){const w=id=prev.dog;t=0;mk(w).then(d=>{if(id!==w)return;if(cur)sc.remove(cur.root);cur=d;d.k=w;for(const m of[d.d0,d.d1])m.castShadow=false;sc.add(d.root)})}
  t+=dt;if(!prev.drag)prev.yaw+=dt*.30;const S=breed(id).s,h=.62*S+.05,as=innerWidth/innerHeight,nar=as<1;cam.aspect=as;cam.updateProjectionMatrix();const d=(nar?6.4:3.95)*(S*.72+.28)/prev.zoom;cam.position.set(0,h*.62+.34*d*.42,d);cam.lookAt(0,h*(nar?.05:.50),0);
  /* áll, leül, lefekszik, aztán újra feláll */const c=t%22;if(cur){cur.root.rotation.y=prev.yaw;cur.lod(1);cur.pose(dt,{v:0,sit:c>7&&c<19,lie:c>12&&c<18.4,look:{y:sin(t*.6)*.4,p:sin(t*.37)*.1-.05},wag:1,bark:bark>0,hot:true});bark=0}return{scene:sc,cam}}
/* lobby */
let L=null;export function lobbyDog(dt,w,parent,x,z,yaw){const B=mine();if(!L||L.id!==B.id||L.w!==w){L?.d?.root.removeFromParent();const q=L={id:B.id,w,t:rnd(4),d:null};mk(B.id).then(d=>{if(L!==q)return;q.d=d;parent.add(d.root)})}const d=L.d;if(!d)return;if(d.root.parent!==parent)parent.add(d.root);L.t+=dt;const c=L.t%60;d.root.position.set(x,0,z);d.root.rotation.y=yaw;d.lod(2);d.pose(dt,{v:0,sit:c>2,lie:c>38,look:{y:sin(L.t*.31)*.5,p:sin(L.t*.23)*.1-.12},wag:c<38?1:.3,bark:!!L.bk,hot:c<38});L.bk=false}
export const ready=i=>cur&&id===i&&cur.k===i;
export const lobbyBark=()=>{if(L)L.bk=true};
export function freeLobbyDog(){L?.d?.root.removeFromParent();L=null}
