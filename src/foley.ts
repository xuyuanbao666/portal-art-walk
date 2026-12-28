import {BONE_INDEX, NIB, cloneJoints, hasBrush, type BodyPose} from './rig'

// Actor sounds in metres, before the existing 0.28 ambience master.
// Shoe modal frequency, fabric centre, fabric strength, bristle centre,
// near edge of the painted surface and mean delay between room details.
type Material = readonly [number, number, number, number, number, number]
const materials: readonly Material[] = [
  [146, 1020, .087, 1820, .625, 4.6], // atrium floorboards and canvas
  [118,  860, .103, 1340, .747, 4.1], // windmill
  [157, 1430, .080, 1210, .626, 2.8], // pond
  [214,  950, .096,    0,    0, 4.8], // stone arcade
  [128,  775, .112,    0,    0, 2.3], // wooden stage
  [139, 1310, .089, 2100, .564, 3.7], // ink on paper
  [122, 1050, .112,    0,    0, 3.5], // shore
  [163, 1530, .086,    0,    0, 3.1], // paper and card
  [ 92,  720, .104,    0,    0, 4.3], // sand
  [190, 1240, .090,    0,    0, 3.8], // print shop
  [167,  900, .114, 1440, .421, 1.9], // wet street
  [115, 1580, .085,    0,    0, 3.3], // folded paper
]
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v))
const ramp=(a:number,b:number,x:number)=>{
  const u=clamp((x-a)/(b-a))
  return u*u*(3-2*u)
}
const finite=(x:number,fallback:number)=>Number.isFinite(x)?x:fallback
const tracked=['hips','chest','leftHand','rightHand','leftElbow','rightElbow',
  'leftAnkle','rightAnkle','leftToe','rightToe'] as const

// Seeded excitation makes the same performance reproducible offline, and does
// not consume random numbers from the geometry, lights or animation.
function generator(seed:number){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}

function excitation(ctx:AudioContext){
  const b=ctx.createBuffer(1,Math.round(ctx.sampleRate*3.61),ctx.sampleRate)
  const data=b.getChannelData(0),rand=generator(0x54a71)
  let grain=0
  for(let i=0;i<data.length;i++){
    if(i%67===0)grain=.68+.32*rand()
    data[i]=(rand()*2-1)*grain
  }
  return b
}

// A brief broadband contact excites two damped modes. The second, weaker
// contact is the toe rolling down after the heel. Water has an upward glide.
function impact(ctx:AudioContext,hz:number,kind:'shoe'|'drop'|'click'){
  const sr=ctx.sampleRate,shoe=kind==='shoe',water=kind==='drop'
  const b=ctx.createBuffer(1,Math.ceil(sr*(shoe ? .28:water ? .16:.095)),sr)
  const data=b.getChannelData(0),rand=generator(991+Math.round(hz))
  const pole=1-Math.exp(-2*Math.PI*(shoe?720:water?1510:2600)/sr)
  let low=0
  for(let n=0;n<data.length;n++){
    const t=n/sr
    low+=pole*((rand()*2-1)-low)
    const w=2*Math.PI*hz*t*(water?1+1.6*t:1-.074*t)
    const onset=1-Math.exp(-t*(shoe?760:1550))
    const body=(water ? .31:.19)*Math.sin(w)*Math.exp(-t*(water?41:shoe?33:85))
    const edge=.13*Math.sin(2.317*w+.4)*Math.exp(-t*(shoe?72:117))
    const noise=low*(shoe?1.42:.89)*Math.exp(-t*(shoe?26:63))
    const u=t-.055
    const toe=shoe&&u>0?(1-Math.exp(-u*220))*Math.exp(-u*34)*
      (.50*low+.075*Math.sin(2*Math.PI*hz*1.38*u)):0
    data[n]=onset*(body+edge+noise)+toe
  }
  return b
}

type Layer={gain:AudioParam, frequency:AudioParam}
type Foot={raised:boolean,away:number,velocity:number,cooldown:number}
const foot=():Foot=>({raised:false,away:0,velocity:0,cooldown:0})

// Each visit has its own envelope. A quick reversal through a portal cannot
// unmute voices from the previous room or transfer foot contacts across cuts.
class Room {
  private readonly bus:GainNode
  readonly actor:GainNode
  readonly occlusion:BiquadFilterNode
  readonly pan:StereoPannerNode
  readonly fabric:Layer
  readonly brush?:Layer
  readonly material:Material
  readonly sources=new Set<AudioBufferSourceNode>()
  private closing=false
  private readonly rand:()=>number
  private readonly tap:AudioBuffer
  private readonly shoe:AudioBuffer
  private when=0

