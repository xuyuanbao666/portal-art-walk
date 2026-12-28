import {bytes5} from './data5.ts'
import {live5} from './input5.ts'
import {strain5} from './hands5Guard.ts'

/** Per-palm values are local angular deltas in radians. Order is index,
 * middle, ring, little finger and thumb, three flexors per ray, then
 * five base-joint abductions. Body, wrists and prop transforms stay intact.
 */
type PalmState={curl:Float32Array,fan:Float32Array}
type Clip={room:number,first:number,count:number,source:number}
type Source='capture'|'procedural'
type Header={version:number,channels:number,scale:number,fps:number,frames:number,clips:Clip[]}
const channels=40,scale=32768
let requested:Source='capture'
let take:Int16Array|undefined
let sections:Clip[]=[]
let revision=0
export function decodeHands5(raw:ArrayBuffer){
 const header=new DataView(raw)
 if(header.byteLength<8||header.getUint32(0)!==0x484e4435)throw Error('Missing HND5 hand motion')
 const size=header.getUint32(4,true)
 if(size<2||size>65536||size%2||size+8>raw.byteLength)throw Error('Invalid HND5 header')
 const info:Header=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,8,size)))
 const frames=new Int16Array(raw,8+size)
 if(info.version!==5||info.channels!==channels||info.scale!==scale||info.fps!==30||
    info.clips?.length!==12||info.frames!==3847||info.frames*channels!==frames.length)
    throw Error('Incompatible hand motion')
 let first=0
 for(const [room,clip] of info.clips.entries()){
   if(clip.room!==room||clip.first!==first||!Number.isInteger(clip.count)||clip.count<2)
     throw Error('Invalid hand motion cut '+room)
   first+=clip.count
 }
 if(first!==info.frames)throw Error('Incomplete hand motion')
 take=frames;sections=info.clips;revision++
 return info
}
export async function loadHands5(){
 if(!take)decodeHands5(await bytes5('motion/hands5.bin'))
}
export function setHandSource(mode:Source){
 if(mode!=='capture'&&mode!=='procedural')throw Error('Unknown hand motion source')
 if(requested!==mode){requested=mode;revision++}
}
export const handSource=():Source=>take&&requested==='capture'?'capture':'procedural'
export const handRevision=()=>revision
export const handClip=(room:number)=>sections[room]?.source
// The solar effect is evaluated just after its wardrobe. The grip strength
// selects the contact table fitted for the current geometric LOD.
export const sunGrip5={gain:1,reserve:0}
export function sampleHand5(room:number,side:number,phase:number,out:PalmState){
 const track=sections[room]
 if(!take||requested!=='capture'||!track)return false
 const u=(phase-Math.floor(phase))*track.count
 const k=Math.floor(u),f=u-k
 const a=(track.first+k)*channels+side*20,b=(track.first+(k+1)%track.count)*channels+side*20
 for(let j=0;j<15;j++)out.curl[j]=(take[a+j]+(take[b+j]-take[a+j])*f)/scale
 for(let j=15;j<20;j++)out.fan[j-15]=(take[a+j]+(take[b+j]-take[a+j])*f)/scale
 return true
}

const {sqrt,atan2,acos,abs,exp,min,max}=Math
const limit=(x:number,a:number,b:number)=>min(b,max(a,x))
const roots=[5,9,13,17,1]
// Bias of the relaxed sculpt, already bent progressively towards the pinky.
const neutral=[.22,.24,.29,.34,.28]
const middle=[.29,.34,.43,.44,.24]
const distal=[.21,.23,.26,.27,.19]
const restFan=[.116,.005,-.103,-.212,0]
const fanMin=[.002,-.033,-.077,-.158,-.089]
const fanMax=[.145,.046,.006,-.006,.111]
const compliance=[.76,.36,.26,.76,.36,.26,.76,.36,.26,.76,.36,.26,.76,.36,.26,1.,1.,1.,1.22,1.1]
// The recording is conditioned offline. The sparse derivative table is
// expanded only when the user actually supplies local landmarks.
let edges:Float32Array|undefined
function guardLive(v:Float64Array){
 if(!edges){
   const raw=atob(strain5)
   const words=(k:number)=>raw.charCodeAt(k*2)+256*raw.charCodeAt(k*2+1)
   const list:number[]=[]
   for(let k=0;k<raw.length/2;){
     const n=words(k++),origin=list.length
     let norm=0
     list.push(n,0)
     for(let j=0;j<n;j++){
       const packed=words(k++),index=packed>>11,coef=((packed&2047)-1024)/500
       list.push(index,coef,coef*compliance[index])
       norm+=coef*coef*compliance[index]
     }
     list[origin+1]=1/norm
   }
   edges=Float32Array.from(list)
 }
 for(let pass=0;pass<4;pass++){
   for(let i=0;i<edges.length;){
     const end=i+2+3*edges[i],inverse=edges[i+1]
     let delta=0
     for(let k=i+2;k<end;k+=3)delta+=edges[k+1]*v[edges[k]]
     const residual=(delta-limit(delta,-.17,.144))*inverse
     if(residual!==0)for(let k=i+2;k<end;k+=3)v[edges[k]]-=residual*edges[k+2]
     i=end
   }
   for(let j=15;j<20;j++)v[j]=limit(v[j],fanMin[j-15],fanMax[j-15])
   for(let j=16;j<=18;j++)v[j]=min(v[j],v[j-1]-.008)
 }
}
/** Translation-, scale- and camera-rotation-invariant 21-point input.
 * A separate low pass filters only live measurements. Playback and scrubbing
 * remain deterministic down to the interpolation of the captured angles.
 */
