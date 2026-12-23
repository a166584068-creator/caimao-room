(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const catLetter=StarScore.compose('今晚的月亮，像被谁咬了一口？');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const site='https://a166584068-creator.github.io/caimao-room/stars/';
  const sky=$('sky'), threads=$('threads'), ctx=threads.getContext('2d');
  const caption=$('line'), listen=$('listen'), paper=$('paper'), words=$('words');
  const label=(id,text)=>$(id).querySelector('span').textContent=text;
  let codes=[], song, track, current, audio, points=[], idleText, labelText, active=false;
  let touched=-1, touchedAt=0, next=0, starsFrame, serial=0, tipTimer;

  function resizeCanvas(element,w,h) {
    const ratio=Math.min(2,window.devicePixelRatio||1);
    element.width=Math.round(w*ratio);
    element.height=Math.round(h*ratio);
    const pen=element.getContext('2d');
    pen.setTransform(ratio,0,0,ratio,0,0);
    return pen;
  }
  function layout() {
    const dust=$('dust'), bg=resizeCanvas(dust,dust.clientWidth,dust.clientHeight);
    const w=sky.clientWidth,h=sky.clientHeight;
    let seed=12017;
    const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
    for(let i=0;i<dust.clientWidth*.41;i++){
      const x=random()*dust.clientWidth,y=random()*dust.clientHeight*.645;
      const r=random()**5*1.15+.35;
      bg.fillStyle='rgba(255,244,204,'+(.11+.66*random())+')';
      bg.beginPath();bg.arc(x,y,r,0,Math.PI*2);bg.fill();
    }
    resizeCanvas(threads,w+70,h+70);
    const two=codes.length===2;
    const keys=$('keys');keys.replaceChildren();
    const main=song.stars.filter(n=>!n.tail);
    const low=Math.min(...main.map(n=>n.pitch)), high=Math.max(...main.map(n=>n.pitch));
    points=main.map((note,i)=>{
      const f=i/(main.length-1);
      const peak=two ? Math.sin(f*Math.PI*2-.8) : Math.sin(f*Math.PI);
      const x=w*(.05+.9*f);
      const y=h*(.63-.24*peak-.47*((note.pitch-low)/Math.max(1,high-low)-.5)+.045*Math.cos(13*f));
      const b=document.createElement('button');
      b.style.left=x+'px';b.style.top=y+'px';
      b.style.width=Math.min(42,w*.9/(main.length-1)+5)+'px';
      b.setAttribute('aria-label','弹奏第 '+(i+1)+' 颗星');
      b.onclick=()=>hit(i);
      keys.append(b);
      return {x:x+35,y:35+Math.max(.07*h,Math.min(.94*h,y)),note,
        shine:0,color:note.side?'139,242,255':'255,212,127',r: i===0||i===main.length-1||i%5===2?6.7:3.3};
    });
    paint(performance.now());
  }
  function paint(now) {
    ctx.clearRect(0,0,threads.width,threads.height);
    const t=active?audio.currentTime-current.at:0;
    if(active){
      if(t>=song.duration) {stop();return;}
      const two=codes.length===2;
      const phase=Math.max(0,Math.floor(t/song.beat/8));
      if(phase!==current.phase){
        current.phase=phase;
        caption.textContent=two?['先听来信','再听回信','现在，一起弹'][phase]||'现在，一起弹'
           :phase===0?'前半段，照着话里的停顿':'后半段，我偷偷改了几个音';
      }
      while(next<song.stars.length && song.stars[next].at<=t) {
        const n=song.stars[next];
        let dot=points[next];
        if(n.tail){
          dot=points.filter(p=>p.note.side===n.side).reduce((best,p)=>
            Math.abs(p.note.pitch-n.pitch)<Math.abs(best.note.pitch-n.pitch)?p:best);
        }
        dot.shine=now;next++;
      }
      listen.style.setProperty('--progress',Math.max(0,t/song.duration));
    }
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
      ctx.lineWidth=active&&t>b.note.at?1.65:1.1;
      ctx.strokeStyle='rgba('+b.color+','+(active&&t>b.note.at? .93:.52)+')';
      ctx.stroke();
    }
    let lit=false;
    points.forEach(({x,y,color,r,shine},i)=>{
      const pulse=shine?Math.max(0,1-(now-shine)/(reduced?310:980)):0;
      if(pulse)lit=true;
      const size=r*(1+pulse*(reduced? .12:.96));
      const halo=size*5.4;
      const glow=ctx.createRadialGradient(x,y,0,x,y,halo);
      glow.addColorStop(0,'rgba('+color+',.94)');
      glow.addColorStop(.29,'rgba('+color+','+(.27+pulse*.23)+')');
      glow.addColorStop(1,'rgba('+color+',0)');
      ctx.fillStyle=glow;ctx.fillRect(x-halo,y-halo,halo*2,halo*2);
      ctx.fillStyle='#fffcee';ctx.beginPath();ctx.arc(x,y,size*.54,0,2*Math.PI);ctx.fill();
      if(r>5||pulse>0){
        ctx.beginPath();ctx.moveTo(x,y-size*1.8);
        ctx.quadraticCurveTo(x+1,y-1,x+size*1.12,y);ctx.quadraticCurveTo(x+1,y+1,x,y+size*1.8);
        ctx.quadraticCurveTo(x-1,y+1,x-size*1.12,y);ctx.quadraticCurveTo(x-1,y-1,x,y-size*1.8);ctx.fill();
      }
      if(pulse&&!reduced){
        ctx.strokeStyle='rgba('+color+','+pulse*.8+')';
        ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,9+(1-pulse)*29,0,Math.PI*2);ctx.stroke();
      }
    });
    cancelAnimationFrame(starsFrame);
    if(active || lit) starsFrame=requestAnimationFrame(paint);
  }
  function stop(){
    serial++;
    active=false;
    if(current){
      current.src.onended=null;
      current.src.stop();current=null;
    }
    next=0;
    listen.classList.remove('playing');
    listen.style.removeProperty('--progress');
    label('listen',labelText);
    caption.textContent=idleText;
    paint(performance.now());
  }
  async function startAudio(){
    try{
      audio ||= new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state!=='running') await audio.resume();
      return true;
    }catch{
      caption.textContent='这里没法播放。点「带走」能下载曲子。';
      return false;
    }
  }
  function play(samples,after=0,gain=1) {
    const buf=audio.createBuffer(samples.length,samples[0].length,RoofMusic.rate);
    samples.forEach((xs,i)=>buf.copyToChannel(xs,i));
    const src=audio.createBufferSource(),vol=audio.createGain();
    vol.gain.value=gain;src.buffer=buf;src.connect(vol);vol.connect(audio.destination);
    const at=audio.currentTime+after+.035;
    src.start(at);
    return {src,at,phase:-1};
  }
  async function begin(){
    if(active){stop();return;}
    const id=++serial;
    if(!await startAudio()||id!==serial) return;
    track ||= RoofMusic.render(song);
    current=play(track);
    current.src.onended=stop;
    active=true;
    listen.classList.add('playing');
    label('listen','停一下');
    paint(performance.now());
  }
  async function hit(i){
    if(performance.now()-touchedAt<70 && touched===i)return;
    touched=i;touchedAt=performance.now();
    if(!await startAudio()||!points[i])return;
    const p=points[i];
    play([RoofMusic.pluck(p.note.pitch,p.note.voice)],0,active? .18:.37);
    p.shine=performance.now();paint(performance.now());
  }
  $('cat').onclick=async()=>{
    if(performance.now()-touchedAt<1100)return;
    touchedAt=performance.now();
    if(!await startAudio())return;
    const base=StarScore.decode(codes[0]).key;
    [12,19,16].forEach((n,i)=>play([RoofMusic.pluck(base+n,'bell')],i*.19,.23));
    if(!active){
      caption.textContent='……尾巴碰到琴键了。';
      clearTimeout(tipTimer);
      tipTimer=setTimeout(()=>{if(!active)caption.textContent=idleText;},2400);
    }
  };
  function display(fragment,own=false) {
    const parts=fragment.length<=25?fragment.split('.'):[];
    const valid=parts.length>=1&&parts.length<=2&&parts.every(k=>StarScore.decode(k));
    const demo=!valid;
    codes=valid?parts:[catLetter];
    const pair=codes.length===2;
    track=null;
    song=RoofMusic.arrange(codes.map(StarScore.decode));
    idleText=demo&&fragment?'谱码不全，先听听这封示范信。':'轻触星星，也能自己弹';
    labelText=pair?'听合奏':demo?'听菜猫弹':'听这封信';
    $('letter').textContent=pair?'两句话，两条星轨，最后一起落下。':
      demo?'今晚的月亮，像被谁咬了一口？':own?'前半段是你的话，后半段归我。':'有人把一句话，藏在星星里寄给你。';
    label('write',pair?'再回一颗星':own?'寄给朋友':demo?'写一句话':'回一颗星');
    $('again').hidden=demo;
    $('again').textContent=own&&!pair?'给自己回一颗星':'另寄一封';
    $('again').onclick=()=>compose(own&&!pair);
    $('write').onclick=own&&!pair?take:()=>compose(!demo);
    stop();
    layout();
  }
  let answering=false;
  function open(write,title) {
    stop();$('heading').textContent=title;
    $('compose').hidden=!write;$('take').hidden=write;
    paper.showModal();
  }
  function compose(reply){
    answering=reply;
    $('tip').textContent=reply?(codes.length===2?'这次接蓝色那段。先前的合奏仍在原链接里。':'用你的一句话，跟来信合奏。'):'我会按字和停顿，给这句话谱一段曲子。';
    words.value='';words.setCustomValidity('');
    open(true,reply?'回一颗星':'寄一颗星');words.focus();
  }
  $('compose').onsubmit=e=>{
    e.preventDefault();
    const code=StarScore.compose(words.value.trim());
    if(!code){words.setCustomValidity('写几个字吧，只有符号还弹不出旋律。');words.reportValidity();return;}
    const id=answering?codes[codes.length-1]+'.'+code:code;
    paper.close();
    try{history.pushState(null,'','#'+id);}catch{location.hash=id;}
    display(id,true);
    begin();
  };
  words.oninput=()=>words.setCustomValidity('');
  paper.onclose=()=>{words.value='';};
  paper.querySelector('.close').onclick=()=>paper.close();
  function take(){
    const pair=codes.length===2;
    $('url').value=site+'#'+codes.join('.');
    $('guide').textContent=pair?'发给朋友，就能听见你们的合奏。':'把链接发给朋友，等对方回一颗星。';
    $('copied').textContent='链接里只有音符，留好链接，哪天都能听。';
    $('commands').replaceChildren(document.createTextNode('点一下复制，发给菜猫就能听她重奏。'));
    for(const k of (pair ? [codes.join('.'), ...codes] : codes)) {
      const btn=document.createElement('button');
      btn.textContent=k.includes('.')?'复制双星合奏口令':'菜猫，弹星星 '+k;
      btn.onclick=()=>{btn.textContent='菜猫，弹星星 '+k;copy(btn.textContent,btn);};
      $('commands').append(btn);
    }
    $('take').querySelector('details').open=false;
    open(false,pair?'带走合奏':'带走这封信');
  }
  async function copy(value,el){
    try{
      await navigator.clipboard.writeText(value);
      $('copied').textContent='复制好了。';
    }catch{
      if(el===$('url')){el.focus();el.select();}else{
        const range=document.createRange();range.selectNodeContents(el);
        getSelection().removeAllRanges();getSelection().addRange(range);
      }
      $('copied').textContent='长按选中的文字就能复制。';
    }
  }
  $('save').onclick=()=>{
    track ||= RoofMusic.render(song);
    const a=document.createElement('a');
    const file=URL.createObjectURL(RoofMusic.wav(track));
    a.href=file;a.download=codes.length===2?'星星回信 · 合奏.wav':'星星回信.wav';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(file),60000);
  };
  $('copy').onclick=()=>copy($('url').value,$('url'));
  $('url').onclick=()=> $('url').select();
  $('share').onclick=take;
  listen.onclick=begin;
  window.addEventListener('resize',layout);
  window.addEventListener('hashchange',()=>{paper.close();display(location.hash.slice(1));});
  window.addEventListener('pagehide',stop);
  display(location.hash.slice(1));
})();
