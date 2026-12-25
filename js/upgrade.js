// Fejlesztés látványa: a fegyver mozgása a munkapadnál, megmutatás, szálló szikrák, villámív
import {THREE,V,PI,sin,cos,abs,min,max,sqrt,random,floor,rnd,clamp,lerp} from './core.js';
const O=[0,0,0,0,0,0];
/* idő (0..1): eltolás x y z, forgatás x y z */
export const UPG={T:3.5,vib:[.13,.30],hit:[.36,.45,.54],
 gun:[[0,...O],[.09,-.075,.085,.05,.10,.52,.06],[.30,-.075,.088,.05,.08,.56,.08],[.34,-.075,.080,.05,.12,.56,.10],[.56,-.075,.082,.05,.11,.55,.10],[.66,-.020,.095,.04,.10,-.42,-.38],[.76,-.012,.092,.04,.08,-.50,-.42],[.82,-.045,.070,.045,.16,.10,-.10],[.875,-.045,.066,.070,.20,.10,-.10],[.92,-.030,.050,.03,.08,.06,-.05],[1,...O]],
 lh:[[0,'l'],[.03,'l'],[.10,'l',-.16,-.40,.10],[.80,'l',-.16,-.40,.10],[.90,'l']],bolt:[[.83,0],[.87,1],[.885,1],[.90,0]],
 snd:[[.04,'hyd',.7],[.12,'tool',.55],[.355,'anvil',.8],[.445,'anvil',.9,1.08],[.535,'anvil',1,.94],[.60,'servo',.6],[.63,'ub',.9],[.835,'charge',.9],[.885,'charge2',1],[.90,'lvl',.8]]};
export const INSP={T:3.4,gun:[[0,...O],[.13,-.060,.070,.05,.10,.62,.12],[.36,-.062,.074,.05,.08,.76,.20],[.50,-.015,.078,.04,.14,-.46,-.42],[.76,-.008,.076,.04,.10,-.60,-.50],[.88,-.02,.03,.02,.04,-.05,-.08],[1,...O]],lh:[[0,'l'],[.03,'l'],[.15,'l',-.14,-.40,.10],[.80,'l',-.14,-.40,.10],[.92,'l'],[1,'l']]};
/* apró fényszemcsék a fegyver körül: szinttől függően lebegnek, lövéskor és kalapáláskor szikráznak */
const N=72;
export class Motes{constructor(root){const g=this.g=new THREE.BufferGeometry(),p=this.p=new Float32Array(N*3),c=this.c=new Float32Array(N*3),s=this.s=new Float32Array(N);g.setAttribute('position',new THREE.BufferAttribute(p,3).setUsage(35048));g.setAttribute('color',new THREE.BufferAttribute(c,3).setUsage(35048));g.setAttribute('sz',new THREE.BufferAttribute(s,1).setUsage(35048));
    this.m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{},vertexShader:'attribute vec3 color;attribute float sz;varying vec3 c;void main(){c=color;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*projectionMatrix[1][1]*420./max(.05,-q.z);gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);gl_FragColor=vec4(c*a*a,a*a);}'}));this.m.frustumCulled=false;this.d=Array.from({length:N},()=>({l:0}));this.i=0;this.root=root;this.t=0;this.col=new THREE.Color()}
  set(o,w,tier){if(!o)return;o.A.add(this.m);this.o=o;this.w=w;this.tier=tier;this.L=w.mz[2]}
  add(x,y,z,vx,vy,vz,l,s,col,g=0){const d=this.d[this.i=(this.i+1)%N];Object.assign(d,{x,y,z,vx,vy,vz,l,L:l,s,r:col.r,g:col.g,b:col.b,G:g})}
  burst(n,mz,c){this.col.set(c).multiplyScalar(5);for(let i=0;i<n;i++)this.add(mz[0],mz[1],mz[2],rnd(-.35,.35),rnd(-.2,.4),rnd(-1.4,-.2),rnd(.08,.22),rnd(.0008,.002),this.col,.8)}
  sparks(n,at){const c=this.col.setRGB(9,5,1.6);for(let i=0;i<n;i++)this.add(at[0]+rnd(-.01,.01),at[1],at[2]+rnd(-.02,.02),rnd(-.5,.5),rnd(.1,.8),rnd(-.4,.5),rnd(.15,.45),rnd(.0006,.0016),c,1.9)}
  step(dt,t){const T=this.tier;if(T>=2&&(this.t-=dt)<0){this.t=[9,9,.16,.09,.06,.04][T];this.col.set(COL[T]).multiplyScalar(2.6);const z=rnd(this.L*.85,.02);this.add(rnd(-.022,.022),rnd(0,.06),z,rnd(-.02,.02),rnd(.02,.08),T===4?rnd(.05,.2):rnd(-.05,.05),rnd(.5,1.1),rnd(.0006,.0015),this.col,T===3?-.12:0)}
    const p=this.p,c=this.c,s=this.s;for(let i=0;i<N;i++){const d=this.d[i];if(d.l>0){d.l-=dt;d.vy-=d.G*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;const k=min(1,d.l/d.L*2.2);p[i*3]=d.x;p[i*3+1]=d.y;p[i*3+2]=d.z;c[i*3]=d.r*k;c[i*3+1]=d.g*k;c[i*3+2]=d.b*k;s[i]=d.s*(.5+k*.5)}else s[i]=0}for(const k of['position','color','sz'])this.g.attributes[k].needsUpdate=true}}
const COL=[0,0x2a7cff,0x1fe0c0,0xff8a1e,0xa030ff,0xff2a3a];
/* villámív két pont között */
const bolts=[];let bmat;
export function arc(parent,a,b,c=0x9fc8ff){bmat=bmat||[new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(6),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:2,toneMapped:false,forceSinglePass:true})];const n=11,P=[],d=b.clone().sub(a),l=d.length()||1,u=V(-d.z,0,d.x).normalize(),w=V(0,1,0);for(let i=0;i<=n;i++){const t=i/n,k=sin(t*PI)*l*.09;P.push(a.clone().addScaledVector(d,t).addScaledVector(u,rnd(-k,k)).addScaledVector(w,rnd(-k,k)))}
  const v=[],I=[];P.forEach((p,i)=>{const r=.018*(1-abs(i/n-.5));v.push(p.x,p.y-r,p.z,p.x,p.y+r,p.z,p.x+u.x*r,p.y,p.z+u.z*r,p.x-u.x*r,p.y,p.z-u.z*r);if(i<n)for(const o of[0,2]){const q=i*4+o;I.push(q,q+1,q+4,q+4,q+1,q+5)}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(I);const m=new THREE.Mesh(g,bmat[0].clone());m.frustumCulled=false;parent.add(m);bolts.push({m,l:.16})}
export function stepArcs(dt){for(let i=bolts.length-1;i>=0;i--){const b=bolts[i];b.l-=dt;b.m.material.opacity=max(0,b.l/.16)*(random()<.3?.4:1);if(b.l<=0){b.m.removeFromParent();b.m.geometry.dispose();b.m.material.dispose();bolts.splice(i,1)}}}