export class LandmarkHand5 {
 private unit=new Float64Array(63)
 private filtered=new Float64Array(20)
 private raw=new Float64Array(20)
 private tracking=false
 private clothBlend=1
 weight=0
 private vector(slot:number,p:Float32Array,from:number,to:number){
   const x=p[3*to]-p[3*from],y=p[3*to+1]-p[3*from+1],z=p[3*to+2]-p[3*from+2]
   return this.direction(slot,x,y,z)
 }
 private direction(slot:number,x:number,y:number,z:number){
   const r=sqrt(x*x+y*y+z*z)
   if(!Number.isFinite(r)||r<.0001)return false
   this.unit[slot]=x/r;this.unit[slot+1]=y/r;this.unit[slot+2]=z/r
   return true
 }
 private dot(a:number,b:number){
   const d=this.unit
   return d[a]*d[b]+d[a+1]*d[b+1]+d[a+2]*d[b+2]
 }
 private cross(slot:number,a:number,b:number){
   const d=this.unit
   return this.direction(slot,d[a+1]*d[b+2]-d[a+2]*d[b+1],
     d[a+2]*d[b]-d[a]*d[b+2],d[a]*d[b+1]-d[a+1]*d[b])
 }
 private solve(p:Float32Array){
   // 0 forward, 3 across (towards index), 6 normal. No mirror inference.
   if(p.length!==63||!this.vector(0,p,0,9)||!this.vector(3,p,17,5)||
      !this.cross(6,3,0)||!this.cross(3,0,6))return false
   const a=this.raw
   for(let d=0;d<5;d++){
     const j=roots[d],k=d*3
     if(!this.vector(9,p,j,j+1)||!this.vector(12,p,j+1,j+2)||!this.vector(15,p,j+2,j+3))return false
     const fore=this.dot(9,0),side=this.dot(9,3)
     const flex=atan2(abs(this.dot(9,6)),fore)
     const pip=acos(limit(this.dot(9,12),-1,1)),dip=acos(limit(this.dot(12,15),-1,1))
     const yaw=atan2(side,max(.20,fore))
     const thumb=d===4
     a[k]=limit((flex-neutral[d])*(thumb?.22:.36),-.112,thumb?.154:.247)
     a[k+1]=limit((pip-middle[d])*(thumb?.28:.43),-.189,thumb?.182:.369)
     a[k+2]=limit((dip-distal[d])*(thumb?.22:.34),-.116,thumb?.140:.232)
     a[15+d]=limit(thumb?(yaw-.71)*.16:(yaw-restFan[d])*.48,
       fanMin[d],fanMax[d])
   }
   guardLive(a)
   return true
 }
 mix(room:number,side:number,out:PalmState,dt:number,reset:boolean,phase=0){
   const points=live5.room===room?live5.hands[side]:null
   const factor=live5.handWeights[side]
   if(!points||!(factor>0)||!this.solve(points)){
     this.tracking=false;this.weight=0
     return
   }
   const fresh=reset||!this.tracking
   const f=fresh?1:1-exp(-max(0,dt)*18)
   this.tracking=true
   this.weight=min(1,factor)
   if(room===4&&side===0){
     // During the return stroke the left fingertips pass close to the
     // Court train. Blend back toward the recorded hand around that pass.
     // An earlier approach and a low-pass release avoid a visible snap.
     const frame=(phase-Math.floor(phase))*sections[room].count
     const x=limit((abs(frame-247)-3)/5,0,1)
     const ceiling=.35+.65*x*x*x*(10+x*(6*x-15))
     const rate=ceiling<this.clothBlend?32:21
     this.clothBlend+=(ceiling-this.clothBlend)*(fresh?1:1-exp(-max(0,dt)*rate))
     this.weight=min(this.weight,this.clothBlend,ceiling+.04)
   }
   if(room===8){
     // For the solid sphere, limit how far the tracked tips can move past
     // the recorded grasp. Bound each rotation by its lever arm times angle.
     let delta=0
     for(let d=0;d<5;d++){
       const k=3*d
       const root=abs(this.filtered[k]-out.curl[k])+abs(this.filtered[15+d]-out.fan[d])
       const joint=abs(this.filtered[k+1]-out.curl[k+1]),tip=abs(this.filtered[k+2]-out.curl[k+2])
       delta=max(delta,.1*root+.067*joint+.035*tip)
     }
     this.weight*=min(1,.004/max(.00001,delta))
     sunGrip5.reserve=max(sunGrip5.reserve,this.weight*delta*sunGrip5.gain)
   }
   for(let k=0;k<20;k++){
     this.filtered[k]+=(this.raw[k]-this.filtered[k])*f
     if(k<15)out.curl[k]+=(this.filtered[k]-out.curl[k])*this.weight
     else out.fan[k-15]+=(this.filtered[k]-out.fan[k-15])*this.weight
   }
 }
}
