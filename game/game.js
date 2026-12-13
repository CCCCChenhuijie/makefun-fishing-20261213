'use strict';
// TIDAL POST — a tiny fishing journal, all visual elements built from paths.
const el=document.querySelector('canvas'), g=el.getContext('2d'),pi=Math.PI,tau=2*pi,{sin,cos,abs,floor,max,min,round}=Math;
let W,H,S,sky,ctx=g,T=0,dt=0,last=0,cache='',seed=53,buttons=[],hover=[-10,-10],hot=-1;
const rnd=()=>((seed=seed*16807%2147483647)/2147483647),rand=(a,b)=>a+Math.random()*(b-a),lim=(n,a,b)=>max(a,min(b,n));
function size(){S=min(innerWidth/1050,innerHeight/560);W=innerWidth/S;H=innerHeight/S;const d=min(devicePixelRatio,2);el.width=round(innerWidth*d);el.height=round(innerHeight*d);g.setTransform(S*d,0,0,S*d,0,0);cache=''}
size();onresize=size;
const ink='#102834',cream='#fff1ce',gold='#ffd277',red='#ef704d',mint='#77e6c8';
function box(x,y,w,h,c,r=0,b){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();if(b){ctx.lineWidth=1.25;ctx.strokeStyle=b;ctx.stroke()}}
function oval(x,y,rx,ry,c,a=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,a,0,tau);ctx.fillStyle=c;ctx.fill()}
function path(c,...p){ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();ctx.fillStyle=c;ctx.fill()}
function ln(c,w,...p){ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()}
function txt(s,x,y,n=16,c=cream,a='left',b=600){ctx.fillStyle=c;ctx.font=b+' '+n+'px "Trebuchet MS","Noto Sans CJK SC","Microsoft YaHei",sans-serif';ctx.textAlign=a;ctx.textBaseline='middle';ctx.fillText(s,x,y)}
function grad(y,h,...colors){const f=ctx.createLinearGradient(0,y,0,y+h);colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));return f}
function fade(a,fn){ctx.save();ctx.globalAlpha*=a;fn();ctx.restore()}
function local(x,y,scale,angle,fn){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.rotate(angle);fn();ctx.restore()}
const zones=['晴岬湾','青松峡','星灯港'],weather=['晴 · 霞光','雨 · 林雾','夜 · 极光'];
const lists=[
['柑橘鲷',0,.55,1.5,'#f48a55'],['月牙鲈',0,.4,2,'#74afa7'],['绯樱鳟',1,1,3.5,'#ee789b'],['琥珀金鲤',2,2,6,'#f6b83e'],
['薄荷鲑',0,1.1,3,'#49b79e'],['雾蓝鳕',1,1.8,5,'#649dcc'],['赤松鳜',1,2,6,'#bf6d4a'],['翡翠龙鱼',2,3,9,'#29bf93'],
['银星鲳',0,2,5,'#adc6ce'],['紫罗兰鲷',1,3,8,'#ac8edb'],['灯火金枪鱼',2,5,13,'#5d86c6'],['极光旗鱼',3,9,23,'#3bbcbf']];
const grades=['常见','稀有','珍奇','传说'],colors=[mint,'#8dd1ff','#ddafff',gold],key='tidal-post:1';
let p={zone:0,rod:1,coins:0,owned:[0],log:{},sound:true,total:0};
try{Object.assign(p,JSON.parse(localStorage.getItem(key))||{})}catch{}
let volatile=false;function save(){try{localStorage.setItem(key,JSON.stringify(p))}catch{volatile=true}}
let mode='ready',age=0,panel='',x=0,y=0,bite=0,id=0,weight=0,reward=0,fresh=false,record=false,hold=false,stress=.3,progress=.1,pull=0,notice='',until=0,audio,pops=[],caught=0;
function msg(s){notice=s;until=T+2.1}
function state(m){mode=m;age=0;hold=false}
function beep(freq,l=.2,type='sine',amp=.07,to=freq,delay=0){
 if(!audio||!p.sound)return;
 let a=audio.currentTime+delay,o=audio.createOscillator(),v=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,a);o.frequency.exponentialRampToValueAtTime(to,a+l);
 v.gain.setValueAtTime(.0001,a);v.gain.linearRampToValueAtTime(amp,a+.012);v.gain.exponentialRampToValueAtTime(.0001,a+l);o.connect(v);v.connect(audio.destination);o.start(a);o.stop(a+l+.01)}
