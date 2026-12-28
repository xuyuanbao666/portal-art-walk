// Non-musical movement and room acoustics. Only unlock after a gesture.
export function environment(s){
 let ctx,out,pan,wind,grain,last=-1,paced=0
 function awaken(){
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio||!s.sound)return
   try{
     if(!ctx){
       ctx=new Audio()
       out=ctx.createGain();out.gain.value=.65;out.connect(ctx.destination)
       grain=ctx.createBuffer(1,45056,22050)
       const data=grain.getChannelData(0)
       for(let i=0;i<data.length;i++)data[i]=Math.random()-.5
       const src=ctx.createBufferSource();src.buffer=grain;src.loop=true
       pan=ctx.createBiquadFilter();pan.type='lowpass';pan.frequency.value=390;pan.Q.value=.42
       wind=ctx.createGain();wind.gain.value=.064
       src.connect(pan);pan.connect(wind);wind.connect(out);src.start()
     }
     if(ctx.state!=='running')void ctx.resume().catch(()=>{})
   }catch{}
 }
 function refresh(){
   const off=!s.sound||document.hidden
   if(!ctx){if(!off&&s.active)awaken();return}
   out.gain.setTargetAtTime(off?0:.65,ctx.currentTime,.05)
   if(!off)awaken()
 }
 function burst(level,begin,peak,length){
   if(!ctx||!s.sound||ctx.state!=='running')return
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
   source.buffer=grain;source.loop=false
   const start=ctx.currentTime
   filter.type='lowpass';filter.frequency.setValueAtTime(begin,start)
   filter.frequency.exponentialRampToValueAtTime(peak,start+length*.34);filter.frequency.exponentialRampToValueAtTime(begin*.67,start+length)
   gain.gain.setValueAtTime(.00001,start);gain.gain.linearRampToValueAtTime(level,start+length*.187);gain.gain.exponentialRampToValueAtTime(.00001,start+length)
   source.connect(filter);filter.connect(gain);gain.connect(out)
   source.start(start,Math.random()*.95,length)
   source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect()}
 }
 return {awaken,refresh,frame(dt){
    if(!ctx||!s.sound||s.panel)return
    if(s.room!==last){
      pan.frequency.setTargetAtTime([340,650,920,270,430,700,1070,320,760,490,2700,310][s.room],ctx.currentTime,.56)
      wind.gain.setTargetAtTime([.045,.056,.078,.042,.019,.061,.103,.035,.07,.039,.071,.042][s.room],ctx.currentTime,.7)
      if(last>=0)burst(.21,400,2980,.94)
      last=s.room
    }
    paced+=Math.min(.22,Math.abs(s.speed)*dt)
    if(paced>.85){paced%=.85;burst(.19,156,610,.156)}
 }}
}
