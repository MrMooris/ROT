// Hang: valódi felvételek, külön hangsávok, térbeli elhelyezés, takarás, visszhang
import {A as AS,bin,json,clamp,rnd,random,floor,hypot,min,max,sin,cos,PI} from './core.js';
import {SYN} from './zene.js';
export const S={ctx:null,vol:.8,ix:null,loops:{},P:null,v:{fx:1,voice:1,music:.8,amb:1,ui:1},hrtf:false,night:false,occ:null};
const last={},raw={},buf={},bankOf={},live={};let n_=0;
/* melyik hangsávhoz tartozik egy csoport */
const BUS={ui:/^(uok|uback|uopen|click|locked|coins|mpick|mok|mlock)$/,voice:/^(groan|bark|attack|zpack|zdie|creature|scream|roar|b_|woof|growl)/,music:/^(sting|strings|organ|win|winb|loss|lvl)$/,amb:/^(a_|thunder|crow)/},busCache={};
const busOf=g=>busCache[g]||(busCache[g]=Object.keys(BUS).find(b=>BUS[b].test(g))||'fx');
export async function preload(){S.ix=await json('sfx.json');for(const b in S.ix['#'])for(const g of S.ix['#'][b])bankOf[g]=b;for(const k in BA)for(const q of['_i','_a','_h','_d']){S.ix['b_'+k+q]=S.ix['b_'+BA[k]+q];bankOf['b_'+k+q]=BA[k]}await Promise.all(['sfx','guns','menu'].map(fetchB))}
/* kölcsönvett bosshangok */
const BA={knight:'colonel',foreman:'butcher',wendigo:'oni',porond:'colonel'};
const file=b=>b+'.mp3',fetchB=b=>raw[b]=raw[b]||bin(file(b)).catch(()=>{delete raw[b]});
async function decode(b){if(buf[b]||!S.ctx)return;buf[b]=1;try{const r=await fetchB(b);if(!r){delete buf[b];return}buf[b]=await S.ctx.decodeAudioData(r.slice(0));raw[b]=null}catch(e){console.warn('hang',b,e);delete buf[b]}}
/* ritkábban kellő hangcsomag (hangulat, bossok) */
export const bank=b=>decode(BA[b]||b);
export async function init(){if(S.ctx){S.ctx.resume();return}try{const c=S.ctx=new(window.AudioContext||window.webkitAudioContext)();S.master=c.createGain();S.master.gain.value=S.vol;S.comp=c.createDynamicsCompressor();S.duck=c.createGain();S.world=c.createGain();S.world.connect(S.duck).connect(S.master);S.muf=c.createBiquadFilter();S.muf.type='lowpass';S.muf.frequency.value=20000;S.lim=c.createDynamicsCompressor();const L=S.lim;L.threshold.value=-2.5;L.knee.value=0;L.ratio.value=20;L.attack.value=.001;L.release.value=.09;S.master.connect(S.muf).connect(S.comp).connect(L).connect(c.destination);night(S.night);
  S.conv=c.createConvolver();S.wet=c.createGain();S.wet.gain.value=.3;S.conv.connect(S.wet).connect(S.world);reverb(S.rv||'out');S.bus={};for(const b in S.v){const g=S.bus[b]=c.createGain();g.gain.value=S.v[b];g.connect(b==='music'||b==='ui'?S.duck:S.world)}
  await Promise.all([decode('sfx'),decode('guns'),decode('menu')]);for(const n in S.pend||{})loop(n,S.pend[n]/.34);decode('amb')}catch(e){console.warn('hang',e);S.ctx=null}}
export function reverb(kind){S.rv=kind;const c=S.ctx;if(!c)return;const T=kind==='in'?1.7:2.4,n=floor(c.sampleRate*T),b=c.createBuffer(2,n,c.sampleRate);for(let k=0;k<2;k++){const a=b.getChannelData(k);let lp=0;const g=kind==='in'?.35:.16;for(let i=0;i<n;i++){const t=i/c.sampleRate;let v=(random()*2-1)*Math.exp(-t*(kind==='in'?3.8:2.5));if(kind==='in'&&t<.09&&random()<.004)v*=9;if(kind==='out'){v*=t<.06?.1:1;for(const e of[.11,.23,.37])if(Math.abs(t-e-k*.013)<.006)v*=5}lp+=(v-lp)*(g+.5*Math.exp(-t*5));a[i]=lp}}S.conv.buffer=b;S.wet.gain.value=kind==='in'?.6:.4}
const pickI=g=>{const a=S.ix[g];let i=floor(random()*a.length);if(a.length>1&&i===last[g])i=(i+1)%a.length;last[g]=i;return a[i]};
const lpf=(e,f)=>{const q=S.ctx.createBiquadFilter();q.type='lowpass';q.frequency.value=f;e.connect(q);return q};
/* irány a hallgatóhoz képest: panoráma, vagy fejhallgatós térhatás */
function place(e,dx,dz,d){const c=S.ctx,p=S.P,R=dx*cos(p.yaw)-dz*sin(p.yaw),F=-(dx*sin(p.yaw)+dz*cos(p.yaw));if(S.hrtf&&d>.8){const q=c.createPanner();q.panningModel='HRTF';q.distanceModel='linear';q.rolloffFactor=0;const l=hypot(R,F)||1;if(q.positionX){q.positionX.value=R/l;q.positionY.value=0;q.positionZ.value=-F/l}else q.setPosition(R/l,0,-F/l);e.connect(q);return q}
  if(!c.createStereoPanner)return e;if(F<0&&d>2)e=lpf(e,9500);const s=c.createStereoPanner();s.pan.value=clamp(R/d*min(1,d/2.5),-1,1)*.85;e.connect(s);return s}
