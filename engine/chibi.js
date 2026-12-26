import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const INK=0x140e10,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const mats={};const mat=(c,side=T.FrontSide)=>mats[c+'_'+side]??=new T.MeshLambertMaterial({color:c,side});
const hulls={};const hull=w=>hulls[w]??=(()=>{const m=new T.MeshBasicMaterial({color:INK,side:T.BackSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=modelViewMatrix*vec4(transformed,1.0);
 mvPosition.xyz+=normalize(normalMatrix*normal)*${w.toFixed(4)};gl_Position=projectionMatrix*mvPosition;`)};m.customProgramCacheKey=()=>'h'+w;return m})();
function add(geo,col,p,parent,line=.014,side){const m=new T.Mesh(geo,mat(col,side));m.position.set(...p);parent.add(m);if(line)m.add(new T.Mesh(geo,hull(line)));return m}
const SPH=new T.SphereGeometry(1,56,40);
const blob=(s,col,p,parent,line)=>{const m=add(SPH,col,p,parent,line);m.scale.set(...s);return m};
/* pipa lentur (lengan, kaki): satu bentuk utuh, garis tepinya tidak putus di siku/lutut */
function tube(col,parent,line=.014,N=16,R=20){
 const g=new T.BufferGeometry(),n=(N+1)*(R+1),P=new Float32Array((n+2)*3),Nm=new Float32Array((n+2)*3),I=[];
 for(let i=0;i<N;i++)for(let j=0;j<R;j++){const a=i*(R+1)+j,b=a+R+1;I.push(a,a+1,b,a+1,b+1,b)}
 for(let j=0;j<R;j++){I.push(n,j+1,j);I.push(n+1,N*(R+1)+j,N*(R+1)+j+1)}
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Nm,3));g.setIndex(I);
 const m=add(g,col,[0,0,0],parent,line);m.frustumCulled=false;m.children[0]&&(m.children[0].frustumCulled=false);
 m.set=(a,b,c,r0,r1)=>{const curve=new T.QuadraticBezierCurve3(a,b,c);let nx=V(1,0,0);
  for(let i=0;i<=N;i++){const u=i/N,o=curve.getPoint(u),tg=curve.getTangent(u).normalize(),r=r0+(r1-r0)*u;
   nx.addScaledVector(tg,-nx.dot(tg)).normalize();const by=tg.clone().cross(nx);
   for(let j=0;j<=R;j++){const q=j/R*Math.PI*2,d=nx.clone().multiplyScalar(Math.cos(q)).addScaledVector(by,Math.sin(q)),k=(i*(R+1)+j)*3;
    P.set([o.x+d.x*r,o.y+d.y*r,o.z+d.z*r],k);Nm.set([d.x,d.y,d.z],k)}
   if(i==0){P.set(o.toArray(),n*3);Nm.set(tg.clone().negate().toArray(),n*3)}if(i==N){P.set(o.toArray(),(n+1)*3);Nm.set(tg.toArray(),(n+1)*3)}}
  g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true};
 return m;
}
/* ---------- rambut: gumpalan empuk yang mengikuti bentuk kepala ---------- */
const HC=V(0,1.685,-.015),HR=V(.392,.365,.372);
function clump(parent,col,az,el,w,len,th,sweep=0,out=0){
 const a=az*Math.PI/180,e=el*Math.PI/180;
 const p=V(HR.x*Math.cos(e)*Math.sin(a),HR.y*Math.sin(e),HR.z*Math.cos(e)*Math.cos(a));
 const n=V(p.x/HR.x**2,p.y/HR.y**2,p.z/HR.z**2).normalize();
 let d=V(Math.sin(e)*Math.sin(a),-Math.cos(e),Math.sin(e)*Math.cos(a));d.addScaledVector(n,-d.dot(n)).normalize().applyAxisAngle(n,sweep*Math.PI/180);
 const s=d.clone().cross(n).normalize();
 const m=add(SPH,col,p.add(HC).addScaledVector(n,out).toArray(),parent,.009);
 m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(s,d,n));m.scale.set(w,len,th);return m;
}
function hairdo(style,head,col){
 const cap=(r,th,tilt)=>{const m=add(new T.SphereGeometry(1,36,24,0,Math.PI*2,0,th),col,HC.toArray(),head,.012,T.DoubleSide);m.scale.set(HR.x*r,HR.y*r,HR.z*r);m.rotation.x=tilt;return m};
 const c=(...a)=>clump(head,col,...a);
 const around=(el,list,w,len,th,sw=0,out=0)=>list.forEach((az,i)=>c(az,el+(i%2?3:-3),w,len,th,sw,out));
 if(style=='hijab'){
  add(new T.SphereGeometry(1,40,26,0,Math.PI*2,0,1.85),col,HC.toArray(),head,.014,T.DoubleSide).scale.set(.43,.41,.41);head.children.at(-1).rotation.x=-.85;
  const r=add(new T.TorusGeometry(.318,.04,14,48),col,[0,1.645,.212],head,.008);r.scale.set(1,1.04,1);
  const d=add(new T.LatheGeometry([[0,1.16],[.34,1.17],[.3,1.3],[.2,1.4],[0,1.42]].map(p=>new T.Vector2(...p)),36),col,[0,0,-.02],head);d.scale.z=.78;return;
 }
 if(style=='bald'){around(10,[120,150,180,210,240],.1,.08,.05);return}
 cap(1.0,1.38,-.66);
 around(62,[0,72,144,216,288],.14,.17,.075,18);
 around(40,[-30,0,30],.1,.13,.06,style=='side'?-35:8,.008);
 around(34,[-60,60,90,-90,125,-125,160,-160],.11,.14,.06);
 around(6,[-95,95,-125,125,-155,155,180],.1,.12,.055);
 if(style=='long'){for(const s of[-1,1]){const h=blob([.1,.34,.12],col,[s*.33,1.47,-.03],head,.012);h.rotation.z=s*.1}blob([.34,.38,.17],col,[0,1.47,-.2],head,.012)}
 if(style=='bob'){for(const s of[-1,1])blob([.11,.22,.16],col,[s*.32,1.55,-.04],head,.012);blob([.33,.27,.18],col,[0,1.57,-.18],head,.012)}
 if(style=='bun'){blob([.17,.16,.17],col,[0,2.02,-.2],head,.012)}
}
/* ---------- tokoh ---------- */
/* Tokoh utama netral. Boleh disesuaikan lewat hero({...}). */
export const HERO={skin:'#e9b184',hair:'#33241f',hairStyle:'side',outfit:'shirt',top:'#7d8794',inner:'#f1ede4',pants:'#3f434c',shoes:'#d9d9d6',button:'#f4efe4',hero:true,scale:1,acc:[]};
const BASE={skin:'#e9b184',hair:'#241a18',hairStyle:'side',top:'#8c4a5a',inner:'#f1ede4',pants:'#3f3a3a',shoes:'#4a4f5a',button:'#f4efe4',outfit:'shirt',scale:1,acc:[]};
export function chibi(scene,look={}){
 const k={...BASE,...look},has=a=>(k.acc||[]).includes(a),root=new T.Group();scene.add(root);
 if(look.shirt&&!look.top)k.top=look.shirt;
 if(!k.pocket||(look.top&&!look.pocket))k.pocket=new T.Color(k.top).multiplyScalar(.72).getStyle();
 if(!look.hairStyle){const h=['hijab','bald','bun','bob'].find(has);if(h)k.hairStyle=h;else if(has('longhair')||has('backhair'))k.hairStyle='long';else if(has('cap'))k.hairStyle='cap'}
 const legs=[-1,1].map(s=>({s,t:tube(k.pants,root),shoe:new T.Group()}));
 legs.forEach(l=>{root.add(l.shoe);
  blob([.115,.082,.165],k.shoes,[0,.082,.035],l.shoe);
  add(new T.CylinderGeometry(1,1,1,28),'#f7f5f2',[0,.033,.035],l.shoe,.012).scale.set(.12,.05,.172);
 });
 const body=new T.Group();root.add(body);
 const lathe=(pts,col,phi=0,len=Math.PI*2,line=.014,m=1)=>{const o=add(new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r*m,y)),48,phi,len),col,[0,0,0],body,line,T.DoubleSide);o.scale.z=.7;return o};
 lathe([[0,.62],[.228,.64],[.235,.74],[.2,.8]],k.pants);
 const TOR=[[.268,.69],[.264,.82],[.248,1.0],[.232,1.14],[.19,1.25],[.11,1.315],[.07,1.33]];
 const rAt=y=>{for(let i=1;i<TOR.length;i++)if(y<=TOR[i][1]){const[a,ya]=TOR[i-1],[b,yb]=TOR[i];return a+(b-a)*(y-ya)/(yb-ya)}return TOR.at(-1)[0]};
 const onT=(phi,y,off=0)=>[Math.sin(phi)*(rAt(y)+off),y,Math.cos(phi)*(rAt(y)+off)*.7];
 if(k.outfit=='jacket'){
  lathe(TOR,k.inner,0,Math.PI*2,0,.965);
  lathe(TOR,k.top,.42,Math.PI*2-.84);
  /* kerah */
  for(const s of[-1,1]){const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(s*.085,-.015);sh.lineTo(s*.05,-.175);sh.lineTo(-s*.005,-.09);sh.closePath();
   const c=add(new T.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:3}),new T.Color(k.top).multiplyScalar(1.22).getStyle(),[s*.062,1.3,.142],body,0);c.rotation.set(-.3,s*.34,0)}
  for(const y of[1.06,.96,.86,.76]){const p=onT(-.54,y,.008);blob([.022,.022,.012],k.button,p,body,.005).rotation.y=-.54}
  const pk=add(new RoundedBoxGeometry(.085,.09,.02,3,.009),k.pocket||'#15534a',onT(.66,1.04,0),body,.005);pk.rotation.y=.82;
 }else{
  lathe(k.outfit=='dress'?[[.34,.42],[.3,.6],[.245,.85],[.22,1.05],[.225,1.15],[.19,1.25],[.11,1.315],[0,1.33]]:TOR,k.top);
 }
 const front=(w,h,col,y,off=.012,line=.006)=>add(new RoundedBoxGeometry(w,h,.016,2,.007),col,[0,y,rAt(y)*.7+off],body,line);
 if(has('apron'))front(.27,.4,k.apron||'#1f6b45',.9,.016,.01);
 if(has('stripe'))front(.06,.45,'#c8202e',1.0,.008,0);
 if(has('tie')){front(.06,.34,'#8a1a28',1.05,.016);for(const s of[-1,1]){const c=front(.08,.11,'#f4f1ee',1.23,.014);c.position.x=s*.055;c.rotation.z=s*.55}}
 if(has('chain')){const c=add(new T.TorusGeometry(.12,.02,10,32,Math.PI),'#eeb21c',[0,1.26,.14],body,.006);c.rotation.set(-.35,0,Math.PI)}
 add(new T.CylinderGeometry(.078,.085,.12,24),k.skin,[0,1.33,0],body,.01);
 /* lengan */
 const mitten=(s)=>{const h=new T.Group(),open=new T.Group(),grip=new T.Group();h.add(open,grip);body.add(h);
  blob([.072,.085,.07],k.skin,[0,-.052,0],open,.013);
  blob([.07,.068,.062],k.skin,[0,0,.084],grip,.012);
  return{h,open,grip}};
 const arms=[-1,1].map(s=>({s,t:tube(k.top,body),cuff:tube(k.top,body,.011,2),hand:mitten(s),wrist:tube(k.skin,body,.009,4),band:has('watch')?add(new T.TorusGeometry(.062,.014,8,24),'#2a2a30',[0,0,0],body,.004):null}));
 /* ---------- benda di tangan: benda + jari dibuat satu paket, jadi selalu menempel dan tidak tembus ---------- */
 const bar=(a,b,r,col,g,line=.006)=>{const A=V(...a),B=V(...b),d=B.clone().sub(A),m=add(new T.CapsuleGeometry(r,d.length(),5,12),col,A.clone().addScaledVector(d,.5).toArray(),g,line);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m};
 const slab=(g,w,h,dp,col,line=.008)=>add(new RoundedBoxGeometry(w,h,dp,2,Math.min(.014,dp/2.2)),col,[0,0,0],g,line);
 /* TANPA JARI: tangan bulat polos yang menempel di permukaan benda, tidak menembus */
 const paw=(g,p,rad)=>blob(rad,k.skin,p,g,.012);
 const sideHand=(g,s,w,h,dp)=>{const x=s*(w/2+.05),y=Math.max(-h/2+.045,-.07);
  paw(g,[x,y,.006],[.052,.064,.052]);return{s,wrist:[x+s*.04,y-.04,0]}};
 const flatHold=(w,h,dp,col,hands,reach,deco)=>g=>{slab(g,w,h,dp,col);deco&&deco(g,w,h,dp);return hands.map(s=>sideHand(g,s,w,h,dp))};
 const HOLD={
  hp:{at:[.07,1.05,.36],rx:.35,build:flatHold(.15,.27,.035,'#26242c',[1],.11,g=>{add(new T.PlaneGeometry(.128,.235),'#bfe6ff',[0,0,-.019],g,0).rotation.y=Math.PI;blob([.012,.012,.006],'#55525c',[-.035,.095,.019],g,0)})},
  hp2:{at:[0,1.05,.37],rx:.35,build:flatHold(.16,.29,.035,'#26242c',[-1,1],.07,g=>{add(new T.PlaneGeometry(.138,.255),'#bfe6ff',[0,0,-.019],g,0).rotation.y=Math.PI})},
  buku:{at:[0,1.03,.38],rx:.55,build:flatHold(.36,.27,.05,'#3f6fa8',[-1,1],.06,g=>slab(g,.33,.245,.052,'#f4efe2',.003).position.set(.012,0,0))},
  kertas:{at:[0,1.05,.37],rx:.45,build:flatHold(.27,.34,.012,'#fbf7ee',[-1,1],.06)},
  /* nampan berisi mangkuk bubur dan botol obat: jempol di atas, jari di bawah */
  nampan:{at:[0,.93,.43],rx:0,build:g=>{slab(g,.44,.035,.27,'#a9602c');
    add(new T.CylinderGeometry(.11,.075,.085,28),'#f4efe6',[-.07,.06,0],g,.008);blob([.098,.028,.098],'#f6e7b8',[-.07,.102,0],g,.004);blob([.018,.014,.018],'#5b8a30',[-.085,.132,.02],g,0);
    add(new T.CylinderGeometry(.038,.038,.11,20),'#e8a321',[.11,.073,.01],g,.007);add(new T.CylinderGeometry(.027,.027,.03,20),'#ffffff',[.11,.143,.01],g,.005);
    return[-1,1].map(s=>{paw(g,[s*.19,-.07,0],[.056,.053,.06]);return{s,wrist:[s*.255,-.088,-.025]}})}},
  /* mangkuk saja, ditopang dua tangan */
  mangkuk:{at:[0,1.0,.4],rx:0,build:g=>{add(new T.CylinderGeometry(.14,.09,.11,32),'#f4efe6',[0,0,0],g,.009);blob([.126,.034,.126],'#f6e7b8',[0,.052,0],g,.004);
    return[-1,1].map(s=>{paw(g,[s*.173,-.015,0],[.052,.06,.056]);return{s,wrist:[s*.215,-.052,-.01]}})}},
  /* gelas di tangan kanan */
  gelas:{at:[.17,1.02,.34],rx:0,build:g=>{add(new T.CylinderGeometry(.055,.046,.14,28),'#f4efe6',[0,0,0],g,.008);add(new T.CylinderGeometry(.045,.045,.006,24),'#4a2a18',[0,.072,0],g,0);
    paw(g,[.102,-.012,0],[.052,.062,.052]);return[{s:1,wrist:[.14,-.048,-.01]}]}}};
 const held={};let it=null;
 const getHeld=name=>held[name]??=(()=>{const def=HOLD[name];if(!def)throw new Error('hold tidak dikenal: '+name+' (pilihan: '+Object.keys(HOLD).join(', ')+')');
  const g=new T.Group();body.add(g);const hands=def.build(g);return{g,hands,def}})();
 /* kepala */
 const neck=new T.Group();neck.position.y=1.34;body.add(neck);
 const skull=new T.Group();skull.position.y=1.652-1.34;neck.add(skull);const head=new T.Group();head.position.y=-1.652;skull.add(head);
 blob([.362,.352,.34],k.skin,[0,1.652,0],head,.015);
 if(k.hairStyle!='hijab')for(const s of[-1,1])blob([.05,.065,.04],k.skin,[s*.352,1.6,-.02],head,.01);
 hairdo(k.hairStyle,head,k.hairStyle=='hijab'?(k.hijab||new T.Color(k.top).multiplyScalar(.7).getStyle()):k.hair);
 if(k.hairStyle=='cap'){const c=k.capColor||k.pants;const m=add(new T.SphereGeometry(1,36,20,0,Math.PI*2,0,1.35),c,[0,1.72,-.015],head,.012,T.DoubleSide);m.scale.set(.415,.39,.4);m.rotation.x=-.22;blob([.2,.022,.15],c,[0,1.8,.38],head,.01)}
 if(has('quiff'))blob([.2,.11,.15],k.hair,[.04,2.05,.1],head,.01);
 if(has('earring'))blob([.028,.028,.028],'#8fd0d6',[.37,1.53,.0],head,.005);
 const fz=(x,y,o=0)=>.34*Math.sqrt(Math.max(0,1-(x/.362)**2-((y-1.652)/.352)**2))+o;
 const face=(x,y,o=0)=>{const g=new T.Group();g.position.set(x,y,fz(x,y,o));g.rotation.set((1.652-y)*1.7,Math.asin(x/.362)*.9,0);head.add(g);return g};
 const eyes=[-1,1].map(s=>{const g=face(s*.122,1.608,.004);
  const dot=new T.Group(),arc=new T.Group();g.add(dot,arc);
  blob([.036,.052,.014],'#150f10',[0,0,0],dot,0);
  const gl=new T.Mesh(SPH,new T.MeshBasicMaterial({color:0xffffff}));gl.position.set(.01,.018,.014);gl.scale.setScalar(.0085);if(k.hero)dot.add(gl);
  const a=add(new T.TorusGeometry(.042,.0115,8,24,Math.PI),'#150f10',[0,-.014,.006],arc,0);for(const e of[-1,1])blob([.0115,.0115,.0115],'#150f10',[e*.042,-.014,.006],arc,0);
  return{g,dot,arc}});
 const brows=[-1,1].map(s=>{const g=face(s*.124,1.69,.02),m=add(new T.CapsuleGeometry(.0105,.064,4,8),has('greybrows')?'#b8aaa0':'#2a1d1c',[0,0,0],g,0);m.rotation.z=Math.PI/2;return{g,s}});
 const mouth=face(0,1.49,.008);
 const smile=new T.Group(),frown=new T.Group(),open=new T.Group();mouth.add(smile,frown,open);
 const arcm=(g,up)=>{const a=add(new T.TorusGeometry(.058,.01,8,24,2.2),'#2a1214',[0,up*.047,0],g,0);a.rotation.z=up>0?-Math.PI/2-1.1:Math.PI/2-1.1;for(const e of[-1,1])blob([.01,.01,.01],'#2a1214',[e*.0517,up*.047-up*.0263,0],g,0)};
 arcm(smile,1);arcm(frown,-1);
 const D=new T.Shape();D.moveTo(-.066,.02);D.quadraticCurveTo(0,.032,.066,.02);D.bezierCurveTo(.07,-.07,-.07,-.07,-.066,.02);
 add(new T.ShapeGeometry(D,24),'#3a1418',[0,.008,.006],open,0,T.DoubleSide);
 blob([.036,.017,.006],'#e2625f',[0,-.026,.01],open,0);
 if(has('blush'))for(const s of[-1,1])blob([.04,.022,.01],'#ee8f86',[0,0,0],face(s*.21,1.54,.002),0);
 if(has('glasses'))for(const s of[-1,1]){add(new T.TorusGeometry(.082,.01,8,32),'#2a2426',[0,0,.022],face(s*.125,1.608,.01),0)}
 if(has('mustache'))for(const s of[-1,1]){const m=blob([.055,.02,.02],k.hair,[0,0,0],face(s*.047,1.522,.015),.005)}
 if(has('goatee'))blob([.09,.055,.04],k.hair,[0,0,0],face(0,1.39,-.012),.005);
 if(has('shades'))for(const s of[-1,1])add(new RoundedBoxGeometry(.15,.08,.03,3,.02),'#141112',[0,0,.03],face(s*.122,1.61,.012),.006);
 const sweat=blob([.04,.07,.035],'#9ed4e0',[.29,1.79,.27],head,.007);
 const joy=new T.Group();head.add(joy);for(const[x,y,a]of[[.52,1.9,.75],[.56,1.8,1.3]]){const m=add(new T.CapsuleGeometry(.016,.07,4,8),'#ffffff',[x,y,.1],joy,.008);m.rotation.z=-a}
 
 return{root,body,head:skull,k,probes(){
   if(!root.visible||!head.parent||!body.children.some(c=>c.visible&&c.type=='Group'))return[];
   const out=[],S=k.scale||1,w=(n,v,r,obj=body)=>out.push({n,p:obj.localToWorld(v.clone()),r:r*S});
   w('kepala',V(0,1.66,0),.33,head);for(const[y,r]of[[.82,.15],[1.0,.14],[1.14,.13]])w('badan',V(0,y,0),r);
   for(const a of arms){const h=it&&it.g.visible&&it.hands.find(q=>q.s==a.s);if(!h&&!a.hand.grip.visible){w('tangan '+(a.s>0?'kanan':'kiri'),a.hand.h.position.clone().add(V(0,-.052,0).applyQuaternion(a.hand.h.quaternion)),.06)}}
   for(const l of legs){const c=l.curve;if(c){w('paha',c.getPoint(.25),.085,root);w('lutut',c.getPoint(.5),.085,root);w('betis',c.getPoint(.75),.09,root)}w('sepatu',l.shoe.position.clone().add(V(0,.085,.04)),.07,root)}
   if(it&&it.g.visible)w('benda dipegang',it.g.position,.07);
   return out},
  pose(t,o){
   root.visible=o.v!==false;root.position.set(...o.p);root.scale.setScalar(k.scale||1);root.rotation.y=o.ry||0;
   const ph=o.phase??t*8,sw=o.walk?Math.sin(ph):0,talk=o.talk||0,m=o.mood||'calm';
   const sit=o.sit?(typeof o.sit=='number'?o.sit:.42)/(k.scale||1):0,edge=(o.edge??.25)/(k.scale||1);
   body.position.y=sit?sit-.62:Math.sin(t*2.3+o.p[0]*3)*.007+(o.walk?Math.abs(Math.cos(ph))*.035:0);
   /* condong berputar di pinggul, bukan di lantai */
   const lean=o.walk?.06:(o.lean||0),hipY=.66+body.position.y;body.rotation.set(lean,o.walk?sw*.08:0,0);body.position.z=-hipY*Math.sin(lean)*.9;body.position.y+=.66*(1-Math.cos(lean));
   legs.forEach(l=>{const x=l.s*.132,z=sw*l.s*.27,lift=o.walk?Math.max(0,Math.cos(ph)*l.s)*.13:0;
    const kz=Math.max(.4,edge+.15),H=V(x*.95,sit?sit+.115:.72+body.position.y,0),F=sit?V(x*1.05,.125,kz+.03):V(x*1.08,.125+lift+(o.walk?Math.abs(z)*.05:0),z),Kn=sit?V(x,sit+.115,kz):V(x,.44+lift*.7,z*.5+lift*.75);
    const C=sit?V(x,sit+.14,kz+.1):Kn.clone().multiplyScalar(2).addScaledVector(H.clone().add(F),-.5);
    l.curve=new T.QuadraticBezierCurve3(H,C,F);l.t.set(H,C,F,.115,.124);l.shoe.position.set(F.x,F.y-.125,F.z);l.shoe.rotation.x=o.walk?(lift?lift*1.8:-Math.max(0,z)*.9):0;if(l.shoe.rotation.x<0)l.shoe.position.y+=.02});
   neck.rotation.set((talk>0?Math.sin(t*5)*.03:0)+(o.nod||0),(o.turn||0)+Math.sin(t*.9+o.p[0])*.03,Math.sin(t*1.3+o.p[0])*.02);
   const keep=new Set();if(o.armOnly)arms.forEach(a=>{if(a.s<0?o.gripL:o.gripR)[a.t,a.cuff,a.hand.h,a.wrist].forEach(x=>keep.add(x))});
   root.children.forEach(c=>{if(c!==body)c.visible=!o.armOnly});body.children.forEach(c=>c.visible=!o.armOnly||keep.has(c));
   root.updateWorldMatrix(true,true);const bq=body.getWorldQuaternion(new T.Quaternion()).invert();
   for(const n in held)held[n].g.visible=false;
   it=null;if(o.hold){it=getHeld(o.hold);it.g.visible=!o.armOnly;it.g.position.set(...(o.holdAt||it.def.at));it.g.rotation.set(it.def.rx,0,0)}
   /* dorong titik tangan keluar dari badan dan kepala */
   const clear=p=>{if(p.y>.62&&p.y<1.33){const r=rAt(Math.max(.69,p.y)),ex=p.x/(r+.085),ez=p.z/(r*.7+.085),q=Math.hypot(ex,ez);if(q<1){if(q<.05)p.z=r*.7+.085;else{p.x/=q;p.z/=q}}}
    const hx=p.x/.45,hy=(p.y-1.66)/.44,hz=p.z/.44,qh=Math.hypot(hx,hy,hz);if(qh<1&&qh>.01){p.x/=qh;p.y=1.66+(p.y-1.66)/qh;p.z/=qh}return p};
   arms.forEach(a=>{
    const grip=a.s<0?o.gripL:o.gripR,S=V(a.s*.165,1.185,0),hh=!grip&&it&&it.hands.find(h=>h.s==a.s);let H,Q=null;
    if(grip){grip.updateWorldMatrix(true,false);const gp=body.worldToLocal(grip.getWorldPosition(V())),gq=bq.clone().multiply(grip.getWorldQuaternion(new T.Quaternion()));
     const w0=gp.clone().add(V(0,-.02,.09).applyQuaternion(gq));H=w0.clone().add(S.clone().sub(w0).setLength(.17));Q=gq;a.hand.h.position.copy(gp)}
    else if(hh){it.g.updateMatrix();H=V(...hh.wrist).applyMatrix4(it.g.matrix)}
    else{const h=(a.s<0?o.hl:o.hr);H=clear(h?V(...h):V(a.s*(o.walk?.34:.345),.8+(o.walk?Math.abs(sw)*.05:0),o.walk?-sw*a.s*.25:.02));a.hand.h.position.copy(H)}
    const d=H.clone().sub(S),len=Math.max(d.length(),.001),half=Math.max(.235,len/2),dir=d.clone().divideScalar(len);
    const up=!grip&&H.y>S.y-.12,hint=up?V(a.s*.35,-1,.15):V(a.s*.5,-.3,-.85);hint.addScaledVector(dir,-hint.dot(dir)).normalize();
    const E=S.clone().addScaledVector(dir,len/2).addScaledVector(hint,Math.sqrt(Math.max(0,half*half-len*len/4))*(hh?.35:o.walk||grip||o.hl||o.hr?.7:.25));
    const C=E.clone().multiplyScalar(2).addScaledVector(S.clone().add(H),-.5);
    const curve=new T.QuadraticBezierCurve3(S,C,H),end=curve.getPoint(.97),tg=curve.getTangent(.97).normalize();
    a.t.set(S,C,end,.058,grip||hh?.056:.079);
    const c0=end.clone().addScaledVector(tg,-.065),c1=end.clone().addScaledVector(tg,.008);a.cuff.set(c0,c0.clone().lerp(c1,.5),c1,grip||hh?.062:.09,grip||hh?.06:.088);
    if(a.band){a.band.visible=!o.armOnly&&!grip;a.band.position.copy(end).addScaledVector(tg,.02);a.band.quaternion.setFromUnitVectors(V(0,0,1),tg)}
    a.wrist.visible=!!grip;
    if(grip){const w=a.hand.h.position.clone().add(V(a.s*.015,-.015,.085).applyQuaternion(Q));a.wrist.set(end.clone().addScaledVector(tg,-.02),end.clone().lerp(w,.5),w,.045,.045)}
    a.hand.open.visible=!grip&&!hh;a.hand.grip.visible=!!grip;
    if(hh){a.wrist.visible=false;a.band&&(a.band.visible=false)}
    if(Q)a.hand.h.quaternion.copy(Q);else a.hand.h.quaternion.setFromUnitVectors(V(0,-1,0),tg)});
   const closed=m=='happy'||m=='joy',blink=((t+o.p[0]*.7)%3.4)<.11;
   eyes.forEach(e=>{e.dot.visible=!closed;e.arc.visible=closed;e.dot.scale.set(m=='shock'?1.2:1,blink?.12:m=='shock'?1.2:1,1);e.dot.position.x=(o.look||0)*.02});
   brows.forEach(b=>{const s=b.s;const em=['angry','worry','shock','smirk','sad'].includes(m);b.g.visible=k.hero||em;
    b.g.rotation.z=({angry:s*.45,smirk:s>0?.25:-.05,worry:-s*.3,sad:-s*.35,shock:-s*.1}[m]??s*-.06)});
   open.visible=talk>.1||m=='shock'||m=='joy';open.scale.set(.85+talk*.3,m=='joy'&&talk<=.1?1:.45+talk*.75,1);
   smile.visible=!open.visible&&['calm','happy','smirk'].includes(m);frown.visible=!open.visible&&!smile.visible;
   joy.visible=m=='joy';sweat.visible=!!o.sweat;
  }};
}
