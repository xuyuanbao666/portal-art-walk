import * as T from 'three'
import {digitAxes,digitTips,fanAxis,nailTable,skinTable} from './tailor4DigitData.ts'
import {LandmarkHand5,handClip,handRevision,handSource,sampleHand5,sunGrip5} from './hands5.ts'
import type {BodyPose} from './rig.ts'

/**
 * V5 plays independently recorded glove channels, or blends local tracked hands
 * on request. The V4 wrist-based controller is retained for comparisons.
 * All coordinates and rotations are deltas before the 19-bone body skin.
 */
type Table=typeof skinTable
const decoded=new Map<Table,Uint16Array>()
const {min,max,sin,exp,abs,sqrt,PI}=Math
const clamp=T.MathUtils.clamp
const smooth=T.MathUtils.smoothstep
const tau=PI*2

function weights(table:Table){
 let cached=decoded.get(table)
 if(!cached){
   const binary=atob(table.table)
   const data=new Uint16Array(binary.length/2)
   for(let i=0;i<data.length;i++)data[i]=binary.charCodeAt(i*2)+binary.charCodeAt(i*2+1)*256
   decoded.set(table,data)
   cached=data
 }
 return cached
}
function matches(geometry:T.BufferGeometry,table:Table){
 const uv=geometry.getAttribute('uv')
 return uv?.count===table.count&&table.uv.every(([j,x,y])=>abs(uv.getX(j)-x)<.00001&&abs(uv.getY(j)-y)<.00001)
}
export function handChannel(items:T.Mesh[],brush:boolean,palette:boolean){
 const eligible=(o:T.Mesh)=>o.userData.zone==='LeftHand'?!brush:o.userData.zone==='RightHand'&&!palette
 if(!items.some(eligible))return
 const data=new Uint16Array(items.reduce((sum,o)=>sum+o.geometry.getAttribute('position').count*3,0))
 let first=0
 for(const o of items){
   const n=o.geometry.getAttribute('position').count*3
   if(eligible(o)){
     const {zone,pigment}=o.userData
     const offset=zone==='LeftHand'?0:15*1024
     if(pigment==='Gilt'||pigment==='Pearl'){
       // Both shanks and the gemstone stay rigid on the proximal ring phalanx.
       for(let k=first;k<first+n;k+=3)data[k]=offset+6*1024+1023
     }else{
       const table=pigment==='Nail'||pigment==='Diode'?nailTable:skinTable
       // A custom re-export with changed vertex order safely retains the
       // underlying authored pose until its own finger table is generated.
       if(matches(o.geometry,table)){
         const src=weights(table)
         for(let k=0;k<n;k++)data[first+k]=src[k]?src[k]+offset:0
       }
     }
   }
   first+=n
 }
 return new T.Uint16BufferAttribute(data,3)
}

const makeV=()=>new T.Vector3()
const makeQ=()=>new T.Quaternion()
const mirrorPoint=(q:number[],side:number)=>new T.Vector3(side*q[0],q[1],q[2])
// A reflection reverses the handedness of an axial vector.
const mirrorAxis=(q:number[],side:number)=>new T.Vector3(q[0],side*q[1],side*q[2]).normalize()
const pivot=[1,-1].flatMap(side=>digitAxes.map(q=>mirrorPoint(q,side)))
const bend=[1,-1].flatMap(side=>digitAxes.map(q=>mirrorAxis(q.slice(3),side)))
const fan=[1,-1].map(s=>mirrorAxis(fanAxis,s))
export const fingerTips=[1,-1].flatMap(side=>digitTips.map(q=>mirrorPoint(q,side)))
export const fingerPivots=pivot
const characteristic=[.85,.98,1.08,1.11,.69]
const cascade=[.001,.013,.026,.039,.022]
const fanRatio=[1.,.23,-.45,-1.22,.73]
const portDeBras=[-.13,.102,.082,-.043,-.06]
const curlScale=[.295,.408,.238],thumbScale=[.272,.232,.176]
const extensionScale=[.166,.301,.194],thumbExtension=[.129,.111,.094]
const count=30
const stride=8
const absent=Number.NaN

