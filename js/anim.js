// Csontváz-mozgás: felvett emberi mozgás (CMU) lejátszása és keverése
import * as THREE from 'three';
const N=23,qa=new THREE.Quaternion(),qb=new THREE.Quaternion();
export const BONE={};
export class Clips{
  constructor(j){this.parent=j.parent;this.rigs={};this.clips={};j.bones.forEach((b,i)=>BONE[b]=i);
    for(const k in j.rigs){const r=j.rigs[k];this.rigs[k]={hip:r.hip,leg:r.leg,align:Float32Array.from(r.align.flat())}}
    for(const k in j.clips){const c=j.clips[k],s=atob(c.q),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const q=new Int16Array(u.buffer),f=new Float32Array(q.length);for(let i=0;i<q.length;i++)f[i]=q[i]/32767;this.clips[k]={n:c.n,loop:c.loop,speed:c.speed,q:f,h:c.h}}}
}
/* Egy póz: 23 globális forgatás + csípő-eltolás */
export const newPose=()=>({q:new Float32Array(N*4),h:[0,1.17,0]});
export function sample(cl,frame,out){ // képkockák közti átmenettel
  let f=cl.loop?((frame%cl.n)+cl.n)%cl.n:Math.min(Math.max(frame,0),cl.n-1);const a=Math.floor(f),t=f-a,b=cl.loop?(a+1)%cl.n:Math.min(a+1,cl.n-1),A=a*N*4,B=b*N*4,q=cl.q,o=out.q;
  for(let i=0;i<N*4;i+=4){let d=q[A+i]*q[B+i]+q[A+i+1]*q[B+i+1]+q[A+i+2]*q[B+i+2]+q[A+i+3]*q[B+i+3],s=d<0?-t:t,u=1-t;o[i]=q[A+i]*u+q[B+i]*s;o[i+1]=q[A+i+1]*u+q[B+i+1]*s;o[i+2]=q[A+i+2]*u+q[B+i+2]*s;o[i+3]=q[A+i+3]*u+q[B+i+3]*s}
  for(let k=0;k<3;k++)out.h[k]=cl.h[a][k]*(1-t)+cl.h[b][k]*t;return out}
export function blend(a,b,t,out=a,mask){for(let j=0;j<N;j++){const w=mask?t*mask[j]:t;if(w<=0){if(out!==a)for(let k=0;k<4;k++)out.q[j*4+k]=a.q[j*4+k];continue}const i=j*4;let d=0;for(let k=0;k<4;k++)d+=a.q[i+k]*b.q[i+k];const s=d<0?-w:w;for(let k=0;k<4;k++)out.q[i+k]=a.q[i+k]*(1-w)+b.q[i+k]*s}const w=mask?0:t;for(let k=0;k<3;k++)out.h[k]=a.h[k]*(1-w)+b.h[k]*w;return out}
/* Globális térben elforgat egy csontot és (igény szerint) a gyerekeit */
export function turn(p,j,ax,ay,az,ang){const s=Math.sin(ang/2);qa.set(ax*s,ay*s,az*s,Math.cos(ang/2));const i=j*4;qb.set(p.q[i],p.q[i+1],p.q[i+2],p.q[i+3]).premultiply(qa);p.q[i]=qb.x;p.q[i+1]=qb.y;p.q[i+2]=qb.z;p.q[i+3]=qb.w}
const G=Array.from({length:N},()=>new THREE.Quaternion()),inv=new THREE.Quaternion(),al=new THREE.Quaternion();
export function apply(p,bones,rig,parent,drop=0){
  for(let j=0;j<N;j++){const i=j*4;G[j].set(p.q[i],p.q[i+1],p.q[i+2],p.q[i+3]).normalize();const a=rig.align;al.set(a[i],a[i+1],a[i+2],a[i+3]);G[j].multiply(al);const b=bones[j],r=parent[j];if(r<0){b.quaternion.copy(G[j]);b.position.set(p.h[0]*rig.leg,p.h[1]/1.175*rig.hip+drop,p.h[2]*rig.leg)}else{inv.copy(G[r]).invert();b.quaternion.multiplyQuaternions(inv,G[j])}}}
