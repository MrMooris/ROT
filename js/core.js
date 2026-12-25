// Megjelenítő: HDR kép, környezeti takarás, térbeli köd, fényragyogás, filmes színezés
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export {THREE};
/* a túl messzi vagy kikapcsolt lámpa ne számoljon fényt a képpontokon */
{const C=THREE.ShaderChunk,k='RE_Direct( directLight,';C.lights_fragment_begin=C.lights_fragment_begin.split(k).join('if ( directLight.visible ) '+k)}
export const {PI,sin,cos,abs,min,max,sqrt,random,floor,hypot}=Math;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b===undefined?random()*a:a+random()*(b-a),pick=a=>a[floor(random()*a.length)],damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)),smooth=t=>(t=clamp(t,0,1))*t*(3-2*t);
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const srgb=h=>new THREE.Color(h);
/* ── Betöltés ── */
export const UI='a/ui/',A={base:'a/',cache:new Map(),done:0,total:0,onprog:()=>{}};
const gl_=new GLTFLoader();gl_.register(p=>{p.textureLoader=new THREE.TextureLoader(p.options.manager);return{name:'IMGTAG'}});
const track=p=>{A.total++;A.onprog();return p.then(r=>{A.done++;A.onprog();return r})};
const once=(k,f)=>{if(!A.cache.has(k))A.cache.set(k,track(f()));return A.cache.get(k)};
export const bin=n=>fetch(A.base+n).then(r=>{if(!r.ok)throw Error('Could not load: '+n);return r.arrayBuffer()});
export const json=n=>once(n,()=>fetch(A.base+n).then(r=>r.json()));
// A modellek base64-es JSON-ban utaznak, hogy minden látogatóhoz eljussanak
const b64=s=>{if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s).buffer;const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer};
export const glb=n=>once(n,()=>fetch(A.base+n.replace('.glb','.json')).then(r=>{if(!r.ok)throw Error('Could not load: '+n);return r.json()}).then(j=>gl_.parseAsync(b64(j.glb),'')));
export const img=n=>once('img:'+n,()=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('Image: '+n));i.src=A.base+n}));
let gpu;export const aniso=()=>gpu?Math.min(8,gpu.capabilities.getMaxAnisotropy()):4;
export function tex(n,{s=0,flip=true,rep=true}={}){const k='t:'+n+flip;if(A.cache.has(k))return A.cache.get(k);const t=new THREE.Texture();t.flipY=flip;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;if(s)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso();t.ready=img(n).then(i=>{if(Q.level===0&&i.width>=1024&&!/sky|decal|grass|shrub/.test(n)){const c=document.createElement('canvas');c.width=i.width>>1;c.height=i.height>>1;c.getContext('2d').drawImage(i,0,0,c.width,c.height);i=c}t.image=i;t.needsUpdate=true;return t});A.cache.set(k,t);return t}
/* Árnyékhoz közös mélységi anyag fajtánként (csontvázas, sokszorozott): ha mindent ugyanaz szolgálna ki, tárgyanként programot kellene váltani */
const DM={};export const depthOf=k=>DM[k]=DM[k]||new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
/* egy test minden darabja ugyanazt a csontvázat használja, így csak egyszer kell kiszámolni és átadni */
const same=(a,b)=>a.bones.length===b.bones.length&&a.bones.every((q,i)=>q===b.bones[i])&&(a.boneInverses===b.boneInverses||a.boneInverses.every((m,i)=>m.elements.every((v,k)=>abs(v-b.boneInverses[i].elements[k])<1e-6)));
export function oneSkin(o){const L=[];o.traverse(m=>{if(!m.isSkinnedMesh)return;const k=L.find(s=>same(s,m.skeleton));if(k){if(k!==m.skeleton){m.skeleton.dispose();m.skeleton=k}}else L.push(m.skeleton)})}
/* ── Beállítás ── */
export const Q={level:2,scale:1,ao:true,msaa:4,shadow:2048,spotShadow:true,grass:1};
export function setQuality(l){Q.level=l=Math.min(2,l);Q.ao=l>0;Q.msaa=l>0?4:2;Q.shadow=l>1?2048:1024;Q.spotShadow=l>1;Q.grass=[.35,.7,1][l];Q.dpr=[1.35,1.35,1.6][l];Q.scale=1}
/* ── Megjelenítő ── */
const quad=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),null);quad.frustumCulled=false;const qs=new THREE.Scene();qs.add(quad);const qc=new THREE.Camera();
/* us: a képpufferek kitöltött része (változó felbontás). uv_ a pufferben, scr_ a képernyőn mért hely */
const US={value:new THREE.Vector2(1,1)},VS='uniform vec2 us;varying vec2 uv_,scr_;void main(){scr_=position.xy*.5+.5;uv_=scr_*us;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(f,u,o={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'precision highp float;varying vec2 uv_,scr_;uniform vec2 us;\n'+f,uniforms:{...u,us:US},depthTest:false,depthWrite:false,toneMapped:false,...o});
export const skyU={A:{value:null},B:{value:null},mix:{value:0},eA:{value:1},eB:{value:1},rA:{value:0},rB:{value:0},tA:{value:new THREE.Color(1,1,1)},tB:{value:new THREE.Color(1,1,1)}};
export const SKYFN=`uniform sampler2D skA,skB;uniform float skM,eA,eB,rA,rB;uniform vec3 tA,tB;
vec3 sk1(sampler2D t,vec3 d,float r){float u=atan(d.z,d.x)*.15915494+.5+r,v=acos(clamp(d.y,-1.,1.))*.31830989*1024./700.;vec4 c=textureLod(t,vec2(u,1.-min(v,.76)),0.);return c.rgb*c.rgb*8.;}
vec3 skyAt(vec3 d){d.y=max(d.y,.003);vec3 a=sk1(skA,d,rA)*eA*tA;return skM>.001?mix(a,sk1(skB,d,rB)*eB*tB,skM):a;}`;
const skyUni=()=>({skA:skyU.A,skB:skyU.B,skM:skyU.mix,eA:skyU.eA,eB:skyU.eB,rA:skyU.rA,rB:skyU.rB,tA:skyU.tA,tB:skyU.tB});
export function skyMesh(){const m=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,toneMapped:false,uniforms:skyUni(),vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:'varying vec3 d;'+SKYFN+'void main(){gl_FragColor=vec4(skyAt(normalize(d)),1.);}'}));m.frustumCulled=false;m.renderOrder=-10;return m}
export class Renderer{
  constructor(canvas){
    const r=this.r=gpu=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false,depth:false});r.autoClear=false;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.toneMapping=THREE.NoToneMapping;r.info.autoReset=false;
    this.F={fogC:{value:new THREE.Color()},fogS:{value:new THREE.Color()},den:{value:.01},hgt:{value:.1},sun:{value:V(0,1,0)},inv:{value:new THREE.Matrix4()},cam:{value:V()},time:{value:0},sky:{value:1},torch:{value:new THREE.Vector4()},tdir:{value:V()},noise:{value:.5}};
    this.aoM=pass(`uniform sampler2D dT;uniform mat4 inv,proj;uniform vec2 px;uniform float rad;
vec3 P(vec2 u){u=min(u,us-px*.5);vec4 q=inv*vec4(vec3(u/us,texture2D(dT,u).x)*2.-1.,1.);return q.xyz/q.w;}
float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){float d=texture2D(dT,uv_).x;if(d>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=P(uv_);vec3 r=P(uv_+vec2(px.x,0.))-p,l=p-P(uv_-vec2(px.x,0.)),t=P(uv_+vec2(0.,px.y))-p,b=p-P(uv_-vec2(0.,px.y));vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(t.z)<abs(b.z)?t:b;vec3 n=normalize(cross(dx,dy));
float a=h(gl_FragCoord.xy)*6.2832,o=0.,R=rad*proj[1][1]*.5/-p.z*us.y;R=clamp(R,px.y*4.,.16*us.y);
for(int i=0;i<10;i++){float f=(float(i)+.6)/10.;a+=2.39996;vec2 u=uv_+vec2(cos(a)*px.x/px.y,sin(a))*R*f;vec3 v=P(u)-p;float q=dot(v,v);o+=max(dot(v,n)-.025-.004*-p.z,0.)/(q+.02)*smoothstep(rad*rad*4.,0.,q);}
gl_FragColor=vec4(clamp(1.-o*.17*rad*2.2,0.,1.),0.,0.,1.);}`,{dT:{value:null},inv:{value:new THREE.Matrix4()},proj:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},rad:{value:.55}});
    this.blurM=pass(`uniform sampler2D t,dT;uniform vec2 d;uniform float zn,zf;float L(vec2 u){float z=texture2D(dT,u).x;return zn*zf/(zf-z*(zf-zn));}
void main(){float c=L(uv_),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=min(uv_+d*float(i),us-1e-3);float k=exp(-abs(L(u)-c)*4./(1.+c*.12))*(1.-abs(float(i))*.18);s+=texture2D(t,u).x*k;w+=k;}gl_FragColor=vec4(s/w,0.,0.,1.);}`,{t:{value:null},dT:{value:null},d:{value:new THREE.Vector2()},zn:{value:.08},zf:{value:320}});
    this.compM=pass(`uniform sampler2D c,ao,dT;uniform mat4 inv;uniform vec3 fogC,fogS,sun,cam,tdir;uniform vec4 torch;uniform float den,hgt,time,sky,useAO,noise;${SKYFN}
float hs(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.7)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec4 c4=texture2D(c,uv_);vec3 col=c4.rgb;float d=texture2D(dT,uv_).x;vec4 q=inv*vec4(vec3(scr_,d)*2.-1.,1.);vec3 w=q.xyz/q.w,v=w-cam;float L=length(v);v/=L;bool sk=d>=.99999;if(sk)L=260.;else if(useAO>.5){float a=mix(1.,texture2D(ao,uv_).x,clamp(c4.a,0.,1.));col*=mix(vec3(a),vec3(1.),min(L/60.,1.)*.6);}
float ry=abs(v.y)<1e-3?1e-3:v.y,f=den*exp(-hgt*max(cam.y,0.))*(1.-exp(-hgt*ry*L))/(hgt*ry);
if(noise>0.){float s=0.;for(int i=1;i<=4;i++){vec3 p=cam+v*min(L,40.)*float(i)*.22;s+=ns(p*vec3(.16,.3,.16)+vec3(time*.12,0.,time*.07));}f*=mix(1.,s*.5,noise);}
f=1.-exp(-max(f,0.));float g=pow(max(dot(v,sun),0.),6.);vec3 fc=mix(fogC,fogS,g);if(sk&&sky>.5)f*=smoothstep(.42,-.02,v.y);
col=mix(col,fc,clamp(f,0.,1.));if(torch.w>0.){float ca=dot(v,tdir),k=smoothstep(.88,1.,ca)*(1.-exp(-min(L,14.)*(.012+den*.9)));col+=torch.rgb*k*torch.w*.03;}
if(any(isnan(col))||any(isinf(col)))col=fc*.5;gl_FragColor=vec4(min(col,vec3(400.)),1.);}`,{c:{value:null},ao:{value:null},dT:{value:null},useAO:{value:1},...this.F,...skyUni()});
    this.downM=pass(`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 s=texture2D(t,uv_).rgb*.25;vec2 mx=us-px*.5;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.);s+=texture2D(t,min(uv_+o*px,mx)).rgb*.125+texture2D(t,min(uv_+o*px*2.,mx)).rgb*.0625;}if(th>0.){float b=max(s.r,max(s.g,s.b));s*=max(b-th,0.)/max(b,1e-4);s=min(s,vec3(24.));}if(any(isnan(s))||any(isinf(s)))s=vec3(0.);gl_FragColor=vec4(s,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},th:{value:0}});
    this.upM=pass(`uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 s=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture2D(t,min(uv_+vec2(x,y)*px,us-px*.5)).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(s/16.*k,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},k:{value:1}},{blending:THREE.AdditiveBlending,transparent:true});
    this.G={exp:{value:1},sat:{value:1.02},con:{value:1.1},sh:{value:new THREE.Color(1,1,1)},hi:{value:new THREE.Color(1,1,1)},vig:{value:.42},hurt:{value:0},scope:{value:0},bloom:{value:.055},fade:{value:0},flash:{value:0},bright:{value:1},sharp:{value:.45},grain:{value:1},ca:{value:1}};
    this.finM=pass(`uniform sampler2D t,bl;uniform vec2 px;uniform float exp_,sat,con,vig,time,hurt,scope,bloom,fade,flash,bright,sharp,grain,ca;uniform vec3 sh,hi;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 tx(vec2 u){return texture2D(t,min(u,us-px*.5));}
void main(){vec2 k=scr_-.5;float r=dot(k,k);vec2 cs=k*r*.0045*(ca+hurt*2.)*us;vec3 c;c.r=tx(uv_-cs).r;c.g=tx(uv_).g;c.b=tx(uv_+cs).b;
vec3 b=(tx(uv_+vec2(px.x,0.)).rgb+tx(uv_-vec2(px.x,0.)).rgb+tx(uv_+vec2(0.,px.y)).rgb+tx(uv_-vec2(0.,px.y)).rgb)*.25;vec3 s=c-b;c+=clamp(s,-c*.35,c*.35+.02)*sharp;c=max(c,0.);if(any(isnan(c)))c=vec3(0.);
c=mix(c,texture2D(bl,uv_).rgb,bloom)+flash;c=aces(c*exp_*1.7*bright);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat*(1.-hurt*.7));c=pow(c,vec3(con));c*=mix(sh,hi,smoothstep(0.,.6,l));
c*=1.-vig*smoothstep(.08,.62,r*1.25);c=mix(c,c*vec3(1.1,.5,.45),hurt*smoothstep(.05,.5,r));c=mix(c,vec3(0.),fade);
c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+fract(time)*719.)-.5)*(.035-.02*l)*grain;gl_FragColor=vec4(c,1.);}`,{t:{value:null},bl:{value:null},px:{value:new THREE.Vector2()},time:this.F.time,exp_:this.G.exp,...this.G});delete this.finM.uniforms.exp;
    this.gms=0;this.cms=0;this.resize()}
  resize(w=innerWidth||800,h=innerHeight||600){this.w=w;this.h=h;const r=this.r,p=min(devicePixelRatio||1,Q.menu?max(2,Q.dpr||1):Q.dpr||1)*(Q.user||1);r.setPixelRatio(1);const W=this.W=max(2,floor(w*p)),H=this.H=max(2,floor(h*p));r.setSize(W,H,false);const o={type:THREE.HalfFloatType,depthBuffer:true,samples:Q.msaa,generateMipmaps:false};
    this.a?.dispose();this.a?.depthTexture?.dispose();this.b?.dispose();this.c?.dispose();this.ao1?.dispose();this.ao2?.dispose();this.m?.forEach(x=>x.dispose());
    this.a=new THREE.WebGLRenderTarget(W,H,o);const d=this.a.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);d.minFilter=d.magFilter=THREE.NearestFilter;this.b=new THREE.WebGLRenderTarget(W,H,{...o,samples:min(4,Q.msaa)});this.c=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,depthBuffer:false});
    const s={type:THREE.UnsignedByteType,depthBuffer:false};this.ao1=new THREE.WebGLRenderTarget(W>>1,H>>1,s);this.ao2=new THREE.WebGLRenderTarget(W>>1,H>>1,s);this.m=[];for(let i=1;i<7;i++)this.m.push(new THREE.WebGLRenderTarget(max(1,W>>i),max(1,H>>i),{type:THREE.HalfFloatType,depthBuffer:false}));this.region(Q.scale)}
  /* a képpufferek kitöltött része: k=1 a teljes felbontás; váltáskor semmit sem kell újra lefoglalni */
  region(k){if(Q.menu)k=max(.75,k);const f=t=>{t.viewport.set(0,0,max(2,Math.round(t.width*k)),max(2,Math.round(t.height*k)))};this.w1=max(2,Math.round(this.W*k));this.h1=max(2,Math.round(this.H*k));for(const t of[this.a,this.b,this.c,this.ao1,this.ao2,...this.m])f(t);US.value.set(this.w1/this.W,this.h1/this.H)}
  q(m,t,clear=false){quad.material=m;this.r.setRenderTarget(t);this.r.render(qs,qc)}
  render(scene,cam,fx,vscene,vcam){
    const r=this.r,F=this.F,t0=performance.now();this.tick(1);r.info.reset();r.setRenderTarget(this.a);r.setClearColor(0,1);r.shadowMap.enabled=true;r.shadowMap.autoUpdate=!Q.noShadow;r.clear(true,true,false);r.render(scene,cam);
    F.inv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert();cam.getWorldPosition(F.cam.value);const dT=this.a.depthTexture;
    if(Q.ao){const u=this.aoM.uniforms;u.dT.value=dT;u.inv.value.copy(cam.projectionMatrixInverse);u.proj.value.copy(cam.projectionMatrix);u.px.value.set(1/this.W,1/this.H);this.q(this.aoM,this.ao1);const b=this.blurM.uniforms;b.dT.value=dT;b.zn.value=cam.near;b.zf.value=cam.far;b.t.value=this.ao1.texture;b.d.value.set(2/this.W,0);this.q(this.blurM,this.ao2);b.t.value=this.ao2.texture;b.d.value.set(0,2/this.H);this.q(this.blurM,this.ao1)}
    const c=this.compM.uniforms;c.c.value=this.a.texture;c.ao.value=this.ao1.texture;c.dT.value=dT;c.useAO.value=Q.ao?1:0;/* köd és részecskék: élsimítás nélküli képre, így a sűrű füst is olcsó; csak a kézben tartott fegyver kap élsimítást */
    if(fx){if(!this.cq){this.cq=new THREE.Mesh(quad.geometry,this.compM);this.cq.frustumCulled=false;this.cq.renderOrder=-1e6}if(this.cq.parent!==fx)fx.add(this.cq);fx.userData.setDepth?.(dT,this.W,this.H);r.setRenderTarget(this.c);r.render(fx,cam)}else this.q(this.compM,this.c);
    if(vscene){if(!this.vq){this.vq=new THREE.Mesh(quad.geometry,pass('uniform sampler2D t;void main(){gl_FragColor=texture2D(t,uv_);}',{t:{value:null}}));this.vq.frustumCulled=false;this.vq.renderOrder=-1e6}if(this.vq.parent!==vscene)vscene.add(this.vq);this.vq.material.uniforms.t.value=this.c.texture;r.setRenderTarget(this.b);r.clear(false,true,false);r.render(vscene,vcam)}
    const lit=vscene?this.b:this.c;
    const D=this.downM.uniforms,M=this.m;let src=lit,w=this.W,h=this.H;for(let i=0;i<M.length;i++){D.t.value=src.texture;D.px.value.set(1/w,1/h);D.th.value=0;this.q(this.downM,M[i]);src=M[i];w=M[i].width;h=M[i].height}
    const Up=this.upM.uniforms;for(let i=M.length-1;i>0;i--){Up.t.value=M[i].texture;Up.px.value.set(1/M[i].width,1/M[i].height);Up.k.value=1;this.q(this.upM,M[i-1])}
    const f=this.finM.uniforms;f.t.value=lit.texture;f.bl.value=M[0].texture;f.px.value.set(1/this.W,1/this.H);if(!this.dry)this.q(this.finM,null);this.tick(0);this.cms+=(performance.now()-t0-this.cms)*.08}
  /* a videokártya valódi ideje (gms), és a rajzolás processzorideje (cms), ezredmásodpercben */
  tick(on){const g=this.r.getContext(),X=this.X===undefined?this.X=g.getExtension('EXT_disjoint_timer_query_webgl2')||null:this.X;if(!X)return;if(!on){if(this.qo){g.endQuery(X.TIME_ELAPSED_EXT);this.qo=false;this.qw=true}return}
    if(this.qw){if(!g.getQueryParameter(this.tq,g.QUERY_RESULT_AVAILABLE))return;if(!g.getParameter(X.GPU_DISJOINT_EXT)){const v=g.getQueryParameter(this.tq,g.QUERY_RESULT)/1e6;if(v>0&&v<400)this.gms+=(v-this.gms)*(this.gms?.12:1)}this.qw=false}
    this.tq=this.tq||g.createQuery();g.beginQuery(X.TIME_ELAPSED_EXT,this.tq);this.qo=true}
}
