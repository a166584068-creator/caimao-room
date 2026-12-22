'use strict';
const $=i=>document.getElementById(i),cv=$('ring'),c=cv.getContext('2d');
const id=new URLSearchParams(location.search).get('g');
const palettes={night:['#100d36','#463295','#fd756b'],mint:['#061937','#165675','#4ad7bd'],dusk:['#220d3d','#a12f62','#ffb658']};
let game={kind:'fight1',title:'菜猫格斗',enemy:'蓝莓团子',theme:'dusk',style:'counter'};
let W,H,F,T=0,phase='loading',time=60,actors,plan=0,effect=null,shake=0,anim=0;
const down=new Map();
const settings=['normal','expert','arcade'];
let level=Math.max(0,settings.indexOf(new URLSearchParams(location.search).get('mode'))),round=0;
let hard=level===1;
function battleStyle(){return level===2?['guard','rush','counter'][round]:game.style}
let queue=null,freeze=0,chain=0,windowLeft=0,notice='',noticeTime=0,best=0;
function callout(label){notice=label;noticeTime=.66}
function selectMode(){
 $('mode').textContent=['普通场','高手场','街机三关'][level]+' ⇄';
 $('enemy').textContent=level===2?(round+1)+'/3 · '+['铁壁','快攻','反击'][round]+' · '+game.enemy:game.enemy;
 $('hint').textContent=(['普通场','高手场','街机三关'][level])+'　·　轻轻重 挑飞　/　出拳前按防 弹反';
}
$('mode').onclick=()=>{level=(level+1)%settings.length;round=0;selectMode()};
selectMode();
function resize(){
 W=Math.min(1320,Math.max(650,innerWidth/innerHeight*635));H=W*innerHeight/innerWidth;
 const s=innerWidth/W*Math.min(devicePixelRatio||1,2);cv.width=W*s;cv.height=H*s;c.setTransform(s,0,0,s,0,0);
 F=H*.715;
 if(actors)for(const a of actors)a.x=W*(a.i?.71:.29);
}
resize();addEventListener('resize',resize);
function reset(){
 hard=level===1||(level===2&&round>0);selectMode();
 actors=[0,1].map(i=>({x:W*(i?.71:.29),i,d:i?-1:1,hp:100,sp:100,walk:0,wind:0,cool:0,punch:0,stun:0,block:false,flash:0,stance:0,heavy:false,parry:0,air:0,breakTime:0}));
 queue=null;freeze=chain=windowLeft=noticeTime=best=0;time=60;plan=.35;shake=anim=0;effect=null;down.clear();hud()
}
function hud(){
 $('clock').textContent=String(Math.ceil(time)).padStart(2,'0');
 for(const a of actors){$('hp'+a.i).style.width=a.hp+'%';$('sp'+a.i).style.width=a.sp+'%'}
}
reset();
function panel(status,title,note,button){
 phase=status;queue=null;down.clear();$('mode').hidden=!['ready','end'].includes(status);for(const x of document.querySelectorAll('.on'))x.classList.remove('on');
 $('panel').hidden=phase==='play';$('name').textContent=title||'';$('intro').textContent=note||'';
 $('start').hidden=false;$('start').textContent=button||'';$('pause').textContent=phase==='paused'?'▶':'Ⅱ';
}
function start(){
 if(phase==='error'){location.reload();return}
 if(phase==='loading'||phase==='play')return;
 if(phase!=='paused'){round=phase==='advance'?round+1:0;reset()}
 panel('play');last=performance.now();
}
function pause(){
 if(phase==='play')panel('paused','中场休息','等会儿，猫爪套歪了。','继续打 ▶');
 else if(phase==='paused')start()
}
$('pause').onclick=pause;$('start').onclick=start;
addEventListener('blur',()=>{if(phase==='play')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='play')pause()});
const held=k=>Array.from(down.values()).includes(k);
function press(source,action){
 if(phase!=='play')return;
 if(action==='block'&&!held('block')&&!actors[0].cool&&!actors[0].stun&&actors[0].sp>=12)actors[0].parry=.135;
 if(action==='hit'||action==='heavy')queue={heavy:action==='heavy',life:.23}
 down.set(source,action);$(action).classList.add('on')
}
function release(source){
 const a=down.get(source);down.delete(source);
 if(a&&!held(a))$(a).classList.remove('on')
}
for(const a of ['left','right','hit','heavy','block']){
 const b=$(a);
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,a)};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>release(e.pointerId)
}
const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyZ:'hit',KeyJ:'hit',KeyC:'heavy',KeyL:'heavy',KeyX:'block',KeyK:'block'};
addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(keys[e.code]){e.preventDefault();press(e.code,keys[e.code])}
 else if(e.code==='KeyR'&&phase!=='loading'&&phase!=='error'){round=0;reset();panel('play')}
 else if(e.code==='Space'||e.code==='Enter'){e.preventDefault();start()}
 else if(['Escape','KeyP'].includes(e.code))pause()
});
addEventListener('keyup',e=>release(e.code));
function attack(f,heavy,follow){
 f.heavy=heavy;f.block=false;f.parry=0;
 f.wind=f.i?(heavy?.41:hard?.195:.295):heavy?(follow?.125:.238):.076;
 f.cool=f.wind+(heavy?.58:.37);
 if(follow)f.x+=15;
}
function strike(a,b){
 a.punch=a.heavy?.20:.13;
 if(Math.abs(b.x-a.x)>(a.heavy?185:164)){
   if(!a.i)chain=windowLeft=0;
   return
 }
 const perfect=!b.i&&b.block&&b.parry>0;
 const cost=a.heavy?58:24,broken=b.block&&b.sp<cost&&!perfect;
 const guard=b.block&&!broken;
 if(perfect){
   b.sp=Math.min(100,b.sp+20);b.parry=0;a.stun=.68;a.punch=0;
   callout('弹反！');freeze=.085
 }else{
   if(b.block)b.sp=Math.max(0,b.sp-cost);
   if(broken){b.block=false;b.breakTime=.85;callout('破防！')}
   const combo=!a.i&&!guard;
   chain=combo?chain+1:0;
   const finisher=chain===3;
   const damage=a.heavy?(finisher?23:18):finisher?14:chain===2?8:9;
   b.hp=Math.max(0,b.hp-(guard?1:damage));
   b.stun=broken?.75:guard?.08:finisher?.52:combo?.37:.25;
   b.flash=.105;b.wind=0;b.x+=a.d*(guard?10:finisher?87:a.heavy?43:13);
   if(finisher&&a.heavy)b.air=.5;
   if(combo){
     best=Math.max(best,chain);
     if(chain>1)callout(chain+' 连击'+(finisher?(a.heavy?' · 飞天猫爪':' · 追风拳'):''));
   }
   windowLeft=combo&&!finisher&&!a.heavy?.36:0;
   if(!windowLeft)chain=0;
   freeze=guard?.022:finisher?.103:a.heavy?.065:.036;
 }
 shake=guard?3:a.heavy?12:7;effect={x:b.x-46*a.d,y:F-85,life:.28,guard};
}
function step(dt){
 if(phase!=='play')return;
 if(freeze>0){freeze-=dt;return}
 time=Math.max(0,time-dt);anim+=dt;plan-=dt;shake=Math.max(0,shake-dt*72);if(effect)effect.life-=dt;
 if((windowLeft-=dt)<=0)chain=0;
 noticeTime-=dt;
 const [a,b]=actors,dist=b.x-a.x;
 if(plan<=0){b.stance=Math.random();plan=.27+Math.random()*.28}
 const speed=(battleStyle()==='rush'?192:159)*(hard?1.29:1);
 for(const f of actors){
   for(const k of ['punch','cool','stun','flash','parry','air','breakTime'])f[k]=Math.max(0,f[k]-dt);
   if(f.wind>0){
     f.wind=Math.max(0,f.wind-dt);
     if(!f.wind){strike(f,actors[1-f.i]);if(!actors[1-f.i].hp)break}
   }
   const free=!f.stun&&!f.wind&&!f.punch;
   const defend=f.i?dist<198&&(f.stance<(battleStyle()==='guard'?.39:.19)||(hard&&a.wind>0&&!a.heavy&&f.cool===0&&f.stance<.7)):held('block');
   f.block=free&&defend&&f.sp>0&&!f.breakTime;
   if(!f.block&&!f.breakTime)f.sp=Math.min(100,f.sp+dt*18);
   const move=f.i?(dist>134?-1:dist<114&&f.stance<.55?1:0):Number(held('right'))-Number(held('left'));
   f.walk=free?move:0;f.x+=f.walk*dt*(f.i?speed:268)*(f.block?.35:1);
   if(!free||f.block)continue;
   if(!f.i&&queue&&(!f.cool||chain)){
     attack(f,queue.heavy,chain>0);queue=null
   }else if(f.i&&!f.cool&&dist<152){
     if(battleStyle()==='counter'&&hard&&a.cool===0&&f.stance<.75)continue;
     attack(f,(a.block&&hard)||f.stance>.78,false);
     if(battleStyle()==='rush')f.cool-=.13
   }
 }
 if(queue&&(queue.life-=dt)<=0)queue=null;
 if(b.x-a.x<96){const mid=(b.x+a.x)/2;a.x=mid-48;b.x=mid+48}
 a.x=Math.min(W-163,Math.max(67,a.x));b.x=Math.max(a.x+96,Math.min(W-67,b.x));
 hud();
 if(!a.hp||!b.hp||!time){
  const win=a.hp>b.hp;
  if(win&&level===2&&round<2){
    panel('advance','第 '+(round+1)+' 关拿下！',round?'最后一关，蓝猫等你打空再反击。':'下一关打快攻，别让它贴脸。','下一关 ▶');
    return
  }
  panel('end',win&&level===2?'三关全胜！':a.hp===b.hp?'平 局':win?'胜 利！':'落 败','最高 '+best+' 连击　·　'+(win?'小鱼干拿来！':'守住第一拳，再贴近反击。'),'再来一局 ↻')
 }
}
function oval(x,y,w,h,col){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
function box(x,y,w,h,col,r=0){c.fillStyle=col;if(!r){c.fillRect(x,y,w,h);return}c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function path(col,...pts){c.fillStyle=col;c.beginPath();for(const a of pts)c.lineTo(...a);c.closePath();c.fill()}
function line(col,w,...pts){c.lineCap='round';c.lineJoin='round';c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(const a of pts)c.lineTo(...a);c.stroke()}
function stage(){
 const [top,mid,bot]=palettes[game.theme],sky=c.createLinearGradient(0,0,0,F);
 sky.addColorStop(0,top);sky.addColorStop(.68,mid);sky.addColorStop(1,bot);box(0,0,W,H,sky);
 const r=Math.min(130,H*.16),y=F-r*.97;
 oval(W/2,y,r,r,'#ffe5a2');
 for(let i=0;i<6;i++)box(W/2-r,y+r*(.18+i*.14),2*r,2+i,bot);
 for(let l=0;l<2;l++)for(let i=0;i<W/58;i++){
   const h=(.8+.6*Math.sin(i*97+l*78))*Math.min(165,H*.22)*(l?.64:1),x=i*58;
   box(x,F-h,60,h,l?'#20163c':'#34183d99');
   for(let j=10;j<h;j+=17)for(let k=5;k<51;k+=14)if(Math.sin(j*5+k*3+i)>.4)box(x+k,F-j,7,9,'#ffad6977')
 }
 const rail=F-55;
 for(let i=0;i<W;i+=100)box(i,rail,6,63,'#140e2b');
 box(0,rail,W,7,'#140e2b');box(0,rail,W,2,'#ffa56e');
 for(const x of [W*.076,W*.924]){
   const h=F*.56+Math.sin(T*2+x)*4;
   box(x-2,0,4,h,'#1d1839');box(x-14,h-32,28,64,'#43173b',3);
   oval(x,h,21,27,'#ff594a');oval(x,h,14,25,'#ffab58');line('#ffc057',4,[x,h+32],[x,h+49])
 }
 box(0,F-8,W,H,'#221839');box(0,F-8,W,7,'#f59d6d');
 for(let i=0;i<20;i++)box(0,F+1+i*i*2,W,2,'#503453');
 for(let i=-12;i<=12;i++)line('#493050',2,[W/2+i*55,F],[W/2+i*215,H])
}
function fighter(a){
 const ink='#21152e',fur=a.i?'#65cfff':'#ffbb58',white=a.i?'#d0efff':'#fff0cc',glove=a.i?'#445bda':'#db3942';
 const hit=a.punch>0,guard=a.block,wind=a.wind>0;
 const bob=3*Math.sin(T*6+a.i)+Math.cos(T*19)*3*Math.abs(a.walk);
 const stretch=hit?(a.heavy?1.30:1):wind?-.25:0;

 oval(a.x,F-1,59,8,'#0f0a22a0');
 c.save();c.translate(a.x,F-Math.sin(a.air*Math.PI*2)*94);c.scale(a.d,1);
 if(hit&&a.heavy){for(let i=0;i<3;i++)line("#ffee95",6-i,[43,-61-i*10],[122,-82-i*13])}
 if(a.air)c.rotate(-a.air*2.5);
 if(a.hp===0){c.translate(-44,-18);c.rotate(-1.23)}
 if(a.flash>0)c.rotate(-.13);
 const stride=Math.sin(T*17)*a.walk*11;
 for(const d of [-1,1]){
  const x=d*(23+stride);
  line(ink,23,[d*12,-40],[x,-12]);oval(x+4,-10,20,10,ink);oval(x+4,-11,16,7,white)
 }
 c.translate(stretch*9,bob);
 line(ink,16,[-16,-39],[-52,-36],[-62,-54+bob]);line(fur,10,[-16,-39],[-52,-36],[-62,-54+bob]);
 oval(0,-52,33,38,ink);oval(0,-53,29,33,fur);oval(7,-50,19,26,white);
 box(-29,-42,59,10,ink,4);box(0,-42,15,10,'#ffd171',2);
 function fist(x,y){
  line(ink,20,[5,-61],[x,y]);line(white,12,[5,-61],[x,y]);
  oval(x,y,23,22,ink);oval(x+1,y-1,19,18,glove);oval(x-2,y-8,10,4,'#ffffff69');oval(x-9,y+8,10,9,glove)
 }
 fist(44+stretch*57,guard?-106:-78-stretch*7);
 c.save();c.translate(stretch*5,-101);c.rotate(stretch*.09);
 for(const s of [-1,1]){
   path(ink,[s*39,-6],[s*36,-53],[s*3,-28]);path(fur,[s*35,-5],[s*32,-44],[s*3,-21]);
   path('#ff8b88',[s*30,-18],[s*28,-35],[s*14,-20])
 }
 oval(0,0,46,36,ink);oval(0,-1,42,32,a.flash>0?'white':fur);oval(6,11,31,19,white);
 for(const d of [-1,1]){
   oval(8+d*17,1,4.5,8,ink);line(ink,5,[8+d*10,-4],[8+d*24,-11]);
   oval(8+d*27,10,6,3,'#ff8784');line(ink,2,[8,10],[8+3*d,14],[8+8*d,12])
 }
 oval(8,8,5,3,ink);line(ink,13,[-39,-17],[37,-19]);line(glove,8,[-39,-17],[37,-19]);
 path(glove,[-32,-18],[-72,-25+bob],[-57,-14],[-76,-7+bob]);
 c.restore();fist(guard?28:-12-stretch*10,guard?-78:wind?-69:-57);
 if(wind&&a.i){c.font='1000 39px sans-serif';c.fillStyle=a.heavy?'#ff7b5b':'#ffe888';c.fillText(a.heavy?'!!':'!',-8,-163)}
 if(guard){c.beginPath();c.arc(8,-77,68,-1.1,1.1);c.strokeStyle='#8cfaff';c.lineWidth=6;c.stroke()}
 c.restore()
}
function render(){
 c.save();c.translate(Math.sin(T*135)*shake,0);stage();actors.forEach(fighter);
 if(effect?.life>0){
  const {x,y,life,guard}=effect;
  for(let n=0;n<10;n++){
   const a=n*Math.PI/5,r=20+(1-life/.28)*66;
   line(guard?'#79ebff':'#ffe380',life*21,[x+Math.sin(a)*r*.66,y+Math.cos(a)*r*.66],[x+Math.sin(a)*r,y+Math.cos(a)*r])
  }
 }
 c.restore();
 if(noticeTime>0&&phase==='play'){
  c.save();c.textAlign='center';c.font='italic 1000 38px sans-serif';c.fillStyle='#ffe37c';
  c.shadowColor='#581636';c.shadowBlur=9;c.fillText(notice,W/2,H*.33);c.restore()
 }
}
let last=performance.now();
function loop(now){
 let dt=Math.max(0,Math.min(.06,(now-last)/1000));last=now;
 if(phase!=='paused'){
   T+=dt;while(dt>0){step(Math.min(.009,dt));dt-=.009}render()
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
 if(doc.kind!=='fight1'||!Object.hasOwn(palettes,doc.theme)||!['guard','rush','counter'].includes(doc.style)||typeof doc.title!=='string'||typeof doc.enemy!=='string')throw Error();
 game=doc;selectMode();document.title=game.title+' · 菜猫游乐场';
 panel('ready',game.title,'轻轻重挑飞　·　重拳破防　·　看准时机弹反','开 打 ▶')
}).catch(()=>panel('error','擂台没加载好','检查链接或网络。','重新打开'))