function wake(){try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch{}}
function splash(){for(let i=0;i<13;i++){beep(rand(230,620),.15,'sine',.025,rand(700,1400),.013*i);pops.push([x,y,rand(-75,75),rand(-140,-50),T])}}
const palettes=[
['#ee8576','#ffb776','#ffe5a4','#ce8175','#985c64','#55395a','#322d49','#fcaa65','#c16360','#542f51','#ffefaf'],
['#4a7782','#92bfb8','#f2dfbc','#6b9994','#426f75','#265461','#103342','#a1cfc1','#46898e','#133b50','#fdf3d6'],
['#101839','#424885','#d695a1','#665582','#3c3967','#292956','#161b38','#87679c','#423e7a','#0d2246','#fff6d9']];
const horizon=()=>H*.433;
function pine(x,y,h,c){box(x-h*.028,y-h,h*.056,h,c);for(let j=0;j<6;j++){let q=h*(.12+j*.035),z=y-h*(.7-j*.118);path(c,x-q,z,x,z-h*.36,x+q,z,x,z-h*.04)}}
function scene(){
 let z=p.zone,C=palettes[z],L=horizon(),sun=W*.68,Y=L*.57;seed=573+z;
 sky=document.createElement('canvas');sky.width=el.width;sky.height=el.height;ctx=sky.getContext('2d');ctx.scale(sky.width/W,sky.height/H);box(0,0,W,L+1,grad(0,L,C[0],C[1],C[2]));
 if(z===2){for(let i=0;i<180;i++)oval(rnd()*W,rnd()*L,1,1,cream);for(let j=0;j<310;j++){let u=j/310;box(W*u,0,W/310+1,L*.8,grad(0,L*.75,'#57ffe600','#57ffe61a','#57ffe600'))}}
 let halo=ctx.createRadialGradient(sun,Y,0,sun,Y,L*.8);halo.addColorStop(0,z===2?'#e8b1ff52':'#fffac679');halo.addColorStop(1,'#fffada00');box(0,0,W,L,halo);oval(sun,Y,L*.19,L*.19,C[10]);
 for(let i=0;i<22;i++){let u=rnd()*W,v=L*(.15+rnd()*.7),w=50+rnd()*180;fade(.22,()=>{for(let j=0;j<7;j++){let h=rnd()*12;oval(u+rnd()*w*.78,v-h*.3,w*(.03+rnd()*.18),h, C[2])}oval(u+w*.35,v+5,w*.7,1.7,C[2])})}
 for(let j=0;j<3;j++){
 let a=[-5,L+1];for(let i=-5;i<W+11;i+=6){let v=abs(i/W-.675),hi=(.05+v*1.05+sin(i/65+j*2)*.09+sin(i/22+j)*.026+rnd()*.024)*(1.1-j*.28);
 let b=L-L*max(0,hi-j*.045);a.push(i,b);if(j===2&&v>.19)pine(i,b+3,rnd()*21+3,C[5])}path(C[j+3],...a,W+12,L+1)}
 // Shore houses, warm windows, keeper's tower.
 for(let i=0;i<20;i++){let u=W*(.786+rnd()*.22),v=L-3-rnd()*11,w=9+rnd()*21;box(u,v-w*.45,w,w*.56,C[5]);path(C[6],u-4,v-w*.44,u+w*.3,v-w*.92,u+w*.84,v-w*.92,u+w+4,v-w*.44);if(i%3)box(u+4,v-7,4,5,gold)}
 local(W*.831,L,H/670,0,()=>{
 path(C[6],-90,3,-62,-9,-21,-15,19,-19,48,-6,102,-3,112,4);
 path('#ffdfad',-15,-13,-8,-92,8,-92,15,-13);path('#945964',4,-91,9,-91,15,-13,6,-13);
 path('#c55245',-13,-36,-11,-57,11,-57,13,-36);box(-15,-96,30,5,C[6]);box(-9,-112,18,16,C[6]);box(-6,-110,12,12,'#fff89d');path(C[6],-15,-112,0,-125,15,-112);ln(C[6],2,0,-123,0,-135);box(-3,-29,6,15,C[6]);box(-3,-78,5,9,C[6]);});
 box(0,L,W,H-L,grad(L,H-L,C[7],C[8],C[9]));for(let i=0;i<1600;i++){let v=rnd(),u=rnd()*W;box(u,L+v*(H-L),rnd()*(8+v*37)+1,1+v*rnd()*2,i%2?'#fffde31a':'#280d2917',1)}
 for(let i=0;i<170;i++){let v=rnd();box(W*.83+(rnd()-.5)*(90+v*70),L+v*v*93,rnd()*27,2,C[6]+'38')}
 ctx=g;cache=z+':'+W+':'+H}