function start(b,off,dur,o,r,bus){const c=S.ctx,n=c.createBufferSource(),v=c.createGain();n.buffer=b;n.playbackRate.value=r;let gain=o.g??1,e=v;n.connect(v);
  if(o.pos){const p=S.P,dx=o.pos.x-p.pos.x,dz=o.pos.z-p.pos.z,d=hypot(dx,dz)||.01,R=o.ref||3.2;if(d>(o.far||55))return;gain*=R/(R+max(0,d-1)*1.15);let f=clamp(19000*Math.exp(-d*.05),700,19000);if(d>2.5&&S.occ&&!S.occ(o.pos.x,o.pos.z)){f=min(f,1500);gain*=.62}if(gain<.008)return;if(f<17000)e=lpf(e,f);e=place(e,dx,dz,d)}
  v.gain.value=gain;if(o.lp)e=lpf(e,o.lp);e.connect(S.bus[bus]);const w=o.wet??.25;if(w&&bus!=='ui'&&bus!=='music'){const q=c.createGain();q.gain.value=w*S.v[bus];e.connect(q).connect(S.conv)}const t=c.currentTime+(o.t||0);n.start(t,off,dur);n_++;n.onended=()=>{n_--;v.disconnect()};return{n,v,dur:dur/r}}
/* o: pos, g, r (sebesség), wet, lp, t */
export function play(g,o={}){const c=S.ctx;if(!c||c.state!=='running'||!S.ix?.[g])return;const b=buf[bankOf[g]||'sfx'];if(!b||b===1){if(!b)decode(bankOf[g]||'sfx');return}const bus=o.bus||busOf(g);
  if(n_>64&&bus!=='ui')return;if(o.pos){const t=c.currentTime,k=live[g]=(live[g]||[]).filter(x=>x>t);if(k.length>5)return;k.push(t+.45)}
  const[off,dur]=o.i!=null?S.ix[g][o.i]:pickI(g);return start(b,off,min(dur+.02,o.len||99),o,(o.r||1)*rnd(.96,1.04),bus)}
