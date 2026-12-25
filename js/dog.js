// Kutya társ: modell, bunda, járás (lábanként fordított mozgatással) és viselkedés
import {THREE,V,PI,sin,cos,abs,min,max,sqrt,hypot,clamp,lerp,damp,smooth,rnd,random,glb,Q,depthOf,oneSkin} from './core.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
const at2=Math.atan2,FUR=new Map(),FITS=new Map(),FIT0={sr:0,sh:0,lr:0,lh:0,lf:0,lp:0,tip:null};
export function furMat(h,fz=1){const k=h+'_'+fz;if(FUR.has(k))return FUR.get(k);const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0});
  m.onBeforeCompile=s=>{s.uniforms.uH={value:h};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uH;attribute float furl;varying vec3 vR;varying float vL;').replace('#include <begin_vertex>',`#include <begin_vertex>
    vR=position;vL=furl*.05;transformed+=normal*vL*uH+vec3(0.,-.55,-.75)*vL*uH*uH;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    uniform float uH;varying vec3 vR;varying float vL;float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}`).replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 q=vR*vec3(${(430*fz).toFixed(1)},${(300*fz).toFixed(1)},${(300*fz).toFixed(1)});float n=h31(floor(q)),c=h31(floor(vR*70.)+7.);
    if(uH>0.){if(vL<.0015||n*.75+c*.3<uH*1.02)discard;}
    diffuseColor.rgb*=mix(.42,1.18,uH>0.?uH:step(vL,.002)*.75)*(.8+.4*n)*(.88+.24*c);}`)};
  m.customProgramCacheKey=()=>'fur'+fz;FUR.set(k,m);return m}
