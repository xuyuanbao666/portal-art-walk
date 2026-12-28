import * as T from 'three'
import {Door,forward,doors} from './door'
import {worlds} from './render'
import {album} from './camellia'
const {sin,cos,exp,max,min,abs,PI}=Math
const clamp=T.MathUtils.clamp, v=new T.Vector3(),up=new T.Vector3(0,1,0)
const angle=(x:number)=>Math.atan2(sin(x),cos(x))
const smoother=(p:number)=>T.MathUtils.smootherstep(p,0,1)
// The camera slows down through each performance. Integrate that varying
// inverse speed first. A spatial easing curve alone would whip the camera
// around as walking speed returns near the end of a close-up.
const delay=6.95
const timedStudy=(x:number)=>{
 const u=clamp(x,0,1)
 const integrated=u+delay*u*u*u*u*(2.5-3*u+u*u)
 return smoother(integrated/(1+.5*delay))
}
export const positionOfPainter=(i:number)=>i===0?[-2.14,-1.68]:[-.95,2.1]
export class Travel{
  i=0
  p=new T.Vector3(0,1.62,3.3)
  vel=new T.Vector3()
  yaw=0
  pitch=.042
  keys=new Set<string>()
  axes=new T.Vector2()
  auto=false
  attention=0
  framing=0
  visitPainting=false
  take=0
  bob=0
  crossings=0
  private from=this.p.clone()
  private fromYaw=0
  private fromPitch=0
  private progress=0
  private next=false
  private rate=0
  private detour:T.Vector3[]=[]
  constructor(public change:(i:number,d?:Door)=>void){}
  reset(){
    this.start(0,0,3.3,0,.042)
    this.change(0)
  }
  start(i:number,x:number,z:number,yaw:number,pitch:number){
    this.p.set(x,1.62,z);this.i=i;this.vel.set(0,0,0);this.keys.clear();this.bob=0
    this.yaw=yaw;this.pitch=pitch;this.auto=false;this.attention=0;this.framing=0;this.visitPainting=false;this.axes.set(0,0)
  }
  cross(q:T.Vector3){
    for(const d of doors[this.i]){
      const a=d.local(this.p),b=d.local(q)
      if((a.z>=0)===(b.z>=0))continue
      const hit=a.clone().lerp(b,a.z/(a.z-b.z))
      if(!d.contains(hit,.08))continue
      if(!worlds[d.other.i]){q.copy(this.p);return}
      const rotation=d.other.yaw+PI-d.yaw
      q.applyMatrix4(d.to)
      if(abs(b.z)<.00001)q.addScaledVector(d.other.normal,a.z>=0?.00002:-.00002)
      this.vel.applyAxisAngle(up,rotation)
      this.yaw=angle(this.yaw+rotation)
      this.i=d.other.i;this.crossings++
      this.p.copy(q)
      this.change(this.i,d)
      return
    }
    this.p.copy(q)
  }
  private collide(q:T.Vector3){
    const bounds=worlds[this.i]?.scene.userData.walkBounds??[-4.4,4.4,-7.5,7.5]
    q.x=clamp(q.x,bounds[0],bounds[1]);q.z=clamp(q.z,bounds[2],bounds[3])
    for(const d of doors[this.i]){
      const b=d.local(q)
      if(abs(b.z)>.34)continue
      const test=Math.abs(b.x)
      const outer=d.form==='moon'?2.46:1.94
      if(test>=outer)continue
      if(!d.contains(b,.17)){
        const a=d.local(this.p)
        if(Math.abs(a.x)>=outer&&Math.abs(a.z)<.34){
          b.x=Math.sign(a.x)*(outer+.001);q.copy(b.applyMatrix4(d.matrix))
        }else if(!d.contains(a,.17)){
          b.z=(a.z>0?1:-1)*.341;q.copy(b.applyMatrix4(d.matrix))
        }else{
          b.x=a.x;q.copy(b.applyMatrix4(d.matrix))
        }
      }
    }
    const actor=worlds[this.i]?.portrait
    if(actor?.userData.pose){
      const marker=v.copy(actor.userData.pose.p.hips).applyMatrix4(actor.matrixWorld)
      const dx=q.x-marker.x,dz=q.z-marker.z,distance=Math.hypot(dx,dz)
      if(distance<.49){
        q.x=marker.x+.49*(distance<.0001?1:dx/distance)
        q.z=marker.z+.49*dz/max(.0001,distance)
      }
    }
    const blocks=worlds[this.i]?.scene.userData.blocks??[]
    for(const [x,z,w,l] of blocks){
      const dx=q.x-x,dz=q.z-z
      if(abs(dx)>=w+.14||abs(dz)>=l+.14)continue
      if(w+.14-abs(dx)<l+.14-abs(dz))q.x=x+(Math.sign(dx)||1)*(w+.14)
      else q.z=z+(Math.sign(dz)||1)*(l+.14)
    }
    q.x=clamp(q.x,bounds[0],bounds[1]);q.z=clamp(q.z,bounds[2],bounds[3])
  }
  turn(x:number,y:number){
    this.yaw=angle(this.yaw-x*.00225);this.pitch=clamp(this.pitch-y*.00225,-1.38,1.38)
  }
  step(dt:number){
    if(this.auto){this.tour(dt);return}
    const k=(key:string)=>+this.keys.has(key)
    this.yaw+=dt*(k('ArrowLeft')-k('ArrowRight'))*1.67
    this.pitch=clamp(this.pitch+dt*(k('ArrowUp')-k('ArrowDown'))*1.24,-1.38,1.38)
    const f=k('KeyW')-k('KeyS')-this.axes.y,r=k('KeyD')-k('KeyA')+this.axes.x
    const speed=(k('ShiftLeft')||k('ShiftRight')?4.85:2.22)/max(1,Math.hypot(f,r))
    const ease=1-exp(-13.5*dt)
    this.vel.x+=((r*cos(this.yaw)-f*sin(this.yaw))*speed-this.vel.x)*ease
    this.vel.z+=((-f*cos(this.yaw)-r*sin(this.yaw))*speed-this.vel.z)*ease
    if(k('Space')&&this.p.y<=1.6201){this.vel.y=3.53;this.keys.delete('Space')}
    this.vel.y-=dt*10.2
    const q=this.p.clone().addScaledVector(this.vel,dt)
    if(q.y<1.62){q.y=1.62;this.vel.y=0}
    this.collide(q);this.cross(q)
    const mag=Math.hypot(this.vel.x,this.vel.z)
    this.rate+=mag*dt*4.8
    this.bob+=(.016*sin(this.rate)*min(1,mag/2.2)-this.bob)*ease
  }
  setTour(on:boolean,continuing=false){
    if(on)this.take++
    this.auto=on;this.attention=0;this.framing=0;this.visitPainting=false;this.keys.clear();this.vel.set(0,0,0)
    this.from.copy(this.p);this.fromPitch=this.pitch;this.fromYaw=this.yaw
    this.next=continuing;this.progress=0
    this.detour.length=0
    if(!on||continuing)return
    const entry=doors[this.i].find(g=>g.other.i===(this.i+11)%12)!
    const d=forward[this.i]
    // Rejoin the central route from a gallery wing or behind a freestanding gate.
    const pt=(x:number,z:number)=>this.detour.push(new T.Vector3(x,1.62,z))
    let x=this.p.x,z=this.p.z
    for(const side of doors[this.i].filter(g=>Math.abs(g.normal.x)>.5)){
      if((x-side.x)*side.normal.x<0){
        const edge=side.z+(z<side.z?-1:1)*(side.form==='moon'?2.84:2.28)
        pt(side.x-side.normal.x*.67,z)
        pt(side.x-side.normal.x*.67,edge);pt(side.x+side.normal.x*.8,edge)
        x=side.x+side.normal.x*.8;z=edge
      }
    }
    if(z>entry.z){
      const bypass=(entry.form==='moon'?2.69:2.17)*(x<-.15&&this.i!==2?-1:1)
      pt(x,entry.z+.78);pt(bypass,entry.z+.78);pt(bypass,entry.z-.91)
      pt(.25,entry.z-1.46)
    }else if(z<d.z+.02){
      const bypass=d.x-(d.form==='moon'?2.72:2.17)
      pt(x,d.z-.83);pt(bypass,d.z-.83);pt(bypass,d.z+.85);pt(d.x,d.z+2.3)
    }else if(z<d.z+1.04&&Math.abs(x-d.x)>1.15){
      pt(x,d.z+1.26);pt(d.x,d.z+2.3)
    }else if(x<-.48&&z>1.44){
      pt(.42,Math.max(3.05,z))
    }
  }
  nextArrival(){
    const d=forward[this.i],dist=this.from.distanceTo(new T.Vector3(d.x,1.62,d.z))
    const focal=this.next?(this.i!==0?.1075*delay:album.complete?.251*2.3:0):
      this.i===0&&this.from.z>2.4?.3865*.78:0
    let approach=0,at=this.p
    for(const q of this.detour){approach+=q.distanceTo(at)/1.83;at=q}
    return approach+max(2.2,dist/(this.i===0?1.21:1.46))*(1+focal)
  }
  private tour(dt:number){
    if(this.detour.length){
      const next=this.detour[0],delta=v.copy(next).sub(this.p)
      const distance=delta.length()
      this.yaw=angle(this.yaw+angle(-Math.atan2(delta.x,-delta.z)-this.yaw)*(1-exp(-dt*4.3)))
      this.pitch+=(.04-this.pitch)*(1-exp(-dt*3.5))
      this.p.addScaledVector(delta,min(1,dt*1.83/max(distance,.0001)))
      if(distance<.022){
        this.p.copy(next);this.detour.shift()
        this.from.copy(this.p);this.fromPitch=this.pitch;this.fromYaw=this.yaw
      }
      return
    }
    const i=this.i,d=forward[i],dist=this.from.distanceTo(new T.Vector3(d.x,1.62,d.z))
    const arriving=this.next&&i!==0
    const painting=this.next&&i===0&&album.complete
    const initial=!this.next&&i===0&&this.from.z>2.4
    const u0=this.progress
    const spotlight=arriving?smoother((u0-.024)/.050)*smoother((.184-u0)/.055):
      painting?smoother((u0-.34)/.16)*smoother((.747-u0)/.146):
      initial?smoother((u0-.11)/.2)*smoother((.72-u0)/.247):0
    this.visitPainting=painting
    this.framing=arriving?timedStudy((u0-.024)/.050)*timedStudy((.184-u0)/.055):spotlight
    const portrait=arriving&&[1,5,8,10,11].includes(i)
    this.attention=portrait?.78*smoother((u0-.052)/.022)*smoother((.121-u0)/.039):initial?.45*spotlight:0
    const tempo=1/(1+spotlight*(painting?2.3:initial?.78:delay))
    this.progress+=dt*tempo/max(2.2,dist/(i===0?1.21:1.46))
    const u=this.progress,bend=sin(PI*min(1,u)),wave=bend*bend
    const q=v.copy(this.from)
    const f=this.next?u:u*u*(2-u)
    q.z=T.MathUtils.lerp(this.from.z,d.z,f)
    q.x=T.MathUtils.lerp(this.from.x,d.x,smoother(u))-.24*wave
    if(painting)q.x+=1.68*sin(PI*smoother((u-.08)/.84))**2
    if(arriving){
      const off=[0,-1.1,.39,.39,.17,.54,.27,.2,.42,.11,.41,.27][i]
      q.x+=this.framing*(off+.27*(u-.103)/.084)
    }
    q.y=T.MathUtils.lerp(this.from.y,1.62,smoother(u))+.038*wave
    const lookAtPainter=(this.next&&[1,3,5,7,10].includes(i))?exp(-((u-.177)**2)/.0094):0
    const ahead=smoother(min(1,u+.27))
    const target=-Math.atan2((d.x-this.from.x)*(ahead-smoother(u))+.24*wave,max(1.2,min(2.86,q.z-d.z)))
    let yaw=target+lookAtPainter*.814
    const vista=exp(-((u-.395)**2)/.035)
    yaw+=[0,.35,.83,.27,.45,.48,.75,.45,.41,.32,.75,.17][i]*vista
    if(i===0)yaw+=.32*exp(-((u-.31)**2)/.022)
    const start=smoother(u*4.4)
    this.yaw=angle(this.fromYaw+angle(yaw-this.fromYaw)*start)
    this.pitch=T.MathUtils.lerp(this.fromPitch,.042+.086*wave-.138*lookAtPainter+
      [0,.21,-.22,.18,.26,.12,.17,.08,.23,.11,.22,.14][i]*vista,start)
    if(painting)this.yaw-=.38*wave
    this.bob*=.89
    if(u>=1){q.z=d.z-.0007;q.x=d.x}
    this.cross(q)
    if(i!==this.i)this.setTour(true,true)
    else if(u>=1)this.setTour(true)
  }
  sync(c:T.PerspectiveCamera){
    c.position.copy(this.p);c.position.y+=this.bob
    c.rotation.set(this.pitch,this.yaw,0,'YXZ')
    c.updateMatrixWorld()
  }
}
