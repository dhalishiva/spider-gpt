// Short synthesized effects. Audio starts with the first user gesture.
let ctx,noise;
export function enable(){
  try {
    if(!ctx){
      ctx=new AudioContext();
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(ctx.state==='suspended')ctx.resume();
  } catch {}
}
export function effect(name){
  if(!ctx||ctx.state!=='running')return;
  const [from,to,duration,vol,type]={
    foot:[180,55,.07,.055,'noise'],land:[220,60,.125,.15,'noise'],
    ring:[1150,1940,.145,.035,'sine'],swing:[3900,275,.52,.105,'noise'],
    jump:[360,1450,.24,.047,'noise'],slide:[700,270,.45,.055,'noise'],
    crash:[1550,55,.54,.32,'noise'],launch:[180,780,.22,.047,'sine'],
    train:[310,95,.75,.09,'noise']
  }[name];
  const t=ctx.currentTime,g=ctx.createGain();
  let src,f;
  if(type==='noise'){
    src=ctx.createBufferSource();src.buffer=noise;
    const filter=ctx.createBiquadFilter();filter.type='lowpass';
    f=filter.frequency;src.connect(filter);filter.connect(g);
  }else{src=ctx.createOscillator();f=src.frequency;src.connect(g)}
  f.setValueAtTime(from,t);f.exponentialRampToValueAtTime(to,t+duration);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.009);
  g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  g.connect(ctx.destination);src.start(t);src.stop(t+duration+.01);
}
