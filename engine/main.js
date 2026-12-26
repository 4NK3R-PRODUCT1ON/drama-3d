import * as T from 'three';
import * as kit from './toolkit.js';
import * as props from './props.js';
import makeStory from './scene.js';
import {collide} from './check.js';
const {scene}=kit,FPS=30,L=DATA.lines,D=DATA.dur;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,ez=t=>{t=cl(t);return t*t*(3-2*t)},ramp=(t,a,b)=>ez((t-a)/(b-a));
const K=DATA.scale,cv=document.getElementById('c');cv.width=1080*K;cv.height=1920*K;const g=cv.getContext('2d');
const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});gl.setSize(1080*K,1920*K,false);
const cam=new T.PerspectiveCamera(30,9/16,.1,200);
const hemi=new T.HemisphereLight(0xfff6ea,0xb89a8a,2.05),sun=new T.DirectionalLight(0xfff0d8,1.15);sun.position.set(-4,8,7);scene.add(hemi,sun);
const TIMES={pagi:['#5fa8e6','#cfeaf8','#e8d9b8',1],siang:['#4b9be0','#bfe2f8','#efe6c8',1.08],sore:['#6a6ab0','#f4a86a','#f8d08a',.9],malam:['#0c1638','#26386a','#4a5284',.62]};
const SKY={};
function sky(name){const s=TIMES[name]||TIMES.pagi;if(!SKY[name]){const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(0,s[0]);gr.addColorStop(.62,s[1]);gr.addColorStop(1,s[2]);x.fillStyle=gr;x.fillRect(0,0,4,256);SKY[name]=new T.CanvasTexture(c);SKY[name].colorSpace=T.SRGBColorSpace}scene.background=SKY[name];hemi.intensity=2.1*s[3];sun.intensity=1.15*s[3]}

