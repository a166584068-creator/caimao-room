'use strict';
const $=id=>document.getElementById(id),cv=$('sky'),c=cv.getContext('2d');
const id=new URLSearchParams(location.search).get('g');
const palettes={
 night:['#101137','#4a439b','#e58aa4','#fff2ba'],
 mint:['#0b1b35','#146578','#7adbc5','#fff1ba'],
 dusk:['#391c58','#b44783','#ffb072','#ffefac']
};
let game={kind:'runner1',title:'流星尾巴跑酷',theme:'night',course:'112312132313221332',goal:'抓住流星的尾巴，跳到月亮上'};
let W,H,G,X,scale,clock=0,mode='loading',position=0,height=0,v=0,jumps=0,score=0,finish=0;
let obstacles=[],coins=[],fx=[],audio,sound=false;
function resize(){
 const ratio=innerWidth/innerHeight;
 W=Math.max(540,Math.max(420*ratio,Math.min(1280,ratio*640)));H=W/ratio;
 G=H*.76;X=Math.min(200,W*.2);
 scale=Math.min(2,devicePixelRatio||1)*innerWidth/W;
 cv.width=Math.round(W*scale);cv.height=Math.round(H*scale);
 c.setTransform(scale,0,0,scale,0,0);
}
resize();addEventListener('resize',resize);
function tone(hz,duration=.12){
 if(!sound||!audio)return;
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 o.type='sine';o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(hz*1.36,t+duration);
 g.gain.value=.065;g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g).connect(audio.destination);o.start();o.stop(t+duration);
}
$('sound').onclick=()=>{
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();sound=!sound;tone(620)}
 catch{sound=false}
 $('sound').textContent=sound?'♫':'静';$('sound').ariaLabel=sound?'关闭音效':'开启音效';
};
function level(){
 obstacles=[];coins=[];fx=[];position=height=v=jumps=score=0;
 let x=575;
 for(const mark of game.course){
   const w=mark==='2'?84:46,h=mark==='3'?102:mark==='2'?32:50;
   obstacles.push({x,w,h});
   for(let i=-1;i<=1;i++)coins.push({x:x+i*55,y:(mark==='3'?172:110)-i*i*22});
   x+=448;
 }
 finish=x-70;
}
function cover(state,title,sub,button){
 mode=state;
 $('cover').hidden=state==='playing';
 $('brand').hidden=state==='playing';$('stats').hidden=$('track').hidden=state!=='playing';
 $('pause').hidden=state!=='playing';$('go').hidden=false;
 $('tag').textContent=({ready:'✦　屋顶夜跑　✦',paused:'✦　歇一爪　✦',lost:'✦　摔了个猫饼　✦',won:'✦　抵达月台　✦'})[state]||'';
 $('title').textContent=title||'';$('desc').textContent=sub||'';$('go').textContent=button||'';
 $('best').textContent='';
 try{
   const k='cmRun:'+(id||'moon'),b=Math.max(+(localStorage.getItem(k)||0),Math.floor(position/10));
   if(b){localStorage.setItem(k,b);if(state!=='playing')$('best').textContent='最佳 '+b+' m'}
 }catch{}
}
function begin(){
 if(mode==='loading')return;
 if(mode==='error'){location.reload();return}
 if(mode!=='paused')level();
 cover('playing');tone(450);last=performance.now();
}
function pause(){if(mode==='playing')cover('paused','爪子暂停','我替你看着那颗星星。','继续跑 ▶')}
$('go').onclick=begin;$('pause').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function jump(){
 if(mode!=='playing'||jumps>=2)return;
 v=jumps++===0?600:550;tone(jumps===1?422:650);
 burst(X,G-height,'#ffeeb9');
}
cv.onpointerdown=e=>{if(e.button===0)jump()};
addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.code==='Escape'||e.code==='KeyP'){mode==='paused'?begin():pause();return}
 if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();mode==='playing'?jump():begin()}
});
function burst(x,y,col){
 for(let i=0;i<8;i++)fx.push({x,y,vx:Math.random()*200-160,vy:-Math.random()*180,t:.4,col});
}
function step(dt){
 if(mode!=='playing')return;
 position+=dt*(302+Math.min(110,position*.016));v-=1750*dt;height+=v*dt;
 if(height<=0)height=v=jumps=0;
 for(const b of obstacles){
   if(Math.abs(b.x-position)<b.w/2+14&&height<b.h-4){
     tone(165,.34);cover('lost',Math.floor(position/10)+' 米　✦ '+score,
        b.h>90?'高烟囱！跳起来，再点一下。':'差一点就翻过去了，再来！','再跑一次 ↻');return
   }
 }
 for(const s of coins){
   if(!s.got&&Math.hypot(s.x-position,s.y-height-27)<38){
     s.got=true;score++;tone(780+score%3*120);burst(s.x-position+X,G-s.y,'#ffcc62')
   }
 }
 $('meters').textContent=Math.floor(position/10)+' m';$('stars').textContent='✦ '+score;
 $('bar').style.width=Math.min(100,position/finish*100)+'%';
 if(position>=finish){tone(960,.55);cover('won','追上啦！',Math.floor(finish/10)+' 米　·　捡回 '+score+' / '+coins.length+' 颗星','再跑一次 ↻')}
}
const rnd=i=>{const x=Math.sin(i*53.39+8.7)*25936;return x-Math.floor(x)};
function box(x,y,w,h,color,r=0){
 c.fillStyle=color;if(!r){c.fillRect(x,y,w,h);return}
 c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function oval(x,y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()}
function line(color,w,...p){
 c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(...p[0]);
 for(const item of p.slice(1))item.length===4?c.quadraticCurveTo(...item):c.lineTo(...item);
 c.stroke()
}
function star(x,y,r,col,n=4){
 c.beginPath();for(let i=0;i<n*2;i++){
   const a=i*Math.PI/n,s=i%2?r*.42:r;c.lineTo(x+Math.sin(a)*s,y-Math.cos(a)*s)
 }
 c.closePath();c.fillStyle=col;c.fill()
}
function city(){
 const [top,mid,bottom,light]=palettes[game.theme];
 const grad=c.createLinearGradient(0,0,0,G);grad.addColorStop(0,top);grad.addColorStop(.61,mid);grad.addColorStop(1,bottom);
 box(0,0,W,H,grad);
 for(let i=1;i<109;i++){
   const x=rnd(i)*W,y=rnd(i+153)*G*.84,r=(.7+.5*Math.sin(clock*2+i))*rnd(i+7);
   star(x,y,r*(i%9?2:5),'#fff5cdcf')
 }
 const mx=W*.81,my=Math.max(76,G*.22),r=Math.min(G*.14,W*.083);
 const glow=c.createRadialGradient(mx,my,r,mx,my,r*2.2);glow.addColorStop(0,'#ffdf9540');glow.addColorStop(1,'#ffdf9500');
 oval(mx,my,r*2.2,r*2.2,glow);oval(mx,my,r,r,light);
 for(let i=0;i<7;i++)oval(mx+r*(rnd(i)-.5)*1.4,my+r*(rnd(i+50)-.5),r*.11,r*.11,'#eeb87445');
 const sx=W*1.2-((clock*.14+.76)%1)*W*1.55,sy=H*.02+(W-sx)*.25;
 for(let i=0;i<32;i++)oval(sx+i*4,sy-i*1.5,3-i*.087,3-i*.087,'#ffd78ba0');
 star(sx,sy,9,'#fff1bb');
 for(let l=0;l<3;l++){
   const d=position*[.04,.11,.26][l]+clock*2,w=[55,86,119][l];
   for(let i=Math.floor(d/w);i<(W+d)/w;i++){
     const x=i*w-d,y=G-(.1+rnd(i+31*l)*.24)*Math.min(H,840)*(1-.21*l);
     const col=['#483b7677','#30295eb0','#1a1b42'][l];
     box(x,y,w-2,G-y,col);
     if(i%3===0){box(x+12,y-14,26,15,col);line(col,3,[x+22,y],[x+22,y-35]);oval(x+22,y-35,2,2,'#ff9d81')}
     for(let j=10;j<w-10;j+=17)for(let k=12;k<G-y;k+=18)
       if(rnd(i*785+j*30+k)>.65)box(x+j,y+k,7,9,rnd(j+i)>.5?'#ffd68caa':'#91c6fe70',1);
     if(l===2&&i%3===1&&i!==1){
       line('#141633',4,[x,y-35],[x+w*1.5,y+24,x+w*3,y-35]);
       line('#141633',6,[x,G],[x,y-54]);line('#141633',5,[x-13,y-40],[x+13,y-40]);
       box(x+8,y+8,32,58,'#eb708e',4);c.fillStyle='#ffeac8';c.font='bold 18px sans-serif';c.fillText('夜',x+15,y+30);c.fillText('市',x+15,y+53)
     }
   }
 }
 box(0,G,W,H-G,'#19172e');box(0,G,W,8,'#ffce99');box(0,G+8,W,10,'#a75e79');
 for(let x=-(position%66);x<W;x+=66){box(x,G+9,3,10,'#573751');box(x+7,G+23,57,10,'#302546',3);box(x-25,G+39,57,10,'#282041',3)}
}
function cat(){
 const t=clock*(mode==='playing'?22:5),stride=height?0:Math.sin(t);
 c.save();c.translate(X,G-height-1);
 if(mode==='ready')c.scale(1.37,1.37);
 if(height)c.rotate(-v*.00035);
 const fur='#fff0cc',orange='#fba250',ink='#382039';
 line(orange,10,[-10,-19],[-47,-11,-44,-34+5*Math.sin(clock*6)]);
 line(fur,10,[-44,-32+5*Math.sin(clock*6)],[-43,-37+5*Math.sin(clock*6)]);
 for(let i=0;i<4;i++){
   const side=i%2?1:-1,x=side*10,dx=height?side*9:stride*(i<2?10:-10);
   line(i<2?'#d8894f':fur,9,[x,-15],[x+dx,-4-Math.max(0,dx*.4)])
 }
 c.translate(0,-Math.abs(stride)*2);
 oval(-4,-19,20,13,fur);oval(-10,-25,10,6,orange);
 line('#f44e52',6,[10,-27],[-24,-33,-42,-27+stride*3]);line('#e74158',6,[7,-32],[6,-22]);
 c.translate(10,-41);
 for(const s of [-1,1]){
   c.fillStyle=orange;c.beginPath();c.moveTo(18*s,1);c.lineTo(17*s,-21);c.lineTo(3*s,-10);c.fill();
   line('#ff9881',3,[14*s,-14],[14*s,-8])
 }
 oval(0,1,20,15,fur);oval(-6,-9,10,5,orange);oval(4,-10,5,4,orange);
 for(const s of [-1,1]){
   oval(4+8*s,1,2.3,3.3,ink);oval(4+8*s,0,.7,.8,'white');oval(3+13*s,6,3,1.8,'#ffa891');
   line(ink,1.4,[5,5],[5+2*s,8,5+4*s,5])
 }
 oval(5,4,1.8,1.2,'#b45250');c.restore()
}
function render(dt){
 city();
 for(const b of obstacles){
   const x=X+b.x-position-b.w/2,y=G-b.h;
   if(x<-100||x>W)continue;
   box(x,y,b.w,b.h,'#452746',3);box(x+5,y+4,b.w-10,b.h-4,'#a34253',2);
   for(let j=20;j<b.h-5;j+=16)box(x+6,y+j,b.w-12,4,'#752a4e');
   box(x-3,y,b.w+6,10,'#ff966b',3);
   for(let j=0;j<b.w-9;j+=14)line('#ffea99',5,[x+j+1,y+7],[x+j+7,y+2]);
   if(b.h>90){
     for(const dy of [15,25])line('#fff4a4',4,[x+b.w/2-7,y-dy],[x+b.w/2,y-dy-6],[x+b.w/2+7,y-dy])
   }
 }
 const endX=X+finish-position;
 if(finish&&endX<W+50){box(endX,G-160,5,160,'#fff1bd');box(endX,G-160,78,42,'#f44c72',3);star(endX+39,G-139,16,'#fff0bb',5)}
 for(const s of coins){
   const x=X+s.x-position,y=G-s.y+Math.sin(clock*4+s.x)*2;
   if(s.got||x<-20||x>W+20)continue;
   oval(x,y,18,18,'#ffdd7040');star(x,y+2,13,'#e5884f',5);star(x,y,12,'#ffeb83',5)
 }
 if(mode==='ready')for(let i=0;i<5;i++)star(X+93+i*51,G-50-55*Math.sin(i*.78)+Math.sin(clock*4+i)*5,11,'#ffe287',5);
 oval(X,G,26,4,'#301e4566');cat();
 for(const p of fx){p.x+=p.vx*dt;p.vy+=500*dt;p.y+=p.vy*dt;p.t-=dt;if(p.t>0)star(p.x,p.y,p.t*12,p.col)}
 fx=fx.filter(p=>p.t>0)
}
let last=performance.now();
function loop(now){
 const dt=Math.min(.06,Math.max(0,(now-last)/1000));last=now;
 if(mode!=='paused'){
   clock+=dt;let rest=dt;while(rest>0){step(Math.min(.008,rest));rest-=.008}
   render(dt)
 }
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop);
async function load(){
 if(id===null)return game;
 if(!/^[a-f0-9]{20}$/.test(id))throw Error();
 const path='a166584068-creator/caimao-play-data',name=id+'.json';
 for(const url of ['https://api.github.com/repos/'+path+'/contents/'+name,'https://raw.githubusercontent.com/'+path+'/main/'+name]){
   const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),6500);
   try{
     const res=await fetch(url,{credentials:'omit',signal:ctl.signal,redirect:'error'});
     if(!res.ok)continue;
     const data=url.includes('api.github.com')?Uint8Array.from(atob((await res.json()).content),x=>x.charCodeAt(0)):new Uint8Array(await res.arrayBuffer());
     if(data.length>8192)continue;
     const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
     if(fingerprint.slice(0,20)!==id)continue;
     return JSON.parse(new TextDecoder().decode(data));
   }catch{}finally{clearTimeout(timer)}
 }
 throw Error()
}
load().then(doc=>{
 if(doc.kind!=='runner1'||!Object.hasOwn(palettes,doc.theme)||typeof doc.course!=='string'||!/^1[12][123]{10,26}$/.test(doc.course)||typeof doc.title!=='string'||typeof doc.goal!=='string')throw Error();
 game=doc;document.title=game.title+' · 菜猫游乐场';cover('ready',game.title,game.goal,'开始跑酷 ▶')
}).catch(()=>cover('error','跑道没加载好','检查一下链接或网络。','重新加载 ↻'));
