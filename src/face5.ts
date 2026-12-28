import {bytes5} from './data5.ts'
import {live5, type FacialCapture} from './input5.ts'

// The packed reel is a derivative of the UvA recordings, CC BY 4.0.
// The CSV, its metadata, cut list and rebuild script live in motion/face5
// and tools/face5. Angles in this module are radians in painter space.
type Cut={at:number,until:number,id:number,start:number,end:number,direction:string}
type Act={room:number,title:string,start:number,count:number,cuts:Cut[]}
type Manifest={version:number,hz:number,handle:number,channels:string[],rooms:Act[],
  attribution:string,license:string,sourceSHA256:string,bodySHA256:string}
type Reel={meta:Manifest,body:Int16Array}
const names=[
 'blinkL','blinkR','squintL','squintR','wideL','wideR','cheekL','cheekR',
 'browL','browR','inner','knit','noseL','noseR','smileL','smileR','frownL','frownR',
 'jaw','press','round','dimpleL','dimpleR','shrug','skew',
 'eyeYawL','eyeYawR','eyeDownL','eyeDownR','eyeRollL','eyeRollR','turn','nod','tilt'
] as const
export type FaceChannels=Record<typeof names[number],number>
const count=names.length
const clamp=(x:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x))
const blend=(x:number,y:number,w:number)=>x+(y-x)*w
const smooth=(x:number,a:number,b:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const blank=()=>Object.fromEntries(names.map(n=>[n,0])) as FaceChannels
let enabled=typeof location==='undefined'||new URLSearchParams(location.search).get('face5')!=='0'
export const setFace5Enabled=(on:boolean)=>{enabled=on}
export const face5Enabled=()=>enabled

export function decodeFace5(raw:ArrayBuffer):Reel{
 const v=new DataView(raw)
 if(raw.byteLength<8||v.getUint32(0)!==0x46433035)throw Error('Invalid FC05 header')
 const length=v.getUint32(4,true)
 if(length%2!==0||8+length>=raw.byteLength)throw Error('Invalid FC05 length')
 const meta:Manifest=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,8,length)))
 if(meta.version!==5||meta.hz!==60||meta.channels.join()!==names.join()||meta.rooms.length!==12)
  throw Error('Face channel layout mismatch')
 let total=0
 for(const [room,act] of meta.rooms.entries()){
  if(act.room!==room||act.start!==total||act.count<2||act.cuts[0]?.at!==0||act.cuts.at(-1)?.until!==act.count)
   throw Error('Incomplete facial cue '+room)
  total+=act.count
 }
 const body=new Int16Array(raw,8+length)
 if(body.length!==total*count)throw Error('Truncated facial capture')
 return {meta,body}
}
let loading:Promise<Reel>|undefined
export function loadFace5(){return loading??=bytes5('motion/face5.bin').then(decodeFace5)}

function cameraFrame(c:FaceChannels,f:FacialCapture){
 // An unobserved MediaPipe category is neutral. Guard the replay bus from
 // non-finite values before sending coefficients to a material or quaternion.
 const get=(name:string)=>Number.isFinite(f[name])?clamp(f[name]):0
 c.blinkL=smooth(get('eyeBlinkLeft'),.105,.63)
 c.blinkR=smooth(get('eyeBlinkRight'),.105,.63)
 c.squintL=get('eyeSquintLeft');c.squintR=get('eyeSquintRight')
 c.wideL=get('eyeWideLeft');c.wideR=get('eyeWideRight')
 c.browL=get('browOuterUpLeft');c.browR=get('browOuterUpRight')
 c.inner=get('browInnerUp');c.knit=.5*(get('browDownLeft')+get('browDownRight'))
 c.cheekL=get('cheekSquintLeft');c.cheekR=get('cheekSquintRight')
 c.noseL=get('noseSneerLeft');c.noseR=get('noseSneerRight')
 c.smileL=get('mouthSmileLeft');c.smileR=get('mouthSmileRight')
 c.frownL=get('mouthFrownLeft');c.frownR=get('mouthFrownRight')
 c.jaw=clamp(get('jawOpen')-.54*get('mouthClose'))
 c.press=.5*(get('mouthPressLeft')+get('mouthPressRight'))+.28*get('mouthRollLower')
 c.round=.58*get('mouthPucker')+.42*get('mouthFunnel')
 c.dimpleL=get('mouthDimpleLeft');c.dimpleR=get('mouthDimpleRight')
 c.shrug=get('mouthShrugLower');c.skew=get('mouthLeft')-get('mouthRight')
 // Use the binocular component of the webcam estimate to avoid divergence
 // when a user winks. Geometric convergence is solved after rotating the head.
 const x=.52*(get('eyeLookOutLeft')-get('eyeLookInLeft')+get('eyeLookInRight')-get('eyeLookOutRight'))
 const y=.39*(get('eyeLookDownLeft')-get('eyeLookUpLeft')+get('eyeLookDownRight')-get('eyeLookUpRight'))
 c.eyeYawL=c.eyeYawR=clamp(x,-.4,.4)
 c.eyeDownL=c.eyeDownR=clamp(y,-.26,.33)
 c.eyeRollL=c.eyeRollR=0
 c.turn=clamp(live5.turn[0]||0,-.365,.365)
 c.nod=clamp(-live5.turn[1]||0,-.189,.205)
 c.tilt=clamp(-live5.turn[2]||0,-.17,.17)
}

export class FacialScore {
 readonly record=blank()
 readonly local=blank()
 readonly channels=blank()
 readonly room:number
 readonly act:Act
 private readonly reel:Reel
 private frame=0
 mix=0
 live=0
 constructor(reel:Reel,room:number){
  this.reel=reel;this.room=room;this.act=reel.meta.rooms[room]
 }
 sample(t:number,phase?:number){
  const {body}=this.reel,{start,count:n}=this.act
  const frame=this.frame=(((phase??t*60/n)%1+1)%1)*n
  const k=Math.floor(frame),f=frame-k
  const p=(start+k)*count,q=(start+(k+1)%n)*count
  const front=live5.room===this.room&&live5.face&&live5.faceWeight>0?live5.face:null
  this.live=front?clamp(live5.faceWeight):0
  this.mix=enabled?1:this.live
  if(front)cameraFrame(this.local,front)
  for(let i=0;i<count;i++){
   const key=names[i],value=blend(body[p+i],body[q+i],f)/32767
   this.record[key]=value
   this.channels[key]=front?blend(value,this.local[key],enabled?this.live:1):value
  }
  return this.channels
 }
 report(){
  // The report describes the bundled take. Personal live samples stay out of
  // diagnostics. List both raw frame numbers during the two-sided dissolve.
  const {handle,attribution,license,sourceSHA256}=this.reel.meta
  const {count:n,cuts,room,title}=this.act
  const sources=[]
  for(const cut of cuts){
   let f=this.frame
   if(f<handle&&cut.until===n)f+=n
   if(f>n-handle&&cut.at===0)f-=n
   if(f<cut.at-handle||f>cut.until+handle)continue
   const weight=smooth(f,cut.at-handle,cut.at+handle)*(1-smooth(f,cut.until-handle,cut.until+handle))
   if(weight>1e-6)sources.push({id:cut.id,direction:cut.direction,weight,
    frame:blend(cut.start,cut.end,(f-cut.at)/(cut.until-cut.at))})
  }
  return {enabled,liveWeight:this.live,room,title,frame:this.frame,hz:60,sources,
   recorded:{...this.record},attribution,license,sourceSHA256}
 }
}