const lineAt=t=>{let i=0;while(i<L.length-1&&t>=(L[i].end+L[i+1].start)/2)i++;return i};
/* cut(i) = waktu pindah ke baris i */
const cut=i=>i<=0?0:i>=L.length?D:(L[i-1].end+L[i].start)/2;
const story=await makeStory({T,...kit,...props,lines:L,dur:D,cut,cl,lerp,ramp});
const SHOTS=[...story.shots].sort((a,b)=>a.at-b.at);
function view(t){
 let n=0;while(n+1<SHOTS.length&&t>=SHOTS[n+1].at)n++;
 const s=SHOTS[n],end=n+1<SHOTS.length?SHOTS[n+1].at:D,[h0,h1]=[].concat(s.h??3,s.h??3),h=lerp(h0,Array.isArray(s.h)?s.h[1]:h0*.93,ez((t-s.at)/(end-s.at)));
 const f=typeof s.focus=='function'?s.focus(t):s.focus,d=h/(2*Math.tan(Math.PI/12)),ty=f[1]-(.5-(s.y??.4))*h,yaw=s.yaw||0;
 cam.position.set(f[0]+Math.sin(yaw)*d,Math.max(.25,ty+(s.lift??.1)*(h/3)),f[2]+Math.cos(yaw)*d);cam.lookAt(f[0],ty,f[2]);
 sky(s.time||'pagi');
 return{shot:s,index:n};
}
/* ---------- overlay ---------- */
function txt(s,x,y,size,col,font='I',al='center'){g.font=`${size}px ${font}`;g.textAlign=al;g.textBaseline='middle';g.fillStyle=col;g.fillText(s,x,y)}
const rr=(x,y,w,h,r,fill,stroke,lw=3)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}};
const CAPS=[];{let c=[];const W=DATA.words;W.forEach((w,k)=>{c.push(w);if(c.length==3||/[.,?!…]$/.test(w.w)||!W[k+1]||W[k+1].line!=w.line){CAPS.push(c);c=[]}})}
const CARDS=L.filter(l=>l.card).map(l=>[l.start+.15,Math.max(l.end,l.start+2.5),l.card.label,l.card.text]);
(DATA.cards||[]).forEach(c=>CARDS.push([c.at,c.end??c.at+2.5,c.label,c.text]));
if(DATA.ending)CARDS.push([L.at(-1).end+.25,1e9,DATA.ending.label,DATA.ending.text]);
function overlay(t,i){
 const th=L[i].think&&t<L[i].end+.3;
 const shade=(y0,y1,a,b)=>{const gr=g.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,a);gr.addColorStop(1,b);g.fillStyle=gr;g.fillRect(0,y0,1080,y1-y0)};
 if(th){g.fillStyle='rgba(74,38,150,.27)';g.fillRect(0,0,1080,1920);const v=g.createRadialGradient(540,850,300,540,900,1150);v.addColorStop(0,'rgba(50,20,100,0)');v.addColorStop(1,'rgba(50,20,100,.75)');g.fillStyle=v;g.fillRect(0,0,1080,1920)}
 shade(0,300,'rgba(10,20,40,.5)','rgba(10,20,40,0)');shade(1150,1920,'rgba(25,14,6,0)',th?'rgba(40,16,80,.75)':'rgba(25,14,6,.66)');
 if(DATA.title){g.font='46px N';const w=g.measureText(DATA.title).width;txt(DATA.title,66,115,46,'#f4e2ae','N','left');
  if(DATA.badge){g.font='28px IB';const bw=g.measureText(DATA.badge).width+40;rr(66+w+26,96,bw,44,8,'#c4123c');txt(DATA.badge,66+w+26+bw/2,119,28,'#fff','IB')}}
 for(const[a,b,s,m]of CARDS)if(t>=a&&t<b){const p=ramp(t,a,a+.3);g.save();g.globalAlpha=p;g.translate(540,322-(1-p)*60);g.rotate(-.028);let fs=62;g.font=fs+'px N';while(g.measureText(m).width>880){fs-=2;g.font=fs+'px N'}const w=Math.max(g.measureText(m).width+100,640);g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=30;g.shadowOffsetY=10;rr(-w/2,-92,w,184,16,'#fff8e8');g.shadowColor='transparent';rr(-w/2,-92,w,184,16,'transparent','#dca628',7);g.letterSpacing='4px';txt(s,0,-45,28,'#6d665c','IB');g.letterSpacing='0px';txt(m,0,28,fs,'#9c1238','N');g.restore()}
 let c=null;for(const x of CAPS)if(t>=x[0].s-.04)c=x;
 if(!c)return;const q=L[c[0].line];if(t>q.end+.3)return;
 const who=DATA.cast[q.who],[bg,hi]=q.think?['#6431c4','#c6a4ff']:who.colors,name=who.name+(q.think?' · DALAM HATI':''),it=q.think?'italic ':'';
 g.font='30px IB';const tw=g.measureText(name).width+44;rr(540-tw/2,1318,tw,54,9,bg,'rgba(255,255,255,.75)',3);txt(name,540,1347,30,'#fff','IB');
 let size=79;const set=()=>g.font=`${it}${size}px I`;set();const full=c.map(w=>w.w).join(' ');while(g.measureText(full).width>960){size-=2;set()}
 let x=540-g.measureText(full).width/2,cur=c[0];for(const w of c)if(t>=w.s)cur=w;
 g.textAlign='left';g.textBaseline='middle';g.lineJoin='round';
 for(const w of c){g.lineWidth=15;g.strokeStyle='#140c10';g.strokeText(w.w,x,1438);g.fillStyle=w==cur?hi:'#fff';g.fillText(w.w,x,1438);x+=g.measureText(w.w+' ').width}
}
window.renderFrame=f=>{
 const t=f/FPS,i=lineAt(t),line=L[i],v=view(t);
 const talk=id=>line.who==id&&!line.think&&t>=line.start&&t<line.end?DATA.env[Math.floor(t*FPS)]||0:0;
 story.update(t,{...v,i,line,talk});
 view(t); /* focus fungsi boleh mengikuti benda yang baru digerakkan */
 gl.render(scene,cam);g.setTransform(K,0,0,K,0,0);g.drawImage(gl.domElement,0,0,1080,1920);overlay(t,i);
 const d=Math.min(9,...SHOTS.filter(s=>s.fade).map(s=>Math.abs(t-s.at)));if(d<.25){g.fillStyle=`rgba(18,10,8,${1-d/.25})`;g.fillRect(0,0,1080,1920)}
};
window.grab=q=>cv.toDataURL('image/jpeg',q);
window.checkFrame=f=>{window.renderFrame(f);return collide()};