function fish(x,y,k,i,shade,flip=1){
 local(x,y,k,0,()=>{ctx.scale(flip,1);let c=shade||lists[i][4],f=shade||cream,d=shade||ink,h=[19,13,14,20,13,15,17,12,21,19,13,12][i];
 path(c,19,0,46,-h*.9,41,0,46,h*.9);path(c,-21,-7,-10,-h-8,14,-h-3,23,-6);oval(0,0,33,h,c);
 if(i===11){path(c,-34,1,-62,-2,-18,-4);path(c,-16,-10,-9,-34,18,-17,24,-6)}
 if(shade)return;
 oval(-1,5,27,h*.57,'#fff1ce80');path(c,-8,2,13,2,7,h+5);
 for(let j=0;j<4;j++)oval(0+j*6,-h*.43,1.7,h*.27,'#182a4159',.3);
 oval(-21,-2,5,5,f);oval(-22,-2,3,3,d);oval(-23,-3,1,1,'white');ln(d,1.4,-31,3,-26,4,-24,3)
 })}
function ocean(){
 if(cache!==p.zone+':'+W+':'+H)scene();g.drawImage(sky,0,0,W,H);const L=horizon(),C=palettes[p.zone];seed=837;
 for(let i=0;i<290;i++){let v=rnd(),u=W*.68+(rnd()+rnd()-1)*(55+335*v)+sin(T*2+i)*13,h=1+v*2;box(u,L+v*(H-L),3+rnd()*v*60,h,C[10]+(sin(i*17+T*3)>0?'73':'30'),1)}
 for(let j=0;j<125;j++){let u=rnd()*W,v=L+rnd()*(H-L);let q=sin(j*32+T*1.85);if(q>.65){let h=(q-.65)*12;oval(u,v,h*1.8,.9,C[10]);oval(u,v,.85,h,C[10])}}
 for(let j=0;j<6;j++){let u=(T*17+W*.463+j*27)% (W+50)-25,v=L*(.39+.11*sin(j*88)+.04*cos(T*.5+j)),h=sin(T*4+j)*4;ln(C[6],1.7,u-8,v-3+h,u-4,v-3,u,v,u+4,v-3,u+8,v-3+h)}
 for(let j=0;j<10;j++){let d=j%2?-1:1,u=(T*(13+j*1.5)+j*373)%(W+160)-80,v=L+38+((j*.384)%1)*(H-L-60);fish(d===1?W-u:u,v+sin(T+j)*8,.46+j*.065,j,'#101d3552',d)}
 if(p.zone===1)for(let i=0;i<165;i++){let v=(rnd()*H+T*390)%H,u=(rnd()*W+W-(T*90)%W)%W;ln('#ffffff4d',1,u,v,u-3,v+14)}
}
function dock(){
 let C=palettes[p.zone];local(W*.245,H*.725,H/680,0,()=>{
 for(let u of [-199,-95,16]){for(let j=0;j<19;j++)box(u-4+sin(j+T)*6,70+j*4,18+sin(j)*12,3,'#1c1a353b');box(u-9,0,18,83,'#362739');box(u-9,0,5,75,'#815049');oval(u,80,9,4,'#39273d');for(let j=0;j<3;j++)box(u-11,21+j*4,22,3,'#cc9464')}
 box(-2000,0,2056,17,'#3c2835');for(let i=0;i<54;i++){let u=55-i*22;path(i%2?'#a0513d':'#ad6247',u-21,0,u,0,u-9,-12,u-30,-12);ln('#efa864',1.6,u-20,0,u,0);box(u-21,2,20,6,'#824136')}
 // Ginger cat watching the float
 local(-82,-7,1,0,()=>{ln('#f3a24f',7,-1,-3,-15,-1,-29,-5,-34,-11+sin(T)*4);oval(0,-13,13,16,'#dd753d');oval(6,-30,15,13,'#ffb354');path('#ffb354',-8,-34,-9,-50,2,-41,12,-40,20,-48,19,-31);oval(14,-30,2,2,ink);oval(6,-30,2,2,ink);oval(10,-24,5,3,cream);ln('#713138',2,-9,-16,-4,-14);ln('#713138',2,-10,-10,-5,-8)});
 // boots, coat, head, windswept scarf
 let b=sin(T*2)*1.5;ln('#232335',15,-14,-22,13,-14,18,15,26,15);ln('#353349',14,-9,-17,22,-14,25,10,35,10);
 path('#182935',-34,-15,-28,-62+b,-9,-81+b,11,-61+b,14,-21,-2,-8,-35,-6);
 path('#477273',-29,-22,-25,-58+b,-15,-68+b,-4,-40,5,-15);box(-37,-63+b,19,40,'#9a4730',6);box(-39,-59+b,19,14,'#e38548',5);
 oval(-5,-87+b,21,23,'#372439');oval(3,-87+b,16,19,'#f6ac75');oval(12,-88+b,2,3,ink);oval(-6,-94+b,21,11,'#3e2939');oval(-9,-83+b,7,15,'#3e2939');
 path(red,-24,-74+b,8,-69+b,10,-59+b,-25,-64+b,-51,-71+sin(T*2)*6,-77,-62+sin(T*3)*5,-55,-81+sin(T)*3);
 oval(-5,-102+b,40,7,'#64373a',-.12);path('#ed9142',-43,-99+b,-24,-113+b,-17,-129+b,5,-131+b,15,-112+b,35,-106+b);ln('#ffd16a',4,-41,-100+b,33,-107+b);
 let a=mode==='reel'?-1.04+stress*.52+sin(T*11)*.035:mode==='cast'?-1.45+1.12*min(1,age/.46):-.49+b*.01;
 let u=29+146*cos(a),v=-44+146*sin(a);ln('#422838',4,19,-37,29,-44,29+95*cos(a),-44+95*sin(a));ln('#332737',2,29+95*cos(a),-44+95*sin(a),u,v);
 ln('#35565a',15,-7,-53+b,8,-36+b,28,-44);oval(29,-44,7,6,'#f9b97b');oval(25,-32,6,6,gold);
 if(['cast','wait','bite','reel'].includes(mode)){
 let m=H/680,dx=(x-W*.245)/m,dy=(y-H*.725)/m,t=mode==='cast'?min(1,age/.65):1;
 let ux=u+(dx-u)*t,uy=v+(dy-v)*t-95*sin(t*pi)+sin(T*4)*2;
 ctx.beginPath();ctx.moveTo(u,v);ctx.quadraticCurveTo((u+ux)/2,(v+uy)/2+(mode==='reel'?0:36),ux,uy);ctx.strokeStyle=stress>.8&&mode==='reel'?red:'#fff6d4db';ctx.lineWidth=1.65;ctx.stroke();
 if(mode!=='cast'){for(let i=0;i<3;i++){let r=(T*.68+i/3)%1;fade(1-r,()=>{oval(ux,uy,13+r*37,3+r*8,'#fff3cd3d');ln(cream,1.5,ux-r*43,uy-1,ux-r*34,uy+3)})}}
 if(mode==='bite')uy+=sin(T*21)*6;oval(ux,uy-3,6,9,cream);oval(ux,uy-7,6,6,'#f24436');box(ux-1,uy-20,2,10,ink)
 }else{ln('#ffebb8bd',1,u,v,u+4,1);oval(u+4,1,4,6,red)}
 });
 for(let [a,b,u,v,t] of pops){let n=T-t;if(n<.6)oval(a+u*n,b+v*n+270*n*n,2,4,cream)}pops=pops.filter(q=>T-q[4]<.6);
 seed=129;for(let i=0;i<66;i++){let u=rnd()*W;if(u>W*.17&&u<W*.88)continue;let v=H+26,r=48+rnd()*95;let d=sin(T+i)*4+(rnd()-.5)*89;path(C[6],u-13,v,u+d*.4,v-r*.67,u+d,v-r,u+11,v)}
}

