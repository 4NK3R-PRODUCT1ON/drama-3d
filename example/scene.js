/* CONTOH STRUKTUR SAJA (halte malam). Untuk cerita lain, tulis ulang: latar, tokoh, kamera, akting. */
export default async function({T,box,ball,cyl,flat,label,sign,group,person,hero,walk,place,lines,dur,cut,ramp}){
 /* 1. latar: susun dari bentuk dasar */
 group(()=>{
  flat(60,40,'#5a5660');flat(60,3,'#2f2c36',0,.01,-3);
  for(const x of[-1.9,1.9])cyl(.06,.06,2.9,'#8b93a0',[x,1.45,-1.2]);
  box(4.3,.16,1.5,'#2f8a86',[0,2.95,-.9]);
  box(3.6,1.5,.08,'#3c4a66',[0,1.75,-1.3]);
  label(2.4,.42,sign('HALTE MAWAR','#fff3d0','#8a1a28','#8a1a28'),[0,2.6,-.12]);
  place('bangku',0,-.85);
  for(const x of[-3.6,3.4])place('pohon',x,-4.5,{c:'#2f5a3a'});
  cyl(.05,.07,3.4,'#3a3a44',[2.6,1.7,-.4]);ball(.2,new T.MeshBasicMaterial({color:'#ffe9a0'}),[2.6,3.5,-.4]);
  ball(.5,new T.MeshBasicMaterial({color:'#fff4c4'}),[-2.2,6,-10]);
 });
 /* 2. tokoh: warna + aksesori, tambah detail sendiri ke .head / .body */
 const lala=hero();                                        // pemeran utama tetap, namanya di story.json
 box(.5,.55,.22,'#e2b023',[0,1,-.3],lala.body);            // ransel
 const pak=person({skin:'#a96b40',shirt:'#5a5248',pants:'#2f2a26',hair:'#d8d4cc',acc:['bald','greybrows','mustache','glasses']});
 cyl(.25,.3,.24,'#3a302a',[0,.44,0],pak.head);cyl(.46,.46,.04,'#3a302a',[0,.32,0],pak.head);  // topi
 /* 3. kamera: satu potongan per baris atau momen penting */
 const L=[-.7,1.66,0],P=[.8,1.66,0];
 const shots=[
  {at:0,focus:[0,1.1,0],h:[7,5.6],y:.6,lift:.5,time:'malam'},
  {at:cut(1),focus:P,h:2.5,y:.38,yaw:-.2,time:'malam'},
  {at:cut(2),focus:L,h:2.4,y:.38,yaw:.22,time:'malam'},
  {at:lines[2].end+.2,focus:[0,1.2,0],h:[5,5.6],y:.6,lift:.4,time:'malam'}];
 /* 4. akting: fungsi murni dari waktu t */
 return{shots,update(t,{i,talk}){
  lala.pose(t,{p:[-.7,0,0],ry:.15,talk:talk('lala'),mood:i==0?'worry':i==2?'shock':'calm',look:i?1:0,turn:i?.35:0});
  const masuk=walk(t,[2.8,0,0],[.8,0,0],cut(1)-1.1,cut(1)+.2);
  pak.pose(t,{v:t>cut(1)-.9,...masuk,ry:masuk.done?-.15:masuk.ry,turn:-.35,look:-1,talk:talk('pak'),mood:'smirk'});
 }};
}
