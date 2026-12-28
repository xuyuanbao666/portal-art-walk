import {doors} from './door'
import {Foley} from './foley'
import {worlds} from './render'
import * as T from 'three'
import type {Travel} from './travel'

// No audio files: a stereo field of wind, rain, surf, birds and individual footfalls.
export class Ambience{
  private ctx?:AudioContext
  private listening=false
  private performer?:Foley
  private at=new T.Vector3()
  private bus?:GainNode
  private noise?:AudioBuffer
  private voices:{vol:GainNode,pan:StereoPannerNode}[]=[]
  muted=false
  private foot=.43
  private walked=new T.Vector3()
  private lastRoom=-1
  private chirp=3
  capture(){
    this.start()
    const output=this.ctx!.createMediaStreamDestination()
    this.bus!.connect(output)
    return output.stream
  }
  // Device discovery and noise synthesis can take a full camera beat.
  // Prepare a silent graph during the loading screen. The first gesture
  // still owns playback, including on browsers with autoplay restrictions.
  prepare(){
    if(this.ctx||typeof AudioContext==='undefined')return
    try{
      const ctx=new AudioContext()
      if(ctx.state==='running')void ctx.suspend().catch(()=>{})
      this.connect(ctx)
    }catch{this.ctx=undefined}
  }
  start(context?:AudioContext){
    if(context){
      if(this.ctx&&this.ctx!==context)void this.ctx.close().catch(()=>{})
      this.connect(context)
    }else{
      if(!this.ctx)this.prepare()
      if(!this.ctx){this.muted=true;return}
      void this.ctx.resume().catch(()=>{})
    }
    this.listening=true
  }
  private connect(ctx:AudioContext){
    this.ctx=ctx
    this.voices.length=0
    const main=this.bus=ctx.createGain();main.gain.value=this.muted?0:.28;main.connect(ctx.destination)
    this.performer=new Foley(ctx,main)
    const noise=this.noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
    const data=noise.getChannelData(0)
    for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
    for(let i=0;i<12;i++){
      const s=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),pan=ctx.createStereoPanner(),vol=ctx.createGain()
      bp.type=i===10||i===6?'lowpass':'bandpass'
      bp.frequency.value=[164,720,1230,440,162,582,840,330,190,645,4500,264][i]
      bp.Q.value=i===10?.2:i===6?.84:1.03
      vol.gain.value=0;s.buffer=noise;s.loop=true;s.playbackRate.value=.62+i*.059
      s.connect(bp).connect(vol).connect(pan).connect(main);s.start(0,i*.419)
      this.voices.push({vol,pan})
    }
  }
  mute(value:boolean){
    this.muted=value
    if(this.ctx&&this.bus)this.bus.gain.setTargetAtTime(value?0:.28,this.ctx.currentTime,.075)
  }
  private footfall(i:number){
    const ctx=this.ctx!,t=ctx.currentTime
    const gain=ctx.createGain(),s=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    s.buffer=this.noise!
    filter.type='lowpass';filter.frequency.value=[1,2,5,6,8].includes(i)?620:300
    gain.gain.setValueAtTime(.001,t)
    gain.gain.exponentialRampToValueAtTime(.41,t+.009)
    gain.gain.exponentialRampToValueAtTime(.0001,t+.29)
    s.connect(filter).connect(gain).connect(this.bus!);s.start(t,Math.random()*4,.3)
  }
  update(p:Travel,t:number,dt:number,active:boolean){
    if(!this.listening||!this.ctx||!this.bus)return
    const root=worlds[p.i]?.portrait
    if(root){
      const pose=root.userData.pose
      this.at.copy(pose.p.chest).applyMatrix4(root.matrixWorld).sub(p.p)
      const pan=Math.sin(Math.atan2(this.at.x,-this.at.z)+p.yaw)
      this.performer?.update(p.i,pose,this.at.length(),pan,dt,active&&!this.muted)
    }
    if(this.muted)return
    const now=this.ctx.currentTime
    const levels=Array(12).fill(0),pans=Array(12).fill(0)
    levels[p.i]=1
    for(const d of doors[p.i]){
      const q=d.local(p.p)
      const falloff=Math.hypot(q.z,Math.max(0,Math.abs(q.x)-1.4))
      if(falloff>5)continue
      const w=.5*(1-falloff/5)**2
      levels[d.other.i]+=w;levels[p.i]-=w
      pans[d.other.i]=Math.sin(Math.atan2(d.x-p.p.x,p.p.z-d.z)+p.yaw)*.82*Math.min(1,falloff)
    }
    for(const [i,v] of this.voices.entries()){
      const amt=[.22,.18,.15,.28,.24,.23,.34,.19,.37,.25,.135,.20][i]
      const wave=i===6?.65+.35*Math.sin(1.09*t):.85+.15*Math.sin(t*.61+i)
      v.vol.gain.setTargetAtTime(active?levels[i]*amt*wave:0,now,.14)
      v.pan.pan.setTargetAtTime(pans[i],now,.14)
    }
    if(!active){this.lastRoom=-1;return}
    // Count the actual travelled distance. The camera slows down to watch a
    // gesture, and the portal transfer itself must not produce a footstep.
    const dx=this.lastRoom===p.i?Math.hypot(p.p.x-this.walked.x,p.p.z-this.walked.z):0
    this.walked.copy(p.p);this.lastRoom=p.i
    if((p.auto||p.vel.lengthSq()>.001)&&dx<.54)this.foot-=dx
    if(this.foot<=0&&p.p.y<=1.68){this.footfall(p.i);this.foot=.96}
    this.chirp-=dt
    if(this.chirp<=0&&[2,5,6].includes(p.i)){
      this.chirp=2+5*Math.random()
      for(let j=0;j<2;j++){
        const o=this.ctx.createOscillator(),a=this.ctx.createGain(),st=now+.137*j
        o.frequency.setValueAtTime(2400+Math.random()*600,st)
        o.frequency.exponentialRampToValueAtTime(4070,st+.052)
        o.frequency.exponentialRampToValueAtTime(2950,st+.105)
        a.gain.setValueAtTime(.0001,st);a.gain.exponentialRampToValueAtTime(.028,st+.022)
        a.gain.exponentialRampToValueAtTime(.0001,st+.105)
        o.connect(a).connect(this.bus);o.start(st);o.stop(st+.118)
      }
    }
  }
}