function cast(u=W*.64,v=H*.68){
 x=lim(u,W*.415,W*.91);y=lim(v,horizon()+32,H*.80);
 let r=Math.random()+p.rod*.014+(x/W-.6)*.09;
 id=p.zone*4+(r>.926?3:r>.70?2:r>.38?1:0);
 weight=+rand(lists[id][2],lists[id][3]).toFixed(2);
 bite=rand(1.3,3.3);state('cast');beep(670,.26,'sine',.045,110)}
function finish(){
 let a=lists[id];fresh=!p.log[id];record=fresh||p.log[id].best<weight;
 let o=p.log[id]||{count:0,best:0};o.best=max(o.best,weight);o.count++;p.log[id]=o;p.total++;
 reward=round(17+weight*4+12*a[1]+(fresh?14:0));p.coins+=reward;save();state('caught');[392,494,587,784].forEach((n,i)=>beep(n,.46,'sine',.09,n,i*.09))}
function fail(s){if(mode==='reel'||mode==='bite'){notice=s;state('lost');beep(275,.45,'triangle',.08,94)}}
function act(u,v){
 if(panel)return;if(mode==='ready')cast(u,v);
 else if(mode==='bite'){stress=.22;progress=.12;state('reel');hold=true;beep(310,.17,'triangle',.07,630)}
 else if(mode==='reel')hold=true;
 else if(mode==='wait')msg('再等等，看到咬钩提示再提竿');
 else if(mode==='lost'||mode==='caught')state('ready')}