class Palm {
 readonly curl=new Float32Array(15)
 readonly fan=new Float32Array(5)
 side:number
 velocity=0
 previous=0
 advance(pose:BodyPose,i:number,side:number,dt:number,reset:boolean){
   const p=pose.p,hand=side===0?p.leftHand:p.rightHand
   const hip=p.hips,orientation=pose.skin[0].elements
   const fwd=(hand.x-hip.x)*orientation[8]+(hand.y-hip.y)*orientation[9]+(hand.z-hip.z)*orientation[10]
   const height=hand.y-hip.y
   const velocity=reset?0:clamp((height-this.previous)/max(.002,dt),-2.35,2.35)
   this.velocity=reset?0:this.velocity+(velocity-this.velocity)*(1-exp(-dt*13.))
   this.previous=height
   const v=this.velocity
   const lift=smooth(hand.y,.735,1.756)
   const front=clamp(fwd*2.28,-1.,1.)
   const phase=pose.phase*tau
   const accent=sin(phase*3.0+side*1.7),activity=pose.active
   const companion=sin(phase*5.0+side*1.63)
   const reach=smooth(hand.distanceTo(p.chest),.26,.735)
   let curl=.11,spread=.035
   switch(i){
     case 1: // Tracing the stars, the free hand echoes the painting wrist.
       curl=.18-.26*lift+.13*accent+.08*companion-.055*v
       spread=.025+.046*lift+.011*companion;break
     case 2:
       curl=.09+.095*accent+.11*front-.071*v
       spread=.027+.011*accent;break
     case 3: { // Opposing arm swing on the turn.
       const foot=side===0?pose.rightContact:pose.leftContact
       curl=.208+.122*foot-.316*front+.108*v
       spread=.009+.016*max(0,front)+.013*(1-foot);break
     }
     case 4: // Port de bras, leading with the index and trailing pinky.
       curl=.11-.376*lift-.105*reach+.087*v+.059*accent
       spread=.04+.072*lift+.009*companion;break
     case 5:
       curl=.119+.119*accent+.106*front-.092*v
       spread=.033+.025*lift+.021*companion;break
     case 6:
       curl=.159-.354*lift+.111*accent+.078*v
       spread=.034+.068*lift+.021*companion;break
     case 7:
       curl=.226+.226*companion-.318*lift-.107*v
       spread=.037+.056*lift+.022*accent;break
     case 8: { // A rounded cradle below the sun slowly opens above the eyes.
       const wide=smooth(p.leftHand.distanceTo(p.rightHand),.19,.54)
       curl=.47-.598*lift-.074*wide+.083*v+.021*accent
       spread=.039+.041*lift+.009*wide;break
     }
     case 9: { // A short wind-up and independent release on each side.
       const release=smooth(hand.y+.073*v,1.04,1.485)
       curl=.444-.932*release+.081*accent+.052*v
       spread=.023+.117*release+.012*companion;break
     }
     case 10:
       curl=.19-.235*lift+.122*companion+.08*front
       spread=.018+.024*lift+.012*accent;break
     case 11: { // Salute, bow, then open palms on the return.
       const bow=1-smooth(p.head.y-hip.y,.35,.595)
       curl=.15+.23*bow-.485*lift+.087*v+.05*accent
       spread=.017+.088*lift+.014*companion;break
     }
   }
   const expression=.64+.36*activity
   for(let d=0;d<5;d++){
     const thumb=d===4
     const fingerScale=i===4?portDeBras[d]*reach:i===7?(d===0?-.31:d===4?.16:.083)*activity:0
     const pinch=i===8&&thumb?.071:0
     const target=clamp((characteristic[d]*curl+fingerScale+pinch+.017*sin(phase*4+side+d*.85))*expression,-.69,.71)
     const isOpen=target<0
     const response=(i===9?.028:.052)+cascade[d]+(i===10?.013:0)
     const rays=clamp(spread,.004,.152)*fanRatio[d]*expression
     this.fan[d]+=(rays-this.fan[d])*(reset?1:1-exp(-dt/response))
     for(let j=0;j<3;j++){
       const k=3*d+j
       const c=thumb?(isOpen?thumbExtension[j]:thumbScale[j]):(isOpen?extensionScale[j]:curlScale[j])
       const value=c*target
       // The three flexors arrive in sequence; proximal rotation precedes
       // the distal joints by several real-time frames, independent of fps.
       this.curl[k]+=(value-this.curl[k])*(reset?1:1-exp(-dt/(response+j*.024)))
     }
   }
 }
 constructor(side:number){this.side=side}
}

