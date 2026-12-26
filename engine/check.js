import * as T from 'three';
import {scene,CAST} from './toolkit.js';
/* jarak titik ke permukaan benda (negatif = di dalam), dalam satuan dunia */
const q=new T.Vector3(),s=new T.Vector3();
function depth(m,p,r){
 const g=m.geometry,pr=g.parameters||{};m.getWorldScale(s);const l=m.worldToLocal(p.clone());
 let c,inside;
 if(g.type=='SphereGeometry'){const R=pr.radius,d=l.length();inside=d<R;c=l.clone().setLength(R)}
 else if(g.type=='CylinderGeometry'){const R=Math.max(pr.radiusTop,pr.radiusBottom),h=pr.height/2,rr=Math.hypot(l.x,l.z);inside=rr<R&&Math.abs(l.y)<h;
  if(inside){c=R-rr<h-Math.abs(l.y)?new T.Vector3(l.x/(rr||1)*R,l.y,l.z/(rr||1)*R):new T.Vector3(l.x,Math.sign(l.y)*h,l.z)}
  else c=new T.Vector3(l.x*Math.min(1,R/(rr||1)),Math.max(-h,Math.min(h,l.y)),l.z*Math.min(1,R/(rr||1)))}
 else{if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;inside=b.containsPoint(l);
  if(inside){const f=[[l.x-b.min.x,'x',b.min.x],[b.max.x-l.x,'x',b.max.x],[l.y-b.min.y,'y',b.min.y],[b.max.y-l.y,'y',b.max.y],[l.z-b.min.z,'z',b.min.z],[b.max.z-l.z,'z',b.max.z]].map(([d,a,v])=>[d*Math.abs(s[a]),a,v]).sort((x,y)=>x[0]-y[0])[0];c=l.clone();c[f[1]]=f[2]}
  else c=b.clampPoint(l,new T.Vector3())}
 const d=m.localToWorld(c).distanceTo(p);return inside?r+d:r-d;
}
const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
export function collide(){
 scene.updateMatrixWorld(true);
 const solids=[];scene.traverse(m=>{if(m.isMesh&&m.userData.solid&&visible(m)){const b=new T.Box3().setFromObject(m);if(b.max.y>.05&&!['PlaneGeometry','TorusGeometry'].includes(m.geometry.type))solids.push([m,b])}});
 const out=[],who=CAST.map(p=>p.probes());
 const name=(m,b)=>{const c=b.getCenter(q),z=b.getSize(s);return`benda ${m.geometry.type.replace('Geometry','')} ukuran ${z.x.toFixed(2)}x${z.y.toFixed(2)}x${z.z.toFixed(2)} di (${c.x.toFixed(2)}, ${c.y.toFixed(2)}, ${c.z.toFixed(2)})`};
 who.forEach((P,i)=>{
  for(const a of P){
   for(const[m,b]of solids){if(b.distanceToPoint(a.p)>a.r)continue;const d=depth(m,a.p,a.r);if(d>.05)out.push([`tokoh${i+1} ${a.n} menembus ${name(m,b)}`,d])}
   if(a.n.startsWith('tangan'))for(const o of P)if(o.n=='badan'||o.n=='kepala'){const d=a.r+o.r-a.p.distanceTo(o.p);if(d>.05)out.push([`tokoh${i+1} ${a.n} menembus ${o.n} sendiri`,d])}
  }
  for(let j=i+1;j<who.length;j++)for(const a of P)for(const b of who[j]){const d=a.r+b.r-a.p.distanceTo(b.p);if(d>.06)out.push([`tokoh${i+1} ${a.n} menembus tokoh${j+1} ${b.n}`,d])}
 });
 return out;
}