function tick(){
 if(panel)return;age+=dt;
 if(mode==='cast'&&age>=.65){state('wait');splash()}
 if(mode==='wait'&&age>bite){state('bite');splash();beep(880,.53);beep(1318,.7,'sine',.1,1318,.12)}
 if(mode==='bite'&&age>2.45)fail('晚了一步，鱼饵被叼走了');
 if(mode==='reel'){
 let rarity=lists[id][1];pull=.5+.5*sin(age*3.4+id);
 stress=lim(stress+dt*(hold?.32+pull*.19+rarity*.055-.035*p.rod:-.5),0,1);
 progress+=dt*(hold?(.29+.055*p.rod-.018*rarity)*(stress>.12?1:.5):-.095);
 x=lim(x+dt*(sin(age*4)*72-11),W*.405,W*.92);
 if(hold&&floor(age*7)!==floor((age-dt)*7))beep(155+stress*200,.047,'triangle',.045,93);
 if(stress>=1)fail('拉得太紧，鱼线断了');
 else if(progress<=0)fail('鱼线松了，鱼儿游走了');
 else if(progress>=1)finish()}
}
const dark='#102431ed';
function button(label,u,v,w,h,fn,on=false){
 const active=hover[0]>=u&&hover[0]<u+w&&hover[1]>=v&&hover[1]<v+h;
 box(u,v,w,h,on?(active?'#ffdf9c':gold):active?'#315260':dark,h*.36,on?'#ffdf9f':'#ffe4ac50');
 txt(label,u+w/2,v+h/2-1,16,on?ink:cream,'center',700);
 buttons.push({u,v,w,h,fn})}
