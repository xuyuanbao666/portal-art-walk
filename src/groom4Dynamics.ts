import * as T from 'three'
import {BIND,type BodyPose} from './rig'

const {sin,cos,max,min,abs}=Math
const {smoothstep:smooth,clamp}=T.MathUtils
const V=()=>new T.Vector3()
const Q=()=>new T.Quaternion()
const axis=V(),edge=V(),offset=V(),local=V(),tmp=V(),dir=V()
const change=Q()
const step=1/90
const winds=[.39,.88,.61,.46,.16,1.14,1.33,.21,1.19,.34,.87,.59]
type GuideKind='front'|'temple'|'back'
type Capsule={a:T.Vector3,b:T.Vector3,r:number}

// The dynamic skeleton is sparse. The close-up ribbons, inner volumes and
// offline fibres share the same authored IDs and interpolated joint weights.
export class Tresses {
 readonly field:T.DataTexture
 readonly links:number
 readonly chains:number
 private kind:GuideKind[]
 private width:number[]
 private data:Float32Array
 private rest:T.Vector3[]=[]
 private position:T.Vector3[]=[]
 private drawn=this.position
 private cheek:T.Vector3[]=[]
 private previous:T.Vector3[]=[]
 private goal:T.Vector3[]=[]
 private priorGoal:T.Vector3[]=[]
 private rot:T.Quaternion[]=[]
 private bindRot:T.Quaternion[]=[]
 private torsoRot:T.Quaternion[]=[]
 private torsoInv:T.Quaternion[]=[]
 private lengths:number[]=[]
 private weights:number[]=[]
 private torso:T.Matrix4=new T.Matrix4()
 private inverse:T.Matrix4=new T.Matrix4()
 private chestQ=Q()
 private legQ=Q()
 private capsules:Capsule[]=Array.from({length:6},()=>({a:V(),b:V(),r:0}))
 private tickTime=-1
 private carry=0
 private steps=0
 private collisions=0
 private contact=0
 private peak=0
 private maxStretch=1
 private roots=0
 private delta=0
 private lastHead=V()
 private ready=false
 private lastClip=''
 constructor(private world:number,waves:T.Mesh){
  const mesh=waves.userData
  const list=mesh.hair_rest as number[]
  this.links=Number(mesh.hair_links)
  this.kind=mesh.hair_kinds.split(',')
  this.chains=this.kind.length
  this.width=mesh.hair_radius
  if(list.length!==3*this.chains*this.links)throw Error('Broken hair guide data')
  for(let k=0;k<this.chains;k++)for(let j=0;j<this.links;j++){
    const i=k*this.links+j
    const r=V().fromArray(list,3*i)
    this.rest.push(r);this.position.push(r.clone());this.previous.push(r.clone())
    this.goal.push(r.clone());this.priorGoal.push(r.clone())
    this.rot.push(Q());this.bindRot.push(Q());this.torsoRot.push(Q());this.torsoInv.push(Q())
    this.lengths.push(j?r.distanceTo(this.rest[i-1]):0)
    const temple=this.kind[k]==='temple'
    const y=1.62-r.y
    this.weights.push(j===0?0:temple?.23*smooth(y,.069,.177):smooth(y,.052,.191))
  }
  // Two RGBA texels per joint: unit quaternion, affine translation.
  this.data=new Float32Array(8*this.links*this.chains)
  this.field=new T.DataTexture(this.data,this.links,this.chains*2,T.RGBAFormat,T.FloatType)
  this.field.name='Sable · dynamics';this.field.needsUpdate=true
 }
 private prepare(pivot:T.Group,pose?:BodyPose){
  const joints=pose?.p??BIND
  if(pose)this.torso.copy(pose.skin[2])
  else this.torso.identity()
  this.inverse.copy(this.torso).invert()
  this.chestQ.setFromRotationMatrix(this.torso).normalize()
  this.legQ.setFromRotationMatrix(pose?.skin[0]??this.torso).normalize()
  for(let j=0;j<2;j++){
    const shoulder=j?joints.leftShoulder:joints.rightShoulder
    const elbow=j?joints.leftElbow:joints.rightElbow
    const wrist=j?joints.leftWrist:joints.rightWrist
    const hand=j?joints.leftHand:joints.rightHand
    const sleeve=this.capsules[3*j],arm=this.capsules[3*j+1],palm=this.capsules[3*j+2]
    sleeve.a.copy(shoulder)
    sleeve.b.copy(shoulder).lerp(elbow,.37)
    sleeve.r=(this.world===3||this.world===4?.090:.076)
    arm.a.copy(elbow);arm.b.copy(wrist);arm.r=.036
    palm.a.copy(wrist);palm.b.copy(hand);palm.r=.040
  }
  for(let n=0;n<this.rest.length;n++){
    const r=this.rest[n],target=this.goal[n],b=this.weights[n],q=this.bindRot[n]
    this.priorGoal[n].copy(target)
    q.copy(pivot.quaternion)
    target.copy(r).sub(BIND.head).applyQuaternion(q).add(pivot.position)
    if(b>.0001){
      const h=1-smooth(r.y,.95,1.272)
      local.copy(r).applyMatrix4(this.torso)
      if(pose&&h>0)local.lerp(tmp.copy(r).applyMatrix4(pose.skin[0]),h)
      q.slerp(this.chestQ,b)
      if(h>0){
       q.slerp(this.legQ,h)
       this.torsoRot[n].copy(this.chestQ).slerp(this.legQ,h)
       this.torsoInv[n].copy(this.torsoRot[n]).invert()
      }
      target.lerp(local,b)
    }
  }
 }
 private contactPoint(p:T.Vector3,k:number,u:number,n:number){
   const front=this.kind[k]!=='back',temple=this.kind[k]==='temple'
   const radius=this.width[k]*(.42+.58*sin(u*Math.PI))
   let count=0
   // Shoulder caps, moving sleeves and the artist's wrists are in painter
   // coordinates. The clavicle and rib cage below use chest space.
   if(!temple||u>.79){
    for(let j=0;j<6;j++){
      const c=this.capsules[j],r=c.r+radius
      if(p.y>max(c.a.y,c.b.y)+r||p.y<min(c.a.y,c.b.y)-r)continue
      axis.subVectors(c.b,c.a)
      edge.subVectors(p,c.a)
      const t=clamp(edge.dot(axis)/max(1e-8,axis.lengthSq()),0,1)
      edge.addScaledVector(axis,-t)
      const d=edge.lengthSq()
      if(d>=r*r)continue
      if(d<1.e-9)edge.set(0,0,front?1:-1).multiplyScalar(r)
      else edge.multiplyScalar(r/Math.sqrt(d)-1.)
      p.add(edge)
      count++
    }
   }
   const lower=this.rest[n].y<1.272
   if(lower)local.copy(p).sub(this.goal[n]).applyQuaternion(this.torsoInv[n]).add(this.rest[n])
   else local.copy(p).applyMatrix4(this.inverse)
   const y=local.y
   if(y<1.498){
     const body=smooth(1.51-y,.017,.155)
     const breast=smooth(1.434-y,.0,.15)*(1.-smooth(1.21-y,.0,.144))
     const hip=smooth(1.10-y,.0,.15)
     const r=max(.13,.17-.02*breast+.024*hip)
     const edgeLoss=1.-.65*smooth(abs(local.x),.089,r+.036)
     const chestDepth=front?.103+.058*breast+.032*hip:.118+.014*hip
     let reach=(chestDepth*edgeLoss+radius+.008)*body
     if(temple)reach*=.53
     // The fast flourish brushes the jaw. Fade in the chest constraint
     // below its boundary so the final knot cannot alternate sides.
     const soft=temple&&this.world===9
     const gain=soft?.105*smooth(1.498-y,0,.042):1.
     if(front&&local.z<reach){local.z=soft?local.z+(reach-local.z)*gain:reach;count++}
     if(!front&&local.z>-reach){local.z=-reach;count++}
     if(front&&abs(local.x)<.061&&y>1.39){
      const boundary=this.rest[k*this.links].x<0?-.061:.061
      local.x=soft?local.x+(boundary-local.x)*gain:boundary;count++
     }
     if(count){
      if(lower)p.copy(local).sub(this.rest[n]).applyQuaternion(this.torsoRot[n]).add(this.goal[n])
      else p.copy(local).applyMatrix4(this.torso)
     }
   }
   this.collisions+=count
   this.contact+=count
 }
 private tick(t:number,progress:number){
   const wind=winds[this.world]??.35
   const gust=wind*(sin(t*1.99)+.40*sin(t*2.94)+.29*sin(t*.59+this.world))
   const L=this.links
   for(let k=0;k<this.chains;k++){
     const front=this.kind[k]==='front',fine=this.kind[k]==='temple'
     const phase=1.949*k+this.world
     for(let j=0;j<L;j++){
      const n=k*L+j,u=j/(L-1)
      const p=this.position[n],b=this.previous[n]
      tmp.copy(this.priorGoal[n]).lerp(this.goal[n],progress)
      if(!j){p.copy(tmp);b.copy(tmp);continue}
      const free=smooth(u,.0,fine?.69:.39)
      const damp=.875+.046*free
      offset.subVectors(p,b).multiplyScalar(damp)
      b.copy(p)
      const attraction=fine?1090-707*u:718-569*free+43*(1.-u)
      const h=step*step
      offset.addScaledVector(tmp.sub(p),h*attraction)
      offset.x+=h*free*(gust*(1.46+u)+wind*(.76*sin(t*4.5+phase+u*3)+.37*cos(2.9*t+.5*phase)))
      offset.y-=h*free*(fine?1.32:2.26+u*.18)
      offset.z+=h*free*wind*(cos(t*2.03+phase*.57+u*1.22)*.74+(front?.39:-.33))
      p.add(offset)
      // A compliant shape constraint retains the authored curl and absorbs
      // large mocap displacements without pinning the ends to the torso.
      tmp.copy(this.priorGoal[n]).lerp(this.goal[n],progress)
      const limit=(fine?(this.world===9?.006:.016):.058)*(.16+.84*free)
      if(p.distanceToSquared(tmp)>limit*limit){
       offset.subVectors(p,tmp).setLength(limit);p.copy(tmp).add(offset)
      }
     }
   }
   for(let pass=0;pass<4;pass++){
    for(let k=0;k<this.chains;k++)for(let j=1;j<L;j++){
     const n=k*L+j
     const p=this.position[n],a=this.position[n-1]
     edge.subVectors(p,a)
     const len=max(.000001,edge.length())
     const alpha=pass===3?.82:j===1?.93:.467
     edge.multiplyScalar(alpha*(1.-this.lengths[n]/len))
     p.sub(edge)
     if(j>1&&pass<3)a.add(edge)
     // Neighbour widths remain compliant. Central waves have continuous
     // guide identities, including parts that cross x=0 during a turn.
     if(pass<3&&k>0&&this.kind[k]===this.kind[k-1]){
       const other=this.position[n-L]
       offset.subVectors(p,other)
       const r=max(.0001,offset.length())
       const target=this.rest[n].distanceTo(this.rest[n-L])
       offset.multiplyScalar(.328*(1.-clamp(r,.71*target,1.14*target)/r))
       p.sub(offset);other.add(offset)
     }
     if(pass===1||pass===3)this.contactPoint(p,k,j/(L-1),n)
     if(pass===3){
      edge.subVectors(p,a)
      const length=edge.length(),rest=this.lengths[n]
      if(length>rest*1.082||length<rest*.914){
       const target=clamp(length,.914*rest,1.082*rest)
       p.copy(a).addScaledVector(edge,target/max(.000001,length))
      }
     }
    }
   }
   this.steps++
 }
 // A small cheek clearance at four turns. Correct only the displayed
 // guides, so the solver's momentum and every frame outside each cue stay intact.
 private present(phase:number,head:T.Quaternion){
   this.drawn=this.position
   const r=this.world
   if(r!==5&&r!==6&&r!==8)return
   const wisp=r===6&&phase*306>164
   const frame=r===5?phase*362-34:r===6?phase*306-(wisp?194:133.5):phase*274-112
   const weight=1-smooth(abs(frame),.5,r===6&&!wisp?5.5:3.)
   if(weight<=0)return
   if(!this.cheek.length)this.cheek=this.position.map(p=>p.clone())
   const k=r===5?3:0,L=this.links
   offset.set(r===5?.001:wisp?-.0005:r===6?-.0042:-.001,0,0).applyQuaternion(head).multiplyScalar(weight)
   for(let n=0;n<this.position.length;n++){
    const p=this.cheek[n].copy(this.position[n]),j=n-k*L
    if(j>0&&j<L-1)p.addScaledVector(offset,smooth(j,0,4)*(1-smooth(j,7,11)))
   }
   this.drawn=this.cheek
 }
 private write(){
   const L=this.links
   this.peak=0;this.roots=0;this.maxStretch=1
   for(let k=0;k<this.chains;k++)for(let j=0;j<L;j++){
     const n=k*L+j,r=this.rest[n],p=this.drawn[n],q=this.rot[n]
     const start=j>0?n-1:n,end=j<L-1?n+1:n
     q.copy(this.bindRot[n])
     if(j>0){
       axis.subVectors(this.rest[end],this.rest[start]).normalize().applyQuaternion(q)
       dir.subVectors(this.drawn[end],this.drawn[start]).normalize()
       change.setFromUnitVectors(axis,dir)
       // Restrict twist on crowded contacts and root-adjacent links.
       const amount=smooth(j,0,3)*.79
       change.slerp(identity,1.-amount)
       q.premultiply(change).normalize()
       this.peak=max(this.peak,p.distanceTo(this.goal[n]))
       this.maxStretch=max(this.maxStretch,p.distanceTo(this.drawn[n-1])/this.lengths[n])
     }else this.roots=max(this.roots,p.distanceTo(this.goal[n]))
     const i=(k*2*L+j)*4
     q.toArray(this.data,i)
     tmp.copy(r).applyQuaternion(q).negate().add(p).toArray(this.data,i+4*L)
   }
   this.field.needsUpdate=true
 }
 update(t:number,pivot:T.Group,pose?:BodyPose,active=true){
   const dt=t-this.tickTime
   const discontinuity=!this.ready||dt<0||dt>.24||this.lastHead.distanceToSquared(pivot.position)>.04||
      (pose?.clip!==undefined&&pose.clip!==this.lastClip)
   this.tickTime=t;this.lastHead.copy(pivot.position);this.lastClip=pose?.clip??''
   this.prepare(pivot,pose)
   this.contact=0
   if(discontinuity||!active){
    for(let n=0;n<this.rest.length;n++){
     this.position[n].copy(this.goal[n]);this.previous[n].copy(this.goal[n])
     this.priorGoal[n].copy(this.goal[n])
    }
    this.carry=active?4*step:0
   }else this.carry+=dt
   this.ready=active
   const ticks=Math.floor(this.carry/step+1e-7)
   this.delta=ticks
   for(let n=0;n<ticks;n++){
    this.carry-=step
    this.tick(t-this.carry,(n+1)/ticks)
   }
   // Exactly pinned on sub-step render frames as well.
   for(let k=0;k<this.chains;k++)this.position[k*this.links].copy(this.goal[k*this.links])
   this.present(pose?.phase??0,pivot.quaternion)
   this.write()
 }
 report(){
  return {steps:this.steps,collisions:this.collisions,contact:this.contact,peak:this.peak,
    pinned:this.chains,links:this.links,particles:this.rest.length,rootGap:this.roots,
    maxStretch:this.maxStretch,substeps:this.delta}
 }
 state(){
  const points:number[]=[],rotations:number[]=[]
  for(let n=0;n<this.position.length;n++){
    this.drawn[n].toArray(points,n*3)
    this.rot[n].toArray(rotations,n*4)
  }
  return {chains:this.chains,links:this.links,points,rotations}
 }
}
const identity=Q()