const eyeM=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.10,clearcoat:1,clearcoatRoughness:.03}),colM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.25,envMapIntensity:1.3}),toothM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35});
const X=(b,a)=>b.quaternion.setFromAxisAngle(_x,a),_x=V(1,0,0),_e=new THREE.Euler();
export const loadDog=(b='shepherd')=>glb('dog_'+b+'.glb');
export class Dog{
  constructor(src,scale=1,curl=false){this.S=scale;this.curl=curl;const o=this.o=clone(src.scene||src),b=this.b={};oneSkin(o);this.root=new THREE.Group();this.root.add(o);o.scale.setScalar(scale);const M=[];o.traverse(m=>{if(m.isBone||!m.isMesh)b[m.name]=m;if(m.isMesh)M.push(m)});this.near=[];
    for(const m of M){m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.customDepthMaterial=depthOf('s');if(m.name==='eyes'){m.material=eyeM;m.castShadow=false}else if(m.name==='teeth'){m.material=toothM;m.castShadow=false}else if(m.name==='collar')m.material=colM;else{m.material=furMat(0);const g=m.geometry,c=g.attributes.color;if(!g.attributes.furl){const n=c.count,a=new Float32Array(n),q=new Float32Array(n*3);for(let i=0;i<n;i++){a[i]=c.getW(i);q[i*3]=c.getX(i);q[i*3+1]=c.getY(i);q[i*3+2]=c.getZ(i)}g.setAttribute('color',new THREE.BufferAttribute(q,3));g.setAttribute('furl',new THREE.BufferAttribute(a,1))}}
      if(m.name==='dog0'){this.d0=m;const n=[4,7,11][Q.level];for(let i=1;i<=n;i++){const s=new THREE.SkinnedMesh(m.geometry,furMat(i/n));s.bind(m.skeleton,m.bindMatrix);s.frustumCulled=false;s.receiveShadow=true;m.parent.add(s);this.near.push(s)}}if(m.name==='dog1')this.d1=m}
    this.d1.visible=false;this.p={};for(const k in b)if(b[k].position)this.p[k]=b[k].position.clone();
    const P=this.p,vec=k=>({y:P[k].y,z:P[k].z,l:hypot(P[k].y,P[k].z),a:at2(P[k].z,P[k].y)}),abs_=k=>{let y=0,z=0,x=0,n=b[k];while(n&&P[n.name]&&n!==o){x+=P[n.name].x;y+=P[n.name].y;z+=P[n.name].z;n=n.parent}return{x,y,z}};
    this.leg={};for(const s of['L','R']){const f=abs_('fp'+s),h=abs_('hm'+s);this.leg['f'+s]={u:vec('fl'+s),l:vec('fp'+s),at:f,gz:f.z+.02,dy:f.y,dz:-.02};this.leg['h'+s]={u:vec('hl'+s),l:vec('hm'+s),at:h,gz:h.z+.055,dy:h.y,dz:-.055}}this.K=clamp((P.root.y-.085)/.5,.3,1.1)
    this.f=0;this.t=rnd(9);this.sp=0;this.sit=0;this.lie=0;this.slp=0;this.bk=0;this.bite=0;this.dn=0;this.ly=0;this.lp=0;this.C={...FIT0};this.C=this.fit(src.scene||src)}
  /* talajra illesztés: ülve és fekve megméri a saját testén, mi lóg a föld fölé vagy alá, és ennyivel igazít. Fajtánként egyszer fut le */
  fit(key){if(FITS.has(key))return FITS.get(key);const m=this.d1||this.d0,C=this.C,A=m.geometry.attributes,B=m.skeleton.bones,G={hind:/^(hp|hm)/,rump:/^(hu|hl|root)/,front:/^fp/,trunk:/^(chest|fu|fl)/},L=[],v=V(),t3=B.findIndex(b=>b.name==='tail3');let tip=0;
    for(let i=0;i<A.position.count;i++){let b=0;for(let k=1;k<4;k++)if(A.skinWeight.getComponent(i,k)>A.skinWeight.getComponent(i,b))b=k;const j=A.skinIndex.getComponent(i,b),n=B[j].name;for(const g in G)if(G[g].test(n))L.push([i,g]);if(j===t3){v.fromBufferAttribute(A.position,i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[j]);const l=hypot(v.y,v.z);if(l>tip){tip=l;C.tip={y:v.y,z:v.z}}}}
    const low=()=>{this.root.updateMatrixWorld(true);const o={hind:9,rump:9,front:9,trunk:9};for(const[i,g]of L){m.getVertexPosition(i,v);const y=v.applyMatrix4(m.matrixWorld).y/this.S;if(y<o[g])o[g]=y}return o},e=.003;
    this.sit=1;for(let k=0;k<5;k++){this.pose(0,{v:0,sit:true});const q=low();C.sr-=q.rump-e;C.sh-=q.hind-e}
    this.lie=1;for(let k=0;k<6;k++){this.pose(0,{v:0,sit:true,lie:true});const q=low();C.lr-=q.rump-e;C.lh-=q.hind-e;C.lf-=q.front-e;C.lp=clamp(C.lp+(q.trunk-e)/.5,-.6,.2)}
    this.sit=this.lie=0;FITS.set(key,C);return C}
  /* st: {v, sit, bite 0..1, down, look:{y,p}, turn} */
  pose(dt,st){const b=this.b,P=this.p,T=this.t+=dt,K=this.K;this.sp=damp(this.sp,(st.v||0)/this.S*.92,9,dt);const v=this.sp;this.sit=damp(this.sit,(st.sit||st.lie)&&v<.35?1:0,st.sit||st.lie?3.2:6,dt);this.lie=damp(this.lie,st.lie&&this.sit>.6?1:0,st.lie?2.2:5,dt);this.slp=damp(this.slp,st.sleep&&this.lie>.8?1:0,1.2,dt);if(st.bark)this.bk=1;this.bk=max(0,this.bk-dt*3.6);const Lz=smooth(this.lie)*(1-this.dn),wf=this.bk>0?sin(this.bk*PI):0;this.dn=damp(this.dn,st.down?1:0,5,dt);const S0=smooth(this.sit)*(1-this.dn),S=S0*(1-Lz),mv=clamp(v/.5,0,1),g=smooth((v-3.4)/1.6),w=1-smooth((v-1)/.8),fr=lerp(lerp(1.15+v*.5,1.5+v*.25,1-w),1.9+v*.13,g);this.f=(this.f+dt*fr*mv)%1;
    const f=this.f*2*PI,duty=lerp(lerp(.5,.64,w),.34,g),str=min(.62,v*duty/fr)*mv,bt=st.bite||0,bk=bt>0?sin(min(1,bt)*PI):0;
    const C=this.C,cp=.10*S+g*mv*-.20*sin(f+1.5)+bk*.1;let pit=-.78*S*(.35+.65*K)+Lz*C.lp-.42*bk-wf*.05*(1-S0)+g*mv*sin(f+.6)*.13+(1-g)*mv*.012*sin(2*f);const bob=(g*sin(f+2.2)*.045+(1-g)*sin(2*f)*.012)*mv;
    const ry=P.root.y+bob-S*(P.root.y-.135-.115*K)-Lz*(P.root.y-.150)+bk*.10-this.dn*.40*K-.012*mv+sin(T*2)*.0022+S*C.sr+Lz*C.lr,rz=P.root.z+S*.10*K+Lz*.05+bk*.16;
    /* ülve a törzs csak annyira emelkedik, hogy az első mancsok a földön maradjanak */
    if(S>.01&&!bk&&this.dn<.01){const q=this.leg.fL,J=P.fuL,m=(q.u.l+q.l.l)*.985;for(let i=0;i<6;i++){const c=cos(pit),s=sin(pit),cc=cos(pit+cp),ss=sin(pit+cp),h=ry+P.chest.y*c-P.chest.z*s+J.y*cc-J.z*ss,z=rz+P.chest.y*s+P.chest.z*c+J.y*ss+J.z*cc,w=(1-S*.8)*(q.gz-S*.05+q.dz-z),e=h-q.dy-sqrt(max(0,m*m-w*w));if(e<1e-4)break;pit+=e/max(.15,z-rz)}}
    b.root.position.set(0,ry,rz);b.root.quaternion.setFromEuler(_e.set(pit,0,this.dn*1.35+(1-g)*mv*.03*sin(f)));
    X(b.chest,cp);const c1=cos(pit),s1=sin(pit),cy=ry+P.chest.y*c1-P.chest.z*s1,cz=rz+P.chest.y*s1+P.chest.z*c1,pc=pit+cp;this.dn>.5&&0;
    const OFF={hL:lerp(lerp(0,0,w),0,g),hR:lerp(.5,.12,g),fL:lerp(lerp(.5,.25,w),.5,g),fR:lerp(lerp(0,.75,w),.62,g)};
    for(const n of['fL','fR','hL','hR']){const L=this.leg[n],s=n[1],F=n[0]==='f',A=F?'fu':'hu',k=(this.f+OFF[n])%1;let gz=L.gz,gy=0,pw=0;if(k<duty)gz+=str*(.5-k/duty);else{const u=(k-duty)/(1-duty);gz+=str*(-.5+smooth(u));gy=sin(u*PI)*lerp(.055,.13,g)*mv*(F?1:.85);pw=(F?1.25:.75)*sin(u*PI)*mv*(1-u*.6)}
      if(!F){gz+=S*.27*K+Lz*.26*K;pw-=S*1.05+Lz*1.18;gy+=S*C.sh+Lz*C.lh}else{gz+=-S*.05+Lz*(.13+.15*K);pw-=Lz*1.12;gy+=Lz*C.lf;/* ülve a mancs a váll alá kerül */const J=P['fu'+s];gz+=(cz+J.y*sin(pc)+J.z*cos(pc)-L.dz-gz)*S*.8}if(bk){if(F){gy+=bk*.30;gz+=bk*.22;pw+=bk*.5}else{gz-=bk*.05;gy+=bk*.05}}if(this.dn>.01){const d=this.dn;gy=lerp(gy,.12,d);gz+=d*(F?.12:-.1)}
      const co=cos(pw),si=sin(pw),ty=gy+L.dy*co-L.dz*si,tz=gz+L.dy*si+L.dz*co,by=F?cy:ry,bz=F?cz:rz,a=F?pc:pit,J=P[A+s],c=cos(a),q=sin(a),hy=by+J.y*c-J.z*q,hz=bz+J.y*q+J.z*c,wy=ty-hy,wz=tz-hz,y=wy*c+wz*q,z=-wy*q+wz*c;let d=hypot(y,z);const U=L.u.l,W=L.l.l;d=clamp(d,abs(U-W)+.01,(U+W)*.998);const at=at2(z,y),be=Math.acos(clamp((U*U+d*d-W*W)/(2*U*d),-1,1)),ua=F?at+be:at-be,ey=U*cos(ua),ez=U*sin(ua),la=at2(d*sin(at)-ez,d*cos(at)-ey);
      const wr=q=>q>PI?q-2*PI:q<-PI?q+2*PI:q,ru=wr(ua-L.u.a),rl=wr(la-L.l.a)-ru;X(b[(F?'fu':'hu')+s],ru);X(b[(F?'fl':'hl')+s],rl);X(b[(F?'fp':'hm')+s],pw-ru-rl-a);if(!F)X(b['hp'+s],-pw*(1-.0)+S*0)}
    const lk=st.look||{y:0,p:0};this.ly=damp(this.ly,clamp(lk.y,-1.1,1.1),7,dt);this.lp=damp(this.lp,clamp(lk.p,-.5,.7),7,dt);const pant=(1-bk)*(1-this.slp)*(.5+.5*sin(T*17))*.10*(v>2||S0>.5||st.hot?1:.25),br=sin(T*2.1)*.012;
    b.neck.quaternion.setFromEuler(_e.set(-pc*.55+S*.25+g*mv*.28+br-bk*.25+this.lp*.4*(1-this.slp)+this.slp*.92-wf*.16,this.ly*.45,0,'YXZ'));b.head.quaternion.setFromEuler(_e.set(-pc*.40-g*mv*.16+this.lp*.6*(1-this.slp)+bk*.1+pant*.15-this.slp*.55-wf*.22,this.ly*.55,(bt>.45&&bt<1?sin(T*42)*.22:sin(T*.5)*.05)*(1-this.dn),'YXZ'));X(b.jaw,.02*(1-this.slp)+pant+wf*.46+(bt>0&&bt<.5?smooth(bt/.3)*.62:0));
    const cu=this.curl?.28:1,wag=(st.wag??.5)*(1-this.slp)*sin(T*9)*.5*(this.curl?.7:1)+sin(f)*.12*mv;let a1=(lerp(-.15,-.75,max(g*mv,mv*.4))+S*.5+Lz*.55+(st.wag?-.35:0))*cu,a2=-.2*mv*cu,a3=-.25*cu;
    /* a farok ízenként ráfekszik a talajra, nem lóg alá */
    {let y=ry+P.tail1.y*cos(pit)-P.tail1.z*sin(pit);const lay=(o,t)=>{const l=hypot(o.y,o.z)||1,h=at2(o.z,o.y),m=Math.acos(clamp((.045-y)/l,-1,1));let a=h+t;a=at2(sin(a),cos(a));if(abs(a)>m)a=a<0?-m:m;y+=l*cos(a);return a-h},t1=lay(P.tail2,pit+a1),t2=lay(P.tail3,t1+a2),t3=lay(C.tip||P.tail3,t2+a3);a1=t1-pit;a2=t2-t1;a3=t3-t2}
    b.tail1.quaternion.setFromEuler(_e.set(a1,wag*.6,0,'YXZ'));b.tail2.quaternion.setFromEuler(_e.set(a2,wag*.7*cu,0));b.tail3.quaternion.setFromEuler(_e.set(a3,wag*.6*cu,0));
    const er=st.angry?1:g*mv*.6;for(const s of['L','R'])b['ear'+s].quaternion.setFromEuler(_e.set(-er*.7+(sin(T*3.1+(s==='L'?0:2))>.985?.25:0),0,(s==='L'?-1:1)*er*.12))}
  lod(d){d/=this.S**.5;const n=d<11;this.d0.visible=n||d<16;this.d1.visible=!this.d0.visible;for(const s of this.near)s.visible=n}}