  constructor(private readonly ctx:AudioContext,master:GainNode,private readonly noise:AudioBuffer,
              readonly index:number){
    this.material=materials[index]
    this.rand=generator(4135+index*1793)
    this.when=.48+1.15*this.rand()
    this.bus=ctx.createGain()
    this.bus.gain.value=0
    this.bus.gain.setTargetAtTime(1,ctx.currentTime,.066)
    this.bus.connect(master)
    this.actor=ctx.createGain()
    this.actor.gain.value=0
    this.occlusion=ctx.createBiquadFilter()
    this.occlusion.type='lowpass'
    this.occlusion.Q.value=-3
    this.occlusion.frequency.value=8000
    this.pan=ctx.createStereoPanner()
    this.actor.connect(this.occlusion).connect(this.pan).connect(this.bus)
    this.fabric=this.layer(this.material[1],.82,.73)
    if(hasBrush(index))this.brush=this.layer(this.material[3],1.06,1.15)
    this.shoe=impact(ctx,this.material[0],'shoe')
    const water=index===2||index===10
    this.tap=impact(ctx,water?(index===2?746:1270):388+index*29,water?'drop':'click')
  }

  private source(buffer:AudioBuffer,rate:number){
    const s=this.ctx.createBufferSource()
    s.buffer=buffer
    s.playbackRate.value=rate
    this.sources.add(s)
    s.onended=()=>{
      s.disconnect()
      this.sources.delete(s)
      if(this.closing&&!this.sources.size)this.bus.disconnect()
    }
    return s
  }

  private layer(hz:number,q:number,rate:number):Layer{
    const f=this.ctx.createBiquadFilter(),g=this.ctx.createGain(),s=this.source(this.noise,rate)
    f.type='bandpass';f.Q.value=q;f.frequency.value=hz
    g.gain.value=0
    s.loop=true
    s.connect(f).connect(g).connect(this.actor)
    s.start(this.ctx.currentTime,this.rand()*this.noise.duration)
    return {gain:g.gain,frequency:f.frequency}
  }

  private strike(buffer:AudioBuffer,level:number,rate:number,delay:number,pan?:number){
    const s=this.source(buffer,rate),g=this.ctx.createGain()
    g.gain.value=level
    s.connect(g)
    if(pan===undefined)g.connect(this.actor)
    else{
      const p=this.ctx.createStereoPanner()
      p.pan.value=clamp(pan,-1,1)
      g.connect(p).connect(this.bus)
    }
    s.start(this.ctx.currentTime+delay)
  }

  // Short swept noise bursts. The envelope and spectral shape follow the
  // surface: airy paper, a harder edge, rolling surf or a soft fabric tail.
  private burst(hz:number,to:number,span:number,peak:number,delay:number,pan?:number,attack=.21){
    const s=this.source(this.noise,.78+this.rand()*.38)
    const f=this.ctx.createBiquadFilter(),g=this.ctx.createGain()
    const t=this.ctx.currentTime+delay
    f.type='bandpass';f.Q.value=.66
    f.frequency.setValueAtTime(hz,t)
    f.frequency.exponentialRampToValueAtTime(to,t+span)
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(peak,t+span*attack)
    g.gain.exponentialRampToValueAtTime(.00001,t+span)
    s.connect(f).connect(g)
    if(pan===undefined)g.connect(this.actor)
    else{
      const p=this.ctx.createStereoPanner()
      p.pan.value=clamp(pan,-1,1)
      g.connect(p).connect(this.bus)
    }
    s.start(t,this.rand()*.95)
    s.stop(t+span+.006)
  }

  land(force:number){
    const level=(.38+.58*force)*(.9+.18*this.rand())
    const speed=.92+.16*this.rand()
    this.strike(this.shoe,level,speed,0)
    const rough=this.index===3?1060:this.index===6?650:490
    this.burst(rough,rough*.58,.14,.125*level,.022)
    if(this.index===3||this.index===4){
      this.strike(this.shoe,level*(this.index===3 ? .21:.12),speed*.97,this.index===3 ? .081:.048)
    }
  }

  touch(strength:number){
    this.burst(this.material[3]*.91,940,.082,.056*strength,0,undefined,.09)
  }

