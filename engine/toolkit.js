import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {chibi,HERO} from './chibi.js';
await Promise.all(['40px I','40px IB','40px N'].map(f=>document.fonts.load(f)));
export const scene=new T.Scene();
let cur=scene;
export const attach=o=>{cur.add(o);return o};
export const into=(g,fn)=>{const o=cur;cur=g;fn();cur=o;return g};
const gm=new T.DataTexture(new Uint8Array([150,150,150,255,205,205,205,255,255,255,255,255]),3,1);gm.needsUpdate=true;gm.minFilter=gm.magFilter=T.NearestFilter;
const mats={};export const mat=c=>mats[c]??=new T.MeshToonMaterial({color:c,gradientMap:gm});
const INK=0x1c100c;
const hull=new T.MeshBasicMaterial({color:INK,side:T.BackSide});
hull.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed+=normalize(normal)*0.014;')};
export function mesh(geo,col,p=[0,0,0],parent=cur,line=true){const m=new T.Mesh(geo,typeof col=='object'?col:mat(col));m.position.set(...p);parent.add(m);if(line){m.add(new T.Mesh(geo,hull));m.userData.solid=true}return m}
export const box=(w,h,d,col,p,parent,line=true,r=.02)=>mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.2,h/2.2,d/2.2)),col,p,parent,line);
export const ball=(r,col,p,parent,line=true,s)=>{const m=mesh(new T.SphereGeometry(r,32,24),col,p,parent,line);if(s)m.scale.set(...s);return m};
export const cyl=(a,b,h,col,p,parent,line=true)=>mesh(new T.CylinderGeometry(a,b,h,28),col,p,parent,line);
export function label(w,h,draw,p,parent=cur,px=400){const c=document.createElement('canvas');c.width=Math.round(w*px);c.height=Math.round(h*px);draw(c.getContext('2d'),c.width,c.height);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}));m.position.set(...p);parent.add(m);return m}
const sign=(txt,bg,fg,rim,size=.62)=>(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle=rim;g.lineWidth=H*.07;g.strokeRect(H*.08,H*.08,W-H*.16,H-H*.16);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';let f=H*size;g.font=f+'px I';f*=Math.min(1,W*.86/g.measureText(txt).width);g.font=f+'px I';g.fillText(txt,W/2,H*.54)};
function segment(m,a,b){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);m.position.copy(A).addScaledVector(d,.5);m.scale.set(1,d.length(),1);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())}

/* ---------- tokoh (gaya chibi, lihat chibi.js) ---------- */
export const CAST=[];
const reg=p=>(CAST.push(p),p);
/* benda yang memang boleh bersentuhan/ditembus (selimut tipis, tirai): soft(mesh) */
export const soft=o=>{o.traverse(m=>m.userData.solid=false);return o};
export const person=(look={})=>reg(chibi(scene,look));
export const hero=(extra={})=>{const{shirt,...e}=extra;return reg(chibi(scene,{...HERO,...(shirt?{top:shirt,pocket:undefined}:{}),...e}))};
export {HERO};
/* jalan dari a ke b selama t0..t1: menghadap arah jalan, langkah sesuai jarak (tidak meluncur) */
export function walk(t,a,b,t0,t1){
 const u=Math.min(1,Math.max(0,(t-t0)/(t1-t0))),e=u<.15?u*u/.3:u>.85?1-(1-u)**2/.3:(u-.075)/.85,dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz);
 const k=Math.min(1,Math.max(0,e));
 return{p:[a[0]+dx*k,0,a[2]+dz*k],ry:Math.atan2(dx,dz),walk:u>0&&u<1,phase:d*k*Math.PI/.42,done:u>=1,u};
}
export {sign,segment};
export const group=fn=>{const g=new T.Group();attach(g);if(fn)into(g,fn);return g};
export const flat=(w,d,col,x=0,y=0,z=0)=>{const m=mesh(new T.PlaneGeometry(w,d),col,[x,y,z],undefined,false);m.rotation.x=-Math.PI/2;return m};

/* dinding dengan lubang pintu sungguhan + daun pintu berengsel. Pintu membuka KE LUAR (menjauhi ruangan),
   jadi orang bisa lewat tanpa menembus dinding atau daun pintu. Kembalian: {group, buka(u 0..1), x, z} */
export function doorway(x=0,z=-1.8,{lebar=9,tinggi=5,warna='#c9a97e',daun='#8a5a32',luar='#141a30'}={}){
 const W=1.1,H=2.35,g=group();
 const side=(a,b)=>b-a>.05&&box(b-a,tinggi,.1,warna,[(a+b)/2,tinggi/2,z],g);
 side(-lebar/2,x-W/2);side(x+W/2,lebar/2);box(W,tinggi-H,.1,warna,[x,H+(tinggi-H)/2,z],g);
 for(const s of[-1,1])box(.09,H,.16,'#5e3a22',[x+s*(W/2+.02),H/2,z],g);box(W+.22,.09,.16,'#5e3a22',[x,H+.03,z],g);
 const out=mesh(new T.PlaneGeometry(W+1.4,H+.6),luar,[x,H/2,z-1.5],g,false);out.userData.solid=false;
 const pivot=new T.Group();pivot.position.set(x+W/2-.05,0,z-.02);g.add(pivot);
 box(W-.12,H-.06,.07,daun,[-(W-.12)/2,(H-.06)/2,0],pivot);
 for(const y of[1.68,.64])box(.72,.78,.03,'#9c6a3c',[-(W-.12)/2,y,.045],pivot);ball(.055,'#e0b33a',[-(W-.24),1.08,.09],pivot);
 return{group:g,x,z,buka:u=>{pivot.rotation.y=-1.7*Math.min(1,Math.max(0,u))}};
}