function money(u,v){oval(u,v,10,10,'#eb9833');oval(u,v-1,9,9,gold);box(u-3,v-4,6,7,'#b46a2d',1);txt(''+p.coins,u+19,v,19,gold)}
function overlay(){box(0,0,W,H,'#061523a6');buttons=[]}
function hud(){
 let mid=W/2;
 box(22,21,233,71,dark,18,'#ffdd9970');oval(58,54,20,20,red);path(cream,42,48,74,48,58,59);ln(cream,2,43,52,43,63,73,63,73,52);txt('潮汐来信',91,45,23,cream,'left',800);txt('T I D A L   P O S T',92,71,11,gold);
 box(268,27,192,55,dark,16);txt(zones[p.zone],285,53,19);txt(weather[p.zone],363,54,14,gold);
 box(W-530,30,112,47,dark,16);money(W-506,54);
 button('图鉴 '+Object.keys(p.log).length+'/12',W-408,30,115,47,()=>openPanel('book'));
 button('航线 · 装备',W-284,30,123,47,()=>openPanel('map'));
 button(p.sound?'音 开':'音 关',W-152,30,73,47,toggle);
 button('?',W-70,30,48,47,()=>openPanel('help'));
 if(mode==='ready'){
 if(hover[0]>W*.415&&hover[1]>horizon()+25&&hover[1]<H*.81){let u=min(hover[0],W*.91);oval(u,hover[1],22,7,'#fffde254');oval(u,hover[1],3,3,cream)}
 box(mid-244,H-106,488,82,dark,24,'#ffdf9b72');txt('点击水面选落点  ·  或按空格抛竿',mid-220,H-80,16);txt('咬钩时按住收线，张力过高就松手',mid-220,H-51,14,'#add5cd');
 button('抛 竿   ↗',mid+105,H-92,124,54,()=>cast(),true);
 }else if(mode==='wait'||mode==='cast'||mode==='bite'){
 let hooked=mode==='bite';
 box(mid-197,H-92,394,62,hooked?red:dark,20,'#fff1ce70');txt(hooked?'咬钩！立即按住鼠标或空格':mode==='cast'?'鱼线飞出…':'等待咬钩 '+'.'.repeat(1+floor(T*3)%3),mid,H-63,21,cream,'center',800);
 if(hooked){oval(x,y-55+sin(T*8)*4,22,22,red);txt('!',x,y-57+sin(T*8)*4,28,cream,'center',900);box(mid-184,H-39,368*max(0,1-age/2.45),4,gold,2)}
 }else if(mode==='reel'){
 box(mid-275,H-140,550,123,dark,21,'#fff1ce95');
 txt(stress>.69?'快松手！':hold?'收线中…':'按住收线',mid-250,H-106,21,stress>.69?red:gold);
 txt('鼠标 / 空格',mid-250,H-67,14,cream);
 for(let i=0;i<2;i++){let v=H-111+i*45,k=i?stress:progress,u=mid-60;
 txt(i?'张力':'进度',mid-121,v,16);box(u,v-7,253,14,'#42606b',7);
 if(i)box(u+188,v-7,65,14,'#8d4341',7);
 box(u,v-7,253*lim(k,0,1),14,i?stress>.7?red:gold:mint,7);
 txt(round(k*100)+'%',mid+253,v,16,cream,'right')}
 }else{
 overlay();let m=H*.5,win=mode==='caught';box(mid-222,m-208,444,416,ink,28,'#ffdc92');txt(win?fresh?'新图鉴  /  FIRST CATCH':record?'新纪录  /  BEST':'收获  /  CATCH':'遗憾脱钩',mid,m-174,18,gold,'center');
 if(win){let a=lists[id];oval(mid,m-75,150,65,'#223e48');fish(mid-12,m-77,2.55,id);txt(a[0],mid,m+18,33,cream,'center',800);txt(grades[a[1]]+'   ·   '+weight.toFixed(2)+' kg',mid,m+61,18,colors[a[1]],'center');txt('已入图鉴   +'+reward+' 金币',mid,m+99,17,gold,'center')}
 else{txt(notice,mid,m-46,23,cream,'center');txt('咬钩时按下，张力进红区前就松开',mid,m+24,16,mint,'center')}
 button('返回水边  ·  空格',mid-167,m+132,218,53,()=>state('ready'),true);button('图鉴',mid+65,m+132,102,53,()=>openPanel('book'))
 }
 if(mode==='ready'){box(23,H-74,174,45,dark,15);txt('竿 Lv.'+p.rod+'   /   '+p.total+' 尾',110,H-53,16,cream,'center')}
 if(panel)drawPanel();
 if(until>T&&mode!=='lost'){box(mid-187,101,374,46,ink,14);txt(notice,mid,123,16,gold,'center')}
 if(volatile)txt('本次游玩未持久保存',W-20,H-17,14,cream,'right');
}

