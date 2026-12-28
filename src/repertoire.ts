import * as T from 'three'
import {loadPacked} from './packed.ts'
import {BIND,BONE_NAMES,solveMatrices,newPose,type BodyPose} from './rig.ts'

// One 30 Hz score for each chamber. Bone rotations have been fitted and
// ground-constrained offline. Interpolate on SO(3), not Euler channels.
export type SceneScore={
 room:number,title:string,src:string[],clips:string[],first:number,count:number,
 fps:number,duration:number,peak:number,start:number
}
export type Ledger={version:4,recordSize:number,scenes:SceneScore[],bones:string[]}
export const SHIFT=3+BONE_NAMES.length*4
export const STRIDE=SHIFT+7
export const library: {data?:Int16Array;meta?:Ledger}={}
export const score=(room:number)=>library.meta!.scenes[room]
export const valueAt=(a:number,b:number,f:number)=>a+(b-a)*f

export function decodeScore(raw:ArrayBuffer){
 const head=new DataView(raw)
 if(head.getUint32(0,false)!==0x50525434)throw new Error('No PRT4 motion header')
 const length=head.getUint32(4,true)
 const meta:Ledger=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,8,length)))
 if(meta.version!==4||meta.bones.join()!==BONE_NAMES.join()||meta.recordSize!==STRIDE)throw new Error('Motion rig mismatch')
 const data=new Int16Array(raw,8+length+(length%2))
 if(meta.scenes.length!==12||data.length!==meta.scenes.reduce((n,s)=>n+STRIDE*s.count,0))throw new Error('Incomplete choreography')
 library.meta=meta;library.data=data
 return meta
}
export async function loadPerformance(){
 if(library.data)return
 const key='motion/camellia.prt'
 const embedded=(globalThis as unknown as {portalImages?:Record<string,string>}).portalImages
 if(embedded?.[key]){
  const data=embedded[key],str=atob(data.slice(data.indexOf(',')+1)),buf=new Uint8Array(str.length)
  for(let i=0;i<str.length;i++)buf[i]=str.charCodeAt(i)
  decodeScore(buf.buffer)
  delete embedded[key]
 }else{
  decodeScore(await loadPacked(key))
 }
}
const unit=(k:number)=>k/32767
const at=(data:Int16Array,n:number,a:number,b:number,t:number)=>valueAt(data[a+n],data[b+n],t)
const fromData=(q:T.Quaternion,d:Int16Array,n:number)=>q.set(d[n],d[n+1],d[n+2],d[n+3]).normalize()
export class Dancer {
 pose=newPose()
 rotations=BONE_NAMES.map(()=>new T.Quaternion())
 private next=new T.Quaternion()
 room:number
 constructor(room:number){this.room=room}
 sample(seconds:number,clock=seconds):BodyPose{
  const d=library.data!,track=score(this.room),p=this.pose
  const x=(((seconds/track.duration)%1+1)%1)*track.count
  const index=Math.floor(x),f=x-index
  const a=(track.first+index)*STRIDE,b=(track.first+(index+1)%track.count)*STRIDE
  const hip=p.p.hips
  hip.set(at(d,0,a,b,f)*.0001,at(d,1,a,b,f)*.0001,at(d,2,a,b,f)*.0001)
  for(let n=0;n<this.rotations.length;n++){
   const start=3+4*n
   fromData(this.rotations[n],d,a+start).slerp(fromData(this.next,d,b+start),f)
  }
  p.phase=x/track.count
  p.time=clock;p.clip=track.title
  p.active=unit(at(d,SHIFT,a,b,f))
  p.attention=unit(at(d,SHIFT+1,a,b,f))
  p.affect=unit(at(d,SHIFT+2,a,b,f))
  p.leftContact=unit(at(d,SHIFT+3,a,b,f))
  p.rightContact=unit(at(d,SHIFT+4,a,b,f))
  const gazeX=at(d,SHIFT+5,a,b,f)*.0001
  const gazeY=at(d,SHIFT+6,a,b,f)*.0001
  solveMatrices(p,this.rotations)
  p.gaze.set(gazeX,gazeY,1.25).applyQuaternion(this.rotations[4]).add(p.p.head)
  return p
 }
}