export class FingerMotion{
 readonly rotations={value:new Float32Array(count*stride)}
 readonly active={value:false}
 private palms=[new Palm(0),new Palm(1)]
 private observed=[new LandmarkHand5(),new LandmarkHand5()]
 private revision=-1
 private offset=makeV()
 private rotated=makeV()
 private prior=makeV()
 private local=makeQ()
 private twist=makeQ()
 private combined=makeQ()
 private last=absent
 private room:number
 private blocked:boolean[]
 private enabled:boolean
 private samples=0
 constructor(room:number,brush:boolean,palette:boolean,enabled=true){
   this.room=room;this.blocked=[brush,palette];this.enabled=enabled
   for(let j=0;j<count;j++)this.rotations.value[j*stride+3]=1
 }
 setEnabled(state:boolean){
   if(state===this.enabled)return
   this.enabled=state;this.active.value=false;this.last=absent
 }
 report(){
   const held=this.blocked[0]&&this.blocked[1]
   return {enabled:this.enabled,active:this.active.value,brush:this.blocked[0],palette:this.blocked[1],
     source:held?'grip':handSource(),take:held||handSource()!=='capture'?null:handClip(this.room),
     live:this.observed.map(p=>this.active.value?p.weight:0),
     samples:this.samples,channels:this.blocked.reduce((n,v)=>n+(v?0:15),0)}
 }
 update(t:number,pose:BodyPose|undefined,distanceSq=0){
   if(!pose||!this.enabled||this.blocked[0]&&this.blocked[1]||distanceSq>=25){
     if(this.room===8){sunGrip5.gain=0;sunGrip5.reserve=0}
     this.active.value=false;this.last=absent;return
   }
   if(this.revision!==handRevision()){this.revision=handRevision();this.last=absent}
   if(this.last===t)return
   const elapsed=t-this.last
   const reset=!Number.isFinite(elapsed)||elapsed<0||elapsed>.18
   const gain=1.-smooth(distanceSq,12.25,25.)
   if(this.room===8){sunGrip5.gain=gain;sunGrip5.reserve=0}
   const dt=reset?0:elapsed
   this.last=t;this.samples++;this.active.value=true
   const data=this.rotations.value
   for(let side=0;side<2;side++){
     if(this.blocked[side])continue
     const palm=this.palms[side]
     if(sampleHand5(this.room,side,pose.phase,palm))
       this.observed[side].mix(this.room,side,palm,dt,reset,pose.phase)
     else {
       this.observed[side].weight=0
       palm.advance(pose,this.room,side,dt,reset)
     }
     for(let d=0;d<5;d++){
       const q=this.combined.identity(),offset=this.offset.set(0,0,0)
       for(let j=0;j<3;j++){
         const local=3*d+j,bone=15*side+local
         this.local.setFromAxisAngle(bend[bone],palm.curl[local]*gain)
         if(j===0)this.local.premultiply(this.twist.setFromAxisAngle(fan[side],palm.fan[d]*gain))
         this.prior.copy(pivot[bone]).applyQuaternion(q)
         q.multiply(this.local)
         this.rotated.copy(pivot[bone]).applyQuaternion(q)
         offset.add(this.prior).sub(this.rotated)
         const at=bone*stride,x=q.x,y=q.y,z=q.z,w=q.w
         const tx=.5*offset.x,ty=.5*offset.y,tz=.5*offset.z
         data[at]=x;data[at+1]=y;data[at+2]=z;data[at+3]=w
         data[at+4]=tx*w+ty*z-tz*y;data[at+5]=ty*w+tz*x-tx*z
         data[at+6]=tz*w+tx*y-ty*x;data[at+7]=-tx*x-ty*y-tz*z
       }
     }
   }
 }
}

// Called only in programs that contain at least one unobstructed hand.
// With no current gesture this is a uniform branch. The primary armature,
// the wardrobe solver and the number of scene draw calls are unchanged.
export const fingerShader=`
attribute vec3 artistDigit;
uniform vec4 phalanges[60];
uniform bool movingDigits;
vec3 turnDigits(vec3 position0,inout vec3 n){
 if(!movingDigits||artistDigit.x<.5)return position0;
 vec4 q=vec4(0.,0.,0.,1023.),d=vec4(0.);
 for(int j=0;j<3;j++){
   float entry=artistDigit[j];
   if(entry<.5)break;
   int index=int(entry/1024.)*2;
   float weight=entry-float(index)*512.;
   q+=weight*(phalanges[index]-vec4(0.,0.,0.,1.));
   d+=weight*phalanges[index+1];
 }
 float scale=2./max(1.,dot(q,q));
 n+=scale*cross(q.xyz,cross(q.xyz,n)+q.w*n);
 return position0+scale*(cross(q.xyz,cross(q.xyz,position0)+q.w*position0+d.xyz)
                   +q.w*d.xyz-d.w*q.xyz);
}
`