  environment(dt:number){
    this.when-=dt
    if(this.when>0)return
    const r=this.rand,pan=r()*1.35-.675,v=.84+.27*r()
    const level=(.8+.36*r())*([2,10].includes(this.index)?1.04:1.28)
    this.when=this.material[5]*(.65+.8*r())
    switch(this.index){
      case 0: // board flex and easel settling
        this.burst(300*v,189,.56,.095*level,0,pan)
        this.strike(this.tap,.106*level,.67*v,.097,pan)
        break
      case 1: // a passing mill sail and the axle under load
        this.burst(225,510*v,1.48,.112*level,0,pan,.42)
        this.burst(517*v,232,.67,.058*level,.42,pan*.6)
        break
      case 2: // pond droplets, followed occasionally by a second ripple
        this.burst(1100,485,.38,.040*level,0,pan,.08)
        this.strike(this.tap,.146*level,v,.016,pan)
        if(r()<.6)this.strike(this.tap,.081*level,.81+.4*r(),.12+r()*.19,pan-.09)
        break
      case 3: // a short, receding flutter under the arches
        for(let j=0;j<4;j++)this.burst(470*v,1080*v,.29,.084*level*(1-.14*j),j*.143,pan+j*.11)
        break
      case 4: // scattered wick crackles
        for(let j=0;j<3;j++)this.burst(1870*v,650,.081,.064*level/(1+j),j*(.04+r()*.12),pan,.08)
        break
      case 5: // leaves brushing the bank
        this.burst(980*v,1650,.85,.052*level,0,pan,.32)
        this.burst(1900*v,900,.69,.039*level,.34,pan*.5)
        break
      case 6: // foam breaking and draining back
        this.burst(730*v,1440,1.82,.094*level,0,pan,.38)
        this.burst(1420*v,487,1.02,.086*level,.56,-pan*.64,.28)
        break
      case 7: // edges of stiff collage paper
        this.burst(680,1830*v,.32,.10*level,0,pan,.4)
        this.burst(1590,653,.19,.085*level,.14,pan+.08,.13)
        break
      case 8: // clock escapement and trickling grit
        this.burst(460,1030*v,.89,.063*level,0,pan,.26)
        this.strike(this.tap,.129*level,v,.047,pan)
        this.strike(this.tap,.075*level,.83*v,.162+r()*.11,pan)
        break
      case 9: // the roller and release of a printing press
        this.burst(236,660*v,.76,.116*level,0,pan,.31)
        this.burst(660,1900*v,.24,.074*level,.34,pan*.73)
        this.strike(this.tap,.148*level,.79*v,.38,pan*.73)
        break
      case 10: // drips falling from an awning
        for(let j=0;j<3;j++)this.strike(this.tap,.111*level*(1-.13*j),v*(.76+r()*.4),j*(.067+r()*.157),pan+r()*.27)
        break
      case 11: // folded wings moving across the page
        for(let j=0;j<3;j++)this.burst(1540*v,487,.32,.081*level*(1-.17*j),j*(.16+.04*r()),pan-j*.13,.34)
        break
    }
  }

  release(){
    if(this.closing)return
    this.closing=true
    const t=this.ctx.currentTime
    this.bus.gain.setTargetAtTime(0,t,.024)
    for(const s of this.sources)s.stop(t+.18)
  }
}

export class Foley {
  private readonly noise:AudioBuffer
  private readonly previous=cloneJoints()
  private readonly nib=NIB.clone()
  private readonly lastNib=NIB.clone()
  private room?:Room
  private feet=[foot(),foot()]
  private wet=false
  private cooldown=0
  private lastTime=NaN
  private lastClip=''

  constructor(private readonly ctx:AudioContext,private readonly master:GainNode){
    this.noise=excitation(ctx)
  }

  private forget(){
    this.lastTime=NaN
    this.lastClip=''
    this.wet=false
    this.cooldown=0
  }

  private contact(room:Room,side:number,amount:number,speed:number,dt:number){
    const f=this.feet[side]
    f.cooldown-=dt
    if(amount<.28)f.raised=true
    if(!f.raised)return
    f.away+=dt
    f.velocity=Math.max(speed,f.velocity*Math.exp(-dt*4.2))
    if(amount<.55)return
    // The heel can roll while the sole stays put. Avoid inventing a footfall
    // for that contact change, for the opening pose, or on a time discontinuity.
    if(f.away>.055&&f.velocity>.205&&f.cooldown<=0){
      room.land(ramp(.2,1.72,f.velocity))
      f.cooldown=.19
    }
    f.raised=false
    f.away=0
    f.velocity=0
  }

