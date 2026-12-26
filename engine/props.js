import * as T from 'three';
/* Pustaka benda OPSIONAL. place('sofa', x, z, {c:'#...', putar:0, skala:1}) */
import {attach,into,mesh,box,ball,cyl,label,sign} from './toolkit.js';
const flat=(w,d,c,y,z,x=0)=>{const m=mesh(new T.PlaneGeometry(w,d),c,[x,y,z],undefined,false);m.rotation.x=-Math.PI/2;return m};
const text=(s,w,h,p,bg='#fff8e8',fg='#a3033a')=>label(w,h,sign(String(s),bg,fg,fg,.6),p);
/* ---------- benda: (o) digambar di titik asal, menghadap +z ---------- */
export const PROPS={
 pintu:o=>{box(1.15,2.55,.08,o.c||'#8a5a32',[0,1.27,0]);box(.9,.9,.04,'#9c6a3c',[0,1.8,.05]);box(.9,.9,.04,'#9c6a3c',[0,.68,.05]);ball(.06,'#e0b33a',[.38,1.25,.1])},
 jendela:o=>{box(1.5,1.2,.08,'#f1e8d8',[0,2.2,0]);box(1.32,1.02,.04,o.c||'#9fd0ee',[0,2.2,.05],undefined,false);box(.06,1.02,.03,'#f1e8d8',[0,2.2,.09],undefined,false);box(1.32,.06,.03,'#f1e8d8',[0,2.2,.09],undefined,false)},
 meja:o=>{box(1.7,.09,.75,o.c||'#a9602c',[0,.88,0]);for(const x of[-.75,.75])for(const z of[-.3,.3])box(.09,.86,.09,'#5e3219',[x,.43,z])},
 kursi:o=>{const c=o.c||'#7a4a28';box(.6,.09,.55,c,[0,.5,0]);box(.6,.7,.08,c,[0,.9,-.26]);for(const x of[-.25,.25])for(const z of[-.22,.22])box(.07,.48,.07,c,[x,.24,z])},
 bangku:o=>{box(2.2,.1,.6,o.c||'#8a5a32',[0,.5,0]);for(const x of[-.95,.95])box(.1,.48,.5,'#4a3a30',[x,.24,0])},
 sofa:o=>{const c=o.c||'#3f7d7a';box(2.8,.45,.9,c,[0,.28,0],undefined,true,.12);box(2.8,.9,.25,c,[0,.82,-.36],undefined,true,.12);for(const s of[-1,1])box(.3,.6,.9,c,[s*1.45,.5,0],undefined,true,.12)},
 kasur:o=>{box(2.3,.4,1.3,'#8a5a32',[0,.22,0]);box(2.2,.2,1.22,'#f1eee8',[0,.52,0],undefined,true,.08);box(1.4,.08,1.26,o.c||'#5c86b8',[.4,.65,0]);box(.5,.16,.8,'#ffffff',[-.8,.68,0],undefined,true,.07);box(.12,1.1,1.3,'#6b4424',[-1.2,.55,0])},
 lemari:o=>{box(1.3,2.4,.6,o.c||'#9a6a3e',[0,1.2,0]);box(.03,2.2,.02,'#4a2e18',[0,1.2,.31],undefined,false);for(const x of[-.12,.12])ball(.045,'#e0b33a',[x,1.25,.33])},
 rak_buku:o=>{box(1.5,2.4,.35,'#7a4a28',[0,1.2,0]);for(let r=0;r<4;r++)for(let i=0;i<9;i++)box(.11,.36+((i*r)%3)*.04,.12,['#b23b3b','#2f6399','#3f7d5a','#d9a62e','#7a4a8a'][(i+r)%5],[-.6+i*.15,.45+r*.53,.2])},
 papan_tulis:o=>{box(3,1.6,.08,'#8a5a32',[0,2.3,0]);label(2.82,1.44,sign(o.text||'PELAJARAN HARI INI','#24503c','#eef4ea','#24503c',.16),[0,2.3,.06])},
 papan:o=>{const w=o.w||2.2;box(w+.08,.5,.06,'#f4efe6',[0,o.y??2.6,0]);text(o.text||'PAPAN',w,.42,[0,o.y??2.6,.04],o.c||'#a3033a','#ffffff')},
 komputer:o=>{const y=o.y??.93;box(.72,.48,.05,'#2a2a30',[0,y+.42,0]);box(.64,.4,.02,'#8fc4e8',[0,y+.42,.04],undefined,false);box(.08,.18,.06,'#2a2a30',[0,y+.09,0]);box(.34,.03,.22,'#2a2a30',[0,y+.02,.05])},
 tv:o=>{box(1.8,.55,.5,'#6b4424',[0,.3,0]);box(1.5,.9,.08,'#1d1d22',[0,1.1,0]);box(1.38,.78,.02,o.c||'#5d8fb8',[0,1.1,.05],undefined,false)},
 jam:o=>{const y=o.y??3;cyl(.3,.3,.07,'#fff8ea',[0,y,0]).rotation.x=Math.PI/2;box(.03,.2,.02,'#1c1412',[0,y+.09,.05],undefined,false);box(.15,.03,.02,'#1c1412',[.07,y,.05],undefined,false)},
 bingkai:o=>{const y=o.y??2.6;box(.8,.65,.05,'#d9a62e',[0,y,0]);box(.64,.5,.02,o.c||'#8fb8c8',[0,y,.04],undefined,false)},
 lampu:o=>{cyl(.012,.012,2,'#333333',[0,4.4,0]);cyl(.12,.32,.28,o.c||'#e8b33a',[0,3.3,0]);ball(.11,new T.MeshBasicMaterial({color:'#fff3b8'}),[0,3.14,0])},
 tanaman:o=>{cyl(.22,.16,.42,'#b5623a',[0,.21,0]);for(const[x,y,r]of[[0,.72,.3],[-.17,.55,.2],[.18,.58,.22],[.03,1,.2]])ball(r,o.c||'#4f7a2a',[x,y,0])},
 infus:o=>{cyl(.025,.025,2.1,'#b8bcc2',[0,1.05,0]);box(.22,.34,.1,'#cfeaf4',[0,2.05,0],undefined,true,.05)},
 kardus:o=>{box(.6,.5,.55,'#c49a5c',[0,.25,0]);box(.45,.38,.45,'#b78b4e',[.08,.69,0])},
 pohon:o=>{cyl(.12,.16,1.6,'#6b3f22',[0,.8,0]);for(const[x,y,r]of[[0,2.15,.72],[-.45,1.8,.45],[.48,1.85,.48]])ball(r,o.c||'#4f7a2a',[x,y,0])},
 semak:o=>{for(const[x,r]of[[-.35,.28],[0,.4],[.38,.3]])ball(r,o.c||'#5b8a30',[x,r*.7,0])},
 gedung:o=>{const w=o.w||2.6,h=o.h||5,c=o.c||'#d3a56e';box(w,h,1.4,c,[0,h/2,0]);box(w+.22,.2,1.6,'#6e3326',[0,h+.08,0]);for(let y=1;y<h-.5;y+=.95)for(let i=0;i<3;i++)box(.45,.55,.05,'#86a39a',[(i-1)*w*.29,y,.72])},
 rumah:o=>{const c=o.c||'#e3c48f';box(2.6,2,1.6,c,[0,1,0]);const r=mesh(new T.ConeGeometry(2.15,1.15,4),o.atap||'#a8452f',[0,2.55,0]);r.rotation.y=Math.PI/4;r.scale.z=.65;box(.6,1.2,.05,'#7a4a28',[0,.6,.82]);for(const x of[-.85,.85])box(.55,.55,.05,'#86a39a',[x,1.15,.82])},
 pagar:o=>{for(let i=-6;i<=6;i++)box(.1,.9,.06,o.c||'#e8e0d0',[i*.34,.45,0]);box(4.3,.09,.05,o.c||'#e8e0d0',[0,.65,-.05])},
 gunung:o=>{const h=o.h||6;mesh(new T.ConeGeometry(h*.95,h,32),o.c||'#5f8a78',[0,h/2,0]);mesh(new T.ConeGeometry(h*.19,h*.2,32),'#eef2f2',[0,h*.91,0])},
 mobil:o=>{const c=o.c||'#c8303a';box(2.5,.6,1.2,c,[0,.65,0],undefined,true,.15);box(1.4,.55,1.1,c,[-.15,1.2,0],undefined,true,.18);for(const x of[-.48,.2])box(.55,.36,.04,'#bfe3f2',[x,1.22,.57]);for(const x of[-.8,.8])cyl(.32,.32,1.3,'#1d1412',[x,.34,0]).rotation.x=Math.PI/2;if(o.text)text(o.text,1.1,.28,[0,.66,.62])},
 truk:o=>{box(1.5,1.35,1.2,o.c||'#e29a14',[-1.1,1.15,0]);box(.75,.5,.05,'#86a39a',[-1.25,1.45,.62]);box(2.5,1.75,1.3,'#55504e',[.95,1.35,0]);if(o.text)text(o.text,1.9,.65,[.95,1.4,.67]);for(const x of[-1.1,.4,1.7])cyl(.45,.45,1.5,'#1d1412',[x,.45,0]).rotation.x=Math.PI/2},
 motor:o=>{for(const x of[-.55,.55])mesh(new T.TorusGeometry(.27,.09,10,28),'#1d1412',[x,.36,0]);box(.9,.3,.32,o.c||'#2f6fd0',[0,.62,0],undefined,true,.12);box(.55,.11,.3,'#222222',[-.2,.83,0]);cyl(.035,.035,.75,'#b8bcc2',[.5,.8,0]).rotation.z=.3;box(.07,.07,.55,'#222222',[.38,1.17,0])},
 meja_dagang:o=>{box(2.2,.09,.7,'#a9602c',[0,.95,0]);box(2.08,.62,.05,o.c||'#247a42',[0,.62,.33]);for(const x of[-1,1])box(.09,.93,.09,'#5e3219',[x,.46,0]);if(o.text)text(o.text,1.3,.34,[0,.63,.38],'#fdf0c4');for(let i=-3;i<=3;i++)ball(.13,['#d9442f','#e8a321','#5b8a30'][(i+3)%3],[i*.28,1.08,0])},
 kotak:o=>box(...(o.s||[.5,.5,.5]),o.c||'#c49a5c',[0,o.y??.25,0]),
 silinder:o=>{const[r,h]=o.s||[.2,.5];cyl(r,r,h,o.c||'#b8bcc2',[0,o.y??h/2,0])},
 bola:o=>ball(o.s?.[0]||.25,o.c||'#d9a62e',[0,o.y??.25,0]),
 tulisan:o=>text(o.text||'',...(o.s||[1.6,.4]),[0,o.y??2,0],o.c||'#fff8e8')};
export function place(name,x=0,z=-1.6,o={}){const p=new T.Group();p.position.set(x,0,z);p.rotation.y=(o.putar||0)*Math.PI/180;p.scale.setScalar(o.skala||1);into(p,()=>PROPS[name](o));attach(p);return p}
