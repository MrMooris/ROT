// Irányzékok: az eredeti, apró nézőkék helyére jól látható, valódi formájú hátsó nézőke és légy kerül
import {THREE,PI,sin,cos} from './core.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const metal=new THREE.MeshStandardMaterial({color:0x17181a,roughness:.46,metalness:.75,envMapIntensity:1.1}),white=new THREE.MeshStandardMaterial({color:0xe9e6da,roughness:.5,emissive:0xe9e6da,emissiveIntensity:.12});
const glow=c=>new THREE.MeshStandardMaterial({color:c,roughness:.35,emissive:c,emissiveIntensity:1.5}),green=glow(0x3dff7a),orange=glow(0xff6a1e),red=glow(0xff2a18),alu=new THREE.MeshStandardMaterial({color:0x121315,roughness:.36,metalness:.8,envMapIntensity:1.3});
/* alakzatok a fegyver terében (x jobbra, y fel, −z előre) */
const at=(g,x,y,z)=>g.translate(x,y,z);
function slab(w,h,d,b=.0006){const s=new THREE.Shape(),x=w/2-b,y=h/2-b;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();return new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:4}).translate(0,0,-d/2+b)}
/* tetszőleges sziluett (hátulról nézve), vastagság d */
function plate(P,d,holes=[],b=.0005){const s=new THREE.Shape(P.map(p=>new THREE.Vector2(...p)));for(const[x,y,r]of holes){const h=new THREE.Path();h.absarc(x,y,r,0,2*PI,true);s.holes.push(h)}return new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:28}).translate(0,0,-d/2+b)}
/* gyűrű: belső és külső sugár, mélység, letört élekkel */
function ring(r0,r1,d,n=48){const b=Math.min((r1-r0)*.28,d*.3),h=d/2,P=[[r0,-h+b],[r0+b,-h],[r1-b,-h],[r1,-h+b],[r1,h-b],[r1-b,h],[r0+b,h],[r0,h-b],[r0,-h+b]].map(p=>new THREE.Vector2(...p));return new THREE.LatheGeometry(P,n).rotateX(PI/2)}
const dot=(r,d=.0008)=>new THREE.CylinderGeometry(r,r,d,20).rotateX(PI/2);
const notch=(w,h,nw,nd)=>{const P=[[-w/2,0],[w/2,0],[w/2,h],[nw/2,h],[nw/2,h-nd]];for(let i=1;i<8;i++){const a=-i/8*PI;P.push([cos(a)*nw/2,h-nd+sin(a)*nw/2*.35])}P.push([-nw/2,h-nd],[-nw/2,h],[-w/2,h]);return P};
/* cut: a régi nézőkék helye {rész, y alsó határ, z tartomány}; sl: célzóvonal; adz: a szem távolsága */
export const SIGHT={
 pistol:{cut:[['body',.0503,-.178,-.158],['slide',.0513,-.022,.024]],sl:[0,.0600],adz:-.235,
  slide(a){a(metal,at(plate(notch(.0205,.0092,.0046,.0044),.0085),0,.0508,.006));for(const s of[-1,1])a(white,at(dot(.00125),s*.0062,.0572,.0105))},
  body(a){a(metal,at(slab(.0034,.0105,.012),0,.05475,-.166));a(green,at(dot(.00125),0,.0577,-.1598))}},
 smg:{cut:[['body',.0792,.018,.082],['body',.0880,-.402,-.366]],sl:[0,.1035],adz:-.235,
  body(a){a(metal,at(slab(.026,.0085,.040),0,.0825,.046));a(metal,at(plate([[-.0085,0],[.0085,0],[.0062,.0105],[-.0062,.0105]],.013),0,.0855,.046));a(metal,at(ring(.0070,.0112,.0125),0,.1035,.046));for(const s of[-1,1])a(metal,at(slab(.0030,.0155,.021),s*.0128,.0930,.046));
   a(metal,at(slab(.015,.012,.016),0,.0885,-.384));a(metal,at(ring(.0128,.0152,.013),0,.1035,-.384));a(metal,at(plate([[-.0028,0],[.0028,0],[.0015,.0145],[-.0015,.0145]],.003),0,.0900,-.384));a(green,at(dot(.0011),0,.1029,-.3822))}},
 shotgun:{cut:[['body',.0802,-.034,.016],['body',.0757,-.66,-.60]],sl:[0,.0935],adz:-.245,
  body(a){a(metal,at(slab(.021,.0075,.030),0,.0825,-.006));a(metal,at(ring(.0072,.0098,.0055),0,.0935,-.004));for(const s of[-1,1])a(metal,at(plate([[-.0013,0],[.0013,0],[.0013,.017],[-.0013,.013]].map(([x,y])=>[x*s,y]),.013),s*.0133,.0840,-.004));
   a(metal,at(slab(.0075,.0050,.036),0,.0775,-.634));a(metal,at(slab(.0030,.0125,.016),0,.0850,-.634));a(orange,at(new THREE.SphereGeometry(.0021,16,12),0,.0928,-.6265))}},
 akm:{cut:[['body',.0792,-.41,-.30],['body',.0660,-.665,-.625]],sl:[0,.0935],adz:-.150,
  body(a){a(metal,at(slab(.0165,.0055,.060),0,.0782,-.066));a(metal,at(plate([[-.0078,0],[.0078,0],[.0068,.0095],[-.0068,.0095]],.0075),0,.0800,-.050));a(metal,at(ring(.0070,.0100,.0065),0,.0935,-.050));for(const s of[-1,1])a(metal,at(slab(.0026,.0120,.018),s*.0106,.0858,-.052));
   a(metal,at(slab(.0085,.020,.013),0,.0660,-.645));a(metal,at(ring(.0098,.0118,.0085),0,.0915,-.645));a(metal,at(new THREE.CylinderGeometry(.0014,.0017,.019,14),0,.0838,-.645));a(green,at(dot(.0011),0,.0921,-.6432))}},
 m4:{cut:[['irons',-1,-9,9],['body',.1035,-.54,-.43]],sl:[0,.1085],adz:-.165,
  body(a){a(metal,at(slab(.0225,.0085,.034),0,.0850,-.008));a(metal,at(plate([[-.0072,0],[.0072,0],[.0066,.0130],[-.0066,.0130]],.0060),0,.0875,-.008));a(metal,at(ring(.0068,.0098,.0060),0,.1085,-.008));for(const s of[-1,1]){a(metal,at(slab(.0030,.0130,.024),s*.0110,.0905,-.008));a(metal,at(new THREE.CylinderGeometry(.0048,.0048,.0055,20).rotateZ(PI/2),s*.0142,.0890,-.008))}
   a(metal,at(slab(.0165,.0050,.022),0,.1000,-.492));for(const s of[-1,1])a(metal,at(plate([[-.0012,0],[.0012,0],[.0030,.0165],[.0008,.0175]].map(([x,y])=>[x*s,y]),.013),s*.0078,.1010,-.492));a(metal,at(new THREE.CylinderGeometry(.00145,.0019,.0095,14),0,.1041,-.492));a(green,at(dot(.0011),0,.1076,-.4900))}}};
