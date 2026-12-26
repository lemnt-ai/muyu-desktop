// Original short percussion effect (no song/sample). Reusable buffer and one audio context.
let ctx: AudioContext | undefined, buffer: AudioBuffer | undefined, lastAt = -Infinity;
export function unlockAudio() {
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume().catch(()=>{}); } catch { /* unavailable */ }
}
export function playKnock(volume: number, combo: number) {
  unlockAudio();
  if (!ctx || ctx.state !== 'running' || ctx.currentTime-lastAt<0.055 || volume<=0) return;
  lastAt=ctx.currentTime;
  if (!buffer) {
    const size=Math.floor(ctx.sampleRate*0.31); buffer=ctx.createBuffer(1,size,ctx.sampleRate);
    const samples=buffer.getChannelData(0); let seed=104729;
    for(let i=0;i<size;i++){
      const t=i/ctx.sampleRate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=(seed/4294967296)*2-1;
      const attack=Math.min(1,t/0.002);
      samples[i]=attack*(0.43*Math.sin(2*Math.PI*490*t)*Math.exp(-t*32)+0.23*Math.sin(2*Math.PI*880*t)*Math.exp(-t*48)+0.14*Math.sin(2*Math.PI*1730*t)*Math.exp(-t*75)+noise*0.13*Math.exp(-t*190));
    }
  }
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=buffer; source.playbackRate.value=1+Math.min(combo,30)*0.003;
  gain.gain.value=Math.min(1,volume/100)*0.75;source.connect(gain);gain.connect(ctx.destination);
  source.onended=()=>{source.disconnect();gain.disconnect();};source.start();
}