function toggle(){p.sound=!p.sound;beep(590);save()}
function openPanel(s){panel=s;hold=false;until=0}
function spend(n,f){if(n>p.coins){msg('还差 '+(n-p.coins)+' 金币');return}p.coins-=n;f();save();beep(784)}
function travel(i){if(!['ready','caught','lost'].includes(mode)){msg('请先结束本次垂钓');return}spend(p.owned.includes(i)?0:[0,90,205][i],()=>{if(!p.owned.includes(i))p.owned.push(i);p.zone=i;state('ready');openPanel('')})}
function upgrade(){if(p.rod===4)return msg('钓竿已满级');if(!['ready','caught','lost'].includes(mode))return msg('请先结束本次垂钓');spend(p.rod*65,()=>{p.rod++;msg('钓竿已升级至 Lv.'+p.rod)})}
function drawPanel(){
 overlay();let m=W/2,a=m-451,b=H/2-244;box(a,b,902,488,ink,25,'#e7d09b');txt(({map:'航线与装备',book:'海洋图鉴',help:'钓鱼手记'})[panel],a+30,b+41,26);
 money(a+700,b+45);button('×',a+829,b+20,47,44,()=>openPanel(''));
 if(panel==='book'){
 txt('发现 '+Object.keys(p.log).length+' / 12   ·   显示每种鱼的历史最重纪录',a+183,b+44,15,gold);
 for(let i=0;i<12;i++){let u=a+26+i%4*214,v=b+85+floor(i/4)*121,q=p.log[i],e=lists[i];box(u,v,204,111,q?'#224752':'#193642',14);fish(u+44,v+48,.85,i,q?null:'#395966');txt(q?e[0]:'未发现',u+91,v+28,16,q?cream:'#9eb4b7');txt(q?q.best.toFixed(2)+' kg':'?  ?  ?',u+91,v+53,15,colors[e[1]]);txt(zones[floor(i/4)]+'  ·  '+grades[e[1]]+(q?'  ×'+q.count:''),u+16,v+89,13,'#acd0c6')}
 }else if(panel==='map'){
 for(let i=0;i<3;i++){let u=a+29+i*284,v=b+89,cc=palettes[i],owned=p.owned.includes(i);
 box(u,v,274,209,grad(v,210,cc[0],cc[2],cc[8],cc[9]),17);
 oval(u+193,v+58,24,24,cc[10]);path(cc[5],u,v+55,u+73,v+88,u+125,v+82,u+198,v+116,u+274,v+81,u+274,v+120,u,v+120);
 box(u,v+120,274,89,dark,[0,0,16,16]);txt(zones[i],u+17,v+145,20);txt(weather[i],u+17,v+179,14,gold);button((i+1)+' · '+(p.zone===i?'当前':owned?'出航':(i===1?'90':'205')+' 金'),u+132,v+142,127,45,()=>travel(i),p.zone!==i)}
 txt('潮汐竿  Lv.'+p.rod+' / 4',a+35,b+352,24,gold);txt('升级可加快收线，降低张力增速，并提高珍稀鱼的出现率。',a+35,b+397,16,cream);button(p.rod===4?'已满级':'U  升级 · '+p.rod*65+' 金',a+661,b+344,202,58,upgrade,true)
 }else{
 ['01   点击水面选择落点，或直接按空格抛竿。远投更容易遇到珍稀鱼。','02   浮标入水后等待提示。看到「咬钩」立刻按住鼠标或空格提竿。','03   按住收线，快到红区就松手降张力。不要放松太久，否则鱼会逃走。','04   钓到的鱼自动换金币，首次发现额外奖励 14 金币。收集全部 12 种鱼！','05   M 航线与装备，按 1 / 2 / 3 前往水域，U 升级。B 图鉴，S 声音。','06   H 帮助，Esc 关闭面板。打开面板会暂停当前垂钓。'].forEach((s,i)=>txt(s,a+33,b+105+47*i,17,i%2?cream:mint));
 button('知道了   Esc',m-96,b+398,192,54,()=>openPanel(''),true)
 }
 txt(panel==='map'?'按 1 / 2 / 3 选择水域    ·    U 升级    ·    Esc 返回':panel==='book'?'B / Esc 返回':'',m,b+463,13,'#b5cec7','center')
}
el.onpointermove=e=>hover=[e.clientX/S,e.clientY/S];
el.onpointerdown=e=>{if(e.button!==0)return;wake();el.setPointerCapture(e.pointerId);el.onpointermove(e);let [u,v]=hover;let q=buttons.find(b=>u>=b.u&&u<=b.u+b.w&&v>=b.v&&v<=b.v+b.h);if(q){q.fn();beep(490,.08);return}act(u,v)};
onpointerup=onpointercancel=()=>hold=false;onblur=()=>{hold=false;if(['wait','reel','bite'].includes(mode))openPanel('help')};
onkeydown=e=>{
 let k=e.key.toLowerCase();if(e.repeat)return;wake();
 if(k==='escape')openPanel('');else if(k==='s')toggle();else if(['h','b','m'].includes(k)){let target=({h:'help',b:'book',m:'map'})[k];openPanel(panel===target?'':target)}
 else if(panel==='map'){if(k==='u')upgrade();else if(['1','2','3'].includes(k))travel(+k-1)}
 else if(k===' '||k==='enter'){e.preventDefault();if(panel)openPanel('');else act()}
};
onkeyup=e=>{if([' ','Enter'].includes(e.key))hold=false};
function frame(t){
 dt=min(.06,(t-last)*.001);last=t;T+=dt;buttons=[];tick();ocean();dock();hud();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