/* a régi nézőkék háromszögeinek kivágása (a közös adatok maradnak, csak az index új) */
function cutTris(geo,B){const p=geo.attributes.position,I=geo.index.array,out=[];const inb=i=>B.some(([,y,z0,z1])=>p.getY(i)>y&&p.getZ(i)>z0&&p.getZ(i)<z1);for(let f=0;f<I.length;f+=3){const n=inb(I[f])+inb(I[f+1])+inb(I[f+2]);if(n===3)continue;out.push(I[f],I[f+1],I[f+2])}if(out.length===I.length)return geo;const g=geo.clone();g.setIndex(out);return g}
export function refit(k,o){const S=SIGHT[k];if(!S)return;const by={};for(const c of S.cut)(by[c[0]]||(by[c[0]]=[])).push(c);for(const n in by){const G=o.parts[n];if(!G)continue;for(const m of[...G.children]){m.geometry=cutTris(m.geometry,by[n]);if(!m.geometry.index.count)G.remove(m)}}
  o.sights=[];const build=(f,G)=>{const L=new Map(),add=(m,g)=>{g=g.index?g.toNonIndexed():g;for(const a in g.attributes)if(a!=='position'&&a!=='normal')g.deleteAttribute(a);if(!L.has(m))L.set(m,[]);L.get(m).push(g)};f(add);for(const[m,g]of L){const q=new THREE.Mesh(mergeGeometries(g),m);q.userData.keep=1;G.add(q);o.sights.push(q)}};
  if(!o.parts.irons){o.parts.irons=new THREE.Group();o.A.add(o.parts.irons)}if(S.body)build(S.body,o.parts.irons);if(S.slide&&o.parts.slide)build(S.slide,o.parts.slide)}