/* hosszú hangok csomagja: megvárja, míg elkészül */
async function need(b){await decode(b);for(let i=0;i<400&&buf[b]===1;i++)await new Promise(r=>setTimeout(r,25));if(!buf[b]||buf[b]===1)throw 0;return buf[b]}
/* saját zene előre elkészítve, hogy a boss érkezésekor azonnal szóljon */
const pre={};export const warm=n=>S.ix?.['~'+n]?decode(bankOf['~'+n]):SYN[n]?pre[n]=pre[n]||SYN[n]():0;
export async function loop(n,g){g*=.34;(S.pend=S.pend||{})[n]=g;const c=S.ctx;if(!c)return;let l=S.loops[n];if(!l){if(!g)return;l=S.loops[n]={g};try{const bq=S.ix['~'+n]?.[0],d=bq?await need(bankOf['~'+n]):SYN[n]?await warm(n):await c.decodeAudioData(await bin(n+'.mp3'));l.v=c.createGain();l.v.gain.value=0;l.v.connect(/^(music|calm|boss|jp_\w+|\w+_calm|\w+_boss)$/.test(n)?S.bus.music:S.bus.amb);const s=l.s=c.createBufferSource();s.buffer=d;s.loop=true;if(bq){s.loopStart=bq[0];s.loopEnd=bq[0]+bq[1]}else if(!SYN[n]){s.loopStart=.05;s.loopEnd=S.ix['_'+n]+.05}s.connect(l.v);s.start(0,bq?bq[0]+random()*bq[1]:n==='boss'?.05:/_boss$/.test(n)?0:random()*2);l.v.gain.setTargetAtTime(S.pend[n]||0,c.currentTime,1)}catch{delete S.loops[n]}}else if(l.v)l.v.gain.setTargetAtTime(g,c.currentTime,g?.6:.9)}
/* egy zene elhalkul, aztán a memóriából is kikerül; ha közben újra kell, marad */
export const drop=n=>{if(!S.loops[n]&&!pre[n])return;loop(n,0);setTimeout(()=>{if(S.pend?.[n])return;const l=S.loops[n];if(l){if(!l.s)return;try{l.s.stop()}catch{}l.v.disconnect();delete S.loops[n]}delete pre[n]},5200)};
export const stopLoops=()=>{for(const n in S.loops)loop(n,0)};
export const vol=v=>{S.vol=v;if(S.ctx)S.master.gain.value=v};
export const setBus=(b,v)=>{S.v[b]=v;if(S.bus)S.bus[b].gain.setTargetAtTime(v,S.ctx.currentTime,.03)};
/* éjszakai mód: kisebb különbség a halk és a hangos között */
export const night=on=>{S.night=on;const k=S.comp;if(!k)return;k.threshold.value=on?-34:-14;k.knee.value=on?20:12;k.ratio.value=on?8:3.5;k.attack.value=on?.002:.006;k.release.value=.16};
export const muffle=(k)=>{if(S.ctx)S.muf.frequency.setTargetAtTime(k?600:20000,S.ctx.currentTime,k?.03:.5)};
/* ── Lövés: a közeli felvételre fejlesztési szintenként újabb rétegek kerülnek, előre összekeverve ── */
const LAY=[[],[['ua',.55]],[['ua',.75],['ub',.42]],[['ua',.9],['ub',.6],['uc',.42]],[['ua',1],['ub',.75],['uc',.75]],[['ua',1.1],['ub',.95],['uc',1.05]]],bk={};
function mixed(w){const s=w.sup?(w.snd==='p'||w.snd==='g'?'sp':'sr'):w.snd,t=w.tier||0,k=s+t;if(bk[k])return bk[k];const B=buf.guns,sr=B.sampleRate,c=S.ctx,cut=(g,i)=>{const a=S.ix[g],q=a[i%a.length];return[floor(q[0]*sr),floor(q[1]*sr)]};
  return bk[k]=S.ix[s].map((_,i)=>{const P=[[s,1]].concat(w.sup?LAY[t].slice(0,2).map(([g,v])=>[g,v*.3]):LAY[t]).map(([g,v],j)=>[...cut(g,i+(j>1?i:0)),v]),n=max(...P.map(p=>p[1])),o=c.createBuffer(2,n,sr);for(let h=0;h<2;h++){const d=o.getChannelData(h),x=B.getChannelData(min(h,B.numberOfChannels-1));for(const[a,l,v]of P)for(let q=0;q<l;q++)d[q]+=x[a+q]*v;if(t)for(let q=0;q<n;q++){const y=d[q];d[q]=y>.7||y<-.7?Math.sign(y)*(.7+.3*Math.tanh((Math.abs(y)-.7)/.3)):y}}return o})}
let li=0;
export function shot(w,o){const c=S.ctx,B=buf.guns;if(!c||!B||B===1||c.state!=='running')return;const M=mixed(w),sup=w.sup,t=w.tier||0;li=(li+1+floor(random()*(M.length-1)))%M.length;const b=M[li],T='t'+w.snd,inn=S.rv==='in';
  if(o){/* társ lövése */const d=hypot(o.pos.x-S.P.pos.x,o.pos.z-S.P.pos.z);start(b,0,b.duration,{...o,g:(sup?.45:1.05)*(o.g||1),ref:sup?3:7,far:110,wet:.35},rnd(.97,1.03),'fx');if(!sup){const[a,l]=pickI(T);start(B,a,l,{pos:o.pos,g:.9,ref:16,far:140,wet:.2,t:.01+d/340},rnd(.95,1.03),'fx')}return}
  start(b,0,b.duration,{g:sup?.8:.92,wet:sup?.1:inn?.4:.16},rnd(.975,1.025),'fx');if(sup)return;const n=c.currentTime;if(S.tl){S.tl.v.gain.cancelScheduledValues(n);S.tl.v.gain.setTargetAtTime(0,n,.045)}const[a,l]=pickI(T);S.tl=start(B,a,l,{g:(inn?.22:.62)+t*.03,wet:inn?.4:.08,t:.012},rnd(.96,1.03),'fx');
  if(t>=4&&n-(S.ud||0)>.35){S.ud=n;const[e,f]=pickI('ud');start(B,e,f,{g:t===5?.6:.4,wet:.2,t:.02},t===5?.9:1,'fx')}}
