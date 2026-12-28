import * as T from 'three'
import type {Travel} from './travel'
import {worlds} from './render'
import {album,artworkPoint} from './camellia'
import type {BodyPose} from './rig'

const {PI,exp,min,max,atan2,hypot,cos,sin}=Math
const {lerp,clamp,damp,smootherstep}=T.MathUtils
const arc=(a:number)=>atan2(sin(a),cos(a))
const mark=new T.Vector3()
const eyes=new T.Vector3()
const rootPosition=new T.Vector3()
const lens=new T.Vector3()
const toward=new T.Vector3()
const worldHead=new T.Vector3()
const up=new T.Vector3(0,1,0)

// Frame the action in actor space. The camera stays on the visitor's route;
// leaning in only changes optical focal length and the tracking point.
export class Director {
  following=false
  manual=false
  viewingArt=false
  close=0
  strength=0
  distance=3
  depth=0
  private yaw=0
  private pitch=0
  private zoom=61
  private acquired=false
  private last=-1
  get locked(){return this.following||this.viewingArt}
  release(){
    this.following=false;this.manual=false;this.close=0;this.viewingArt=false;this.strength=0
    this.acquired=false;this.last=-1
  }
  follow(art=false){
    this.following=!art;this.viewingArt=art;this.manual=true;this.acquired=false
  }
  private aim(p:Travel,cam:T.PerspectiveCamera,dt:number,inspect:boolean,wideFov:number,target:T.Vector3){
    const actor=worlds[p.i]!.portrait!,data=actor.userData
    const pose=data.pose as BodyPose
    const mouth=pose.p.head,hip=pose.p.hips
    eyes.copy(data.eyes).applyMatrix4(actor.matrixWorld)
    worldHead.copy(mouth).applyMatrix4(actor.matrixWorld)
    rootPosition.copy(hip).applyMatrix4(actor.matrixWorld)
    // The pivot is below the eyes, so the composition includes the raised hands.
    const centerY=(pose.p.headTop.y+Math.max(pose.p.headTop.y,pose.p.leftHand.y,pose.p.rightHand.y))*.25
    mark.copy(rootPosition);mark.y=clamp(centerY+.072,.64,1.15)
    if(p.i===8)mark.y+=.056
    const z=cam.position.distanceTo(mark)
    const art=this.viewingArt||p.visitPainting
    const autoStudy=p.auto&&p.framing>0
    const close=art?0:inspect?1:autoStudy?p.attention:0
    const framing=p.framing
    this.close=damp(this.close,close,8.6,dt)
    if(art)mark.copy(artworkPoint)
    else mark.lerp(eyes,this.close)
    const desired=mark
    const dx=cam.position.x-desired.x,dz=cam.position.z-desired.z
    const span=hypot(dx,dz)
    const horizontal=atan2(dx,dz)
    const vertical=atan2(desired.y-cam.position.y,Math.max(.3,span))
    if(!this.acquired){
      this.yaw=p.yaw;this.pitch=p.pitch;this.zoom=wideFov;this.acquired=true
    }
    const k=1-exp(-dt*(this.manual?7.1:5.5))
    this.yaw=arc(this.yaw+arc(horizontal-this.yaw)*k)
    this.pitch=lerp(this.pitch,vertical,k)
    const aspect=cam.aspect
    // A minimum horizontal field helps portrait phones retain extended arms.
    const wide=clamp(2*atan2(1.255*max(1.,.77/aspect),max(.1,span))*180/PI,22,min(86,wideFov*1.28))
    const closeFov=clamp(2*atan2((autoStudy?.401:.24)*max(1,.69/aspect),max(span,.15))*180/PI,14,53)
    const artFov=clamp(2*atan2(.527*max(1,1.26/aspect),span)*180/PI,18,71)
    const goal=art?artFov:lerp(wide,closeFov,this.close)
    this.zoom=damp(this.zoom,goal,6.4,dt)
    const blend=this.manual?this.strength:framing
    const viewYaw=p.yaw+arc(this.yaw-p.yaw)*blend
    const viewPitch=lerp(p.pitch,this.pitch,blend)
    if(this.manual){
      p.yaw=arc(viewYaw);p.pitch=viewPitch
    }
    cam.rotation.set(viewPitch,viewYaw,0,'YXZ')
    cam.fov=lerp(wideFov,this.zoom,blend)
    target.copy(desired)
  }
  compose(p:Travel,cam:T.PerspectiveCamera,dt:number,wideFov:number,active:boolean){
    const inspect=active&&!p.auto&&(p.keys.has('KeyC')||p.keys.has('Inspect'))
    if(this.last!==p.i){
     if(this.last!==-1){this.following=false;this.viewingArt=false;this.strength=0;this.manual=false}
     this.acquired=false;this.last=p.i
    }
    const watching=active&&(this.locked||p.framing>.0001)
    this.strength=damp(this.strength,this.manual&&watching?1:0,5.9,dt)
    const actor=worlds[p.i]!.portrait!
    if(watching){
      this.aim(p,cam,dt,inspect,wideFov,lens)
    }else{
      this.acquired=false
      this.close=damp(this.close,inspect?1:0,10,dt)
      if(!inspect&&this.close<.0004)this.close=0
      cam.fov=wideFov*(1-.62*this.close)
      lens.copy(actor.userData.eyes).applyMatrix4(actor.matrixWorld)
    }
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const toTarget=lens.sub(cam.position)
    cam.getWorldDirection(toward)
    const plane=Math.max(.35,toTarget.dot(toward))
    const match=1-smootherstep(toward.angleTo(toTarget),.04,.215)
    const want=watching?(this.manual?this.strength:p.framing):this.close*match
    this.distance=damp(this.distance,plane,18,dt)
    this.depth=damp(this.depth,want*(.47+.49*this.close),10,dt)
    if(this.depth<.008)this.depth=0
  }
}