/* ── Nyitott reflex irányzék: döntött üveg lekerekített keretben, hátul lámpaház, oldalt szorítócsavarok ── */
const rr=(w,h,r,P)=>{const x=w/2,y=h/2;P.moveTo(-x+r,-y);P.lineTo(x-r,-y);P.quadraticCurveTo(x,-y,x,-y+r);P.lineTo(x,y-r*1.5);P.quadraticCurveTo(x,y,x-r*1.5,y);P.lineTo(-x+r*1.5,y);P.quadraticCurveTo(-x,y,-x,y-r*1.5);P.lineTo(-x,-y+r);P.quadraticCurveTo(-x,-y,-x+r,-y);return P};
export const RFX={y:.0345,z:-.0300,tilt:.17,w:.0292,h:.0268};
export function reflexSight(){const G=new THREE.Group(),L=new Map(),a=(m,g)=>{g=g.index?g.toNonIndexed():g;for(const k in g.attributes)if(k!=='position'&&k!=='normal')g.deleteAttribute(k);if(!L.has(m))L.set(m,[]);L.get(m).push(g)},cy=(r,h,n=28)=>new THREE.CylinderGeometry(r,r,h,n);
  // sínbilincs, talp, két átmenő csavar
  a(alu,at(plate([[-.0150,0],[-.0112,-.0026],[.0112,-.0026],[.0150,0],[.0132,.0046],[-.0132,.0046]],.0720),0,.0026,0));a(alu,at(slab(.0215,.0042,.0760,.0009),0,.0086,0));a(alu,at(slab(.0268,.0050,.0800,.0012),0,.0128,0));
  for(const z of[-.0215,.0215]){a(metal,at(cy(.0026,.0345,16).rotateZ(PI/2),0,.0030,z));a(metal,at(cy(.0050,.0040).rotateZ(PI/2),.0178,.0030,z));a(alu,at(slab(.0010,.0013,.0074,.0002),.0200,.0030,z));a(metal,at(cy(.0040,.0026,6).rotateZ(PI/2),-.0170,.0030,z))}
  for(let i=0;i<4;i++)a(metal,at(slab(.0275,.0008,.0016,.0002),0,.0128,.012+i*.0055));
  // fényerő-tárcsa, bordázott pereme és osztása
  a(alu,at(cy(.0118,.0030),0,.0166,-.0080));a(metal,at(cy(.0100,.0014),0,.0186,-.0080));for(let i=0;i<30;i++){const t=i/30*PI*2;a(alu,slab(.0011,.0028,.0010,.0002).translate(.0121,0,0).rotateY(t).translate(0,.0166,-.0080))}for(let i=0;i<11;i++){const t=-PI*.10-i/10*PI*.8;a(i===5?white:i<5?red:green,slab(.0021,.0002,.0005,.00005).translate(.0082,0,0).rotateY(t).translate(0,.01935,-.0080))}
  // keret az üveg körül, oldalsó merevítők
  const{y,z,tilt,w,h}=RFX,F=rr(w+.0058,h+.0060,.0052,new THREE.Shape());F.holes.push(rr(w,h,.0040,new THREE.Path()));a(alu,new THREE.ExtrudeGeometry(F,{depth:.0062,bevelEnabled:true,bevelThickness:.0007,bevelSize:.0007,bevelSegments:3,curveSegments:14}).translate(0,0,-.0031).rotateX(tilt).translate(0,y,z));
  for(const s of[-1,1]){const P=new THREE.Shape([[-.0385,.0140],[-.0060,.0140],[-.0150,.0190],[-.0262,.0420],[-.0322,.0405]].map(([q,v])=>new THREE.Vector2(q,v)));a(alu,new THREE.ExtrudeGeometry(P,{depth:.0016,bevelEnabled:true,bevelThickness:.0003,bevelSize:.0003,bevelSegments:1}).rotateY(-PI/2).translate(s*.0159+.0008,0,0));a(metal,at(cy(.0022,.0012,16).rotateZ(PI/2),s*.0174,.0172,-.0235))}
  // lámpaház: lapokra tört hátsó tömb, elöl kis nyílásban a fénypont
  a(alu,at(plate([[-.0128,0],[.0128,0],[.0148,.0030],[.0112,.0084],[-.0112,.0084],[-.0148,.0030]],.0300,[],.0010),0,.0146,.0235));a(alu,at(plate([[-.0100,0],[.0100,0],[.0104,.0028],[.0074,.0062],[-.0074,.0062],[-.0104,.0028]],.0080,[],.0008),0,.0146,.0052));a(metal,at(cy(.0024,.0012,18).rotateX(PI/2),0,.0178,.0012));a(red,at(dot(.0011,.0010),0,.0178,.0006));
  a(metal,at(cy(.0030,.0014,18),0,.0231,.0265));a(alu,at(slab(.0040,.0007,.0007,.0001),0,.0239,.0265));a(metal,at(cy(.0030,.0014,18).rotateZ(PI/2),.0143,.0186,.0265));
  for(const[m,g]of L){const q=new THREE.Mesh(mergeGeometries(g),m);G.add(q)}
  const gl=new THREE.Mesh(new THREE.ShapeGeometry(rr(w,h,.0040,new THREE.Shape()),14).rotateX(tilt).translate(0,y,z),new THREE.MeshStandardMaterial({color:0x35506e,metalness:.85,roughness:.05,transparent:true,opacity:.15,envMapIntensity:2.4,side:2,depthWrite:false,forceSinglePass:true}));G.add(gl);return G}
