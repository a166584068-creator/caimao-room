// Beats and pitches live in the score. Only the players and the arrangement change here.
globalThis.RoofMusic = (() => {
  "use strict";
  const rate = 32000;
  function arrange(parts) {
    const two = parts.length === 2, bpm = two ? Math.round((parts[0].bpm + parts[1].bpm) / 2) : parts[0].bpm;
    const beat = 60 / bpm, notes = [], stars = [], base = parts[0].key;
    function note(t, p, d, voice, volume, pan) {
      notes.push({at:t * beat, pitch:p, life:d * beat, voice, volume, pan});
    }
    function lead(t, p, d, v, side, tail=false) {
      const voice = side ? 'bell' : 'felt';
      const pan = two ? (side ? .32 : -.32) : (p-base-8)/34;
      note(t, p, d, voice, v*(tail? .72:1), pan);
      stars.push({at:t * beat, pitch:p, side, voice, tail});
    }
    // A letter is two bars followed by the cat playing a variation of the first bar.
    // With two letters, let each finish speaking before the two hands meet in the coda.
    parts.forEach((s,i) => {
      for (let [t,p,d,v] of s.tune) {
        if (!two || t < 8) lead(t + i*8,p - s.key + base,d,v,i);
      }
    });
    if (two) {
      for (const [t,p,d,v] of parts[0].tune) {
        if (t>=8 && t<12) lead(8+t,p,d,v,0,true);
      }
      for (const [t,p,d,v] of parts[1].tune) {
        if (t>=8 && t<11.5) lead(8.5+t,p-parts[1].key+base+12,Math.min(d,11.5-t),v,1,true);
        if (t>=12) lead(8+t,p-parts[1].key+base,d,v,1,true);
      }
      lead(20,base+4,1,.82,0,true);
      lead(21,base+7,.8,.8,0,true);
      lead(22,base,1.9,.95,0,true);
    }
    const last = parts[parts.length-1];
    const chords = two ? [...parts[0].bass.slice(0,2), ...parts[0].bass.map(([t,ps])=>[t+8,ps])] : parts[0].bass;
    for (const [t,ps] of chords) {
      const final = t===(two?20:12);
      const tones = final ? last.bass[last.bass.length - 1][1].map(p=>p-last.key+base) : ps;
      const width = (t%8===0 && t>=(two?16:8)) || t%8===2 ? 2 : 4;
      note(t,tones[0]-24,width,'low',.7,0);
      for (const [i,n] of [2,1,3,2,4,3,1].entries()) {
        if ((i+1)*.5>=width) break;
        note(t+.5*(i+1),tones[n]-12,.95,'felt',.27*(i%2? .77:1),i%2? .45:-.35);
      }
    }
    return {stars:stars.sort((a,b)=>a.at-b.at),notes,beat,duration:(two?24:16)*beat+1.15};
  }
  // Short wooden attack, separate decays for the body and the bright overtones.
  function pluck(pitch,voice) {
    const freq=440*2**((pitch-69)/12);
    const out = new Float32Array(Math.floor(rate*3.6));
    const partials = voice==='bell' ? [[1,.82,1.85],[1.003,.22,2.25],[2.009,.32,3.9],[4.17,.16,8],[6.3,.08,23]]
      : voice==='felt' ? [[1,.8,1.68],[.998,.24,2],[2.002,.32,3.5],[3.01,.18,6],[5.02,.08,18]]
      : [[1,.8,1.64],[2,.49,2.8],[3,.2,5],[4,.11,10]];
    for (const [ratio,vol,decay] of partials) {
      const w=2*Math.PI*ratio*freq/rate, c=2*Math.cos(w), fade=Math.exp(-decay/rate);
      let x=0,y=Math.sin(w),amp=vol;
      for(let i=0; i<out.length && amp>.0004;i++) {
        out[i]+=x*amp;
        const z=y*c-x; x=y; y=z; amp*=fade;
      }
    }
    for(let i=0;i<480;i++) out[i]*=Math.min(1,i/(voice==='low'?440:145));
    return out;
  }
  function render(song) {
    const size=Math.ceil(rate*song.duration), left=new Float32Array(size),right=new Float32Array(size),samples=new Map();
    for (let n of song.notes) {
      const key=n.pitch+n.voice;
      if(!samples.has(key))samples.set(key,pluck(n.pitch,n.voice));
      const wave=samples.get(key),start=Math.floor(n.at*rate), release=Math.floor(n.life*rate);
      const a=n.volume*Math.sqrt((1-n.pan)*.5), b=n.volume*Math.sqrt((1+n.pan)*.5);
      const damping=Math.exp(-4.8/rate);
      let env=1;
      for(let j=0;j<wave.length && start+j<size;j++) {
        if (j>release) env*=damping;
        const v=wave[j]*env;
        left[start+j]+=a*v;right[start+j]+=b*v;
      }
    }
    // Quiet reflections from opposite sides of the street.
    let peak=.7;
    for(let i=0;i<size;i++) {
      if(i>=1456) left[i]+=right[i-1456]*.14;
      if(i>=1909) right[i]+=left[i-1909]*.13;
      if(i>=9181) {left[i]+=right[i-9181]*.12;right[i]+=left[i-8317]*.11;}
      peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
    }
    for(let i=0;i<size;i++){
      let g=.88/peak*Math.min(1,(size-i)/(rate*.43));
      left[i]*=g;right[i]*=g;
    }
    return [left,right];
  }
  function wav([l,r]) {
    const size=l.length*4, data=new DataView(new ArrayBuffer(44+size));
    function tag(at,word){[...word].forEach((c,i)=>data.setUint8(at+i,c.charCodeAt(0)));}
    tag(0,'RIFF');tag(8,'WAVEfmt ');tag(36,'data');
    for (const [i,n] of [[4,36+size],[16,16],[24,rate],[28,rate*4],[40,size]]) data.setUint32(i,n,true);
    for (const [i,n] of [[20,1],[22,2],[32,4],[34,16]]) data.setUint16(i,n,true);
    for(let i=0;i<l.length;i++){
      data.setInt16(44+4*i,Math.round(l[i]*32767),true);
      data.setInt16(46+4*i,Math.round(r[i]*32767),true);
    }
    return new Blob([data],{type:'audio/wav'});
  }
  return {arrange,render,rate,pluck,wav};
})();
