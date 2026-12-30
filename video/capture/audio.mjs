// Rebuilds the game's own synth sounds from the recorded calls. Mirrors tone(), noise() and audioReady() in src/audio/engine.js.
export async function renderAudio(ev, sounds, seconds, gain = 5) {
  const base64 = await ev(`(async(list,seconds,level)=>{
    const rate=48000,ctx=new OfflineAudioContext(2,Math.ceil(seconds*rate)||1,rate),bus=ctx.createGain(),limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=12;limiter.attack.value=.003;limiter.release.value=.16;bus.gain.value=level;bus.connect(limiter).connect(ctx.destination);
    for(const s of list){const gain=ctx.createGain(),now=s.at;
      if(s.kind==="tone"){const osc=ctx.createOscillator();osc.type=s.type;osc.frequency.setValueAtTime(s.freq,now);osc.frequency.exponentialRampToValueAtTime(Math.max(30,s.freq*s.slide),now+s.duration);
        gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(s.volume,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+s.duration);osc.connect(gain).connect(bus);osc.start(now);osc.stop(now+s.duration+.02);}
      else{const buffer=ctx.createBuffer(1,Math.ceil(rate*s.duration),rate),data=buffer.getChannelData(0),source=ctx.createBufferSource();for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);source.buffer=buffer;gain.gain.value=s.volume;source.connect(gain).connect(bus);source.start(now);}}
    const out=await ctx.startRendering(),L=out.getChannelData(0),R=out.getChannelData(1),n=L.length,b=new DataView(new ArrayBuffer(44+n*4)),w=(o,t)=>[...t].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));
    w(0,"RIFF");b.setUint32(4,36+n*4,true);w(8,"WAVEfmt ");b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,2,true);b.setUint32(24,rate,true);b.setUint32(28,rate*4,true);b.setUint16(32,4,true);b.setUint16(34,16,true);w(36,"data");b.setUint32(40,n*4,true);
    for(let i=0;i<n;i++){b.setInt16(44+i*4,Math.max(-1,Math.min(1,L[i]))*32767,true);b.setInt16(46+i*4,Math.max(-1,Math.min(1,R[i]))*32767,true);}
    const bytes=new Uint8Array(b.buffer);let text="";for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(text);
  })(${JSON.stringify(sounds)},${seconds},${gain})`);
  return Buffer.from(base64, "base64");
}