  update(i:number,pose:BodyPose|undefined,distance:number,pan:number,dt:number,active:boolean){
    if(this.ctx.state==='closed')return
    if(!active||!Number.isInteger(i)||!materials[i]){
      this.dispose()
      return
    }
    const now=this.ctx.currentTime
    if(this.room?.index!==i){
      this.dispose()
      this.room=new Room(this.ctx,this.master,this.noise,i)
    }
    const room=this.room
    dt=finite(dt,0)
    room.environment(clamp(dt,0,.15))
    const d=clamp(finite(distance,20),0,20)
    const gain=(1-ramp(6.2,11.2,d))/(1+.41*Math.max(0,d-.65)**1.56)
    room.actor.gain.setTargetAtTime(pose?gain:0,now,.052)
    room.occlusion.frequency.setTargetAtTime(9400/(1+.31*d),now,.081)
    room.pan.pan.setTargetAtTime(clamp(finite(pan,0),-1,1)*.94,now,.048)
    if(!pose||gain<=.001){
      room.fabric.gain.setTargetAtTime(0,now,.05)
      room.brush?.gain.setTargetAtTime(0,now,.04)
      this.forget()
      return
    }

    const p=pose.p,prev=this.previous
    if(room.brush)this.nib.copy(NIB).applyMatrix4(pose.skin[BONE_INDEX.leftHand])
    const elapsed=pose.time-this.lastTime
    const reset=!Number.isFinite(elapsed)||elapsed<-.001||elapsed>.24||dt<=0||dt>.18||
      this.lastClip!==pose.clip||p.hips.distanceToSquared(prev.hips)>.36
    if(reset){
      this.feet=[foot(),foot()]
      this.wet=false
      this.cooldown=0
      room.fabric.gain.setTargetAtTime(0,now,.06)
      room.brush?.gain.setTargetAtTime(0,now,.038)
    }else{
      const inv=1/dt
      const left=p.leftHand.distanceTo(prev.leftHand),right=p.rightHand.distanceTo(prev.rightHand)
      const elbows=p.leftElbow.distanceTo(prev.leftElbow)+p.rightElbow.distanceTo(prev.rightElbow)
      const torso=p.chest.distanceTo(prev.chest)+p.hips.distanceTo(prev.hips)
      const motion=clamp((.30*(left+right)+.24*elbows+.57*torso)*inv,0,4.2)
      const activity=clamp(pose.active)
      const rustle=ramp(.036,1.57,motion)**.64*(.47+.53*activity)
      const [ ,fabricHz,fabricLevel,brushHz,edge]=room.material
      const clothBoost=i===7||i===8?1.24:i===4?1:1.10
      room.fabric.gain.setTargetAtTime(fabricLevel*clothBoost*rustle,now,.062)
      room.fabric.frequency.setTargetAtTime(fabricHz*(.76+.5*rustle),now,.092)

      this.contact(room,0,pose.leftContact,inv*Math.max(p.leftAnkle.distanceTo(prev.leftAnkle),
        p.leftToe.distanceTo(prev.leftToe)*.72),dt)
      this.contact(room,1,pose.rightContact,inv*Math.max(p.rightAnkle.distanceTo(prev.rightAnkle),
        p.rightToe.distanceTo(prev.rightToe)*.72),dt)

      if(room.brush){
        // The actor holds the brush in her anatomical left hand. The painted
        // plane is inferred from local tip reach; a retreat lifts the nib.
        const tip=this.nib,q=this.lastNib
        const sweep=inv*Math.hypot(tip.x-q.x,tip.y-q.y,.24*(tip.z-q.z))
        const pressure=ramp(edge,edge+.105,tip.z)*ramp(.025,.39,activity)
        const stroke=(ramp(.018,1.52,sweep)**.52)*pressure
        const strength=i===10 ? .19:i===5 ? .149:.138
        room.brush.gain.setTargetAtTime(strength*stroke,now,.028)
        room.brush.frequency.setTargetAtTime(brushHz*(.72+.44*clamp(sweep/1.9)),now,.043)
        this.cooldown-=dt
        if(this.wet&&pressure<.15)this.wet=false
        if(!this.wet&&pressure>.64){
          if(this.cooldown<=0&&sweep>.11)room.touch(.45+.55*clamp(sweep))
          this.wet=true
          this.cooldown=.32
        }
      }
    }

    for(const name of tracked)prev[name].copy(p[name])
    if(room.brush)this.lastNib.copy(this.nib)
    this.lastTime=pose.time
    this.lastClip=pose.clip
  }

  // Leave the shared context and master intact. Updating again is supported.
  dispose(){
    this.room?.release()
    this.room=undefined
    this.forget()
  }
}
