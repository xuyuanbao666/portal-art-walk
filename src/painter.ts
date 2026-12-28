import * as T from 'three'
import {groom} from './groom'
import {loadFace5} from './face5.ts'
import {loadHands5} from './hands5.ts'
import {loadWeave5} from './weave5.ts'
import {visage,portraitLight,portraitEnv} from './visage'
import {wardrobe} from './wardrobe'
import {loadModel} from './glb'
import {detail} from './detail'
import {Dancer,loadPerformance,score} from './repertoire'
import {NIB,hasBrush} from './rig'
import {footlights} from './footlights'
import {gestures} from './gesture'
import {chamberArt} from './actArt'

export async function preloadPainter(gl:T.WebGLRenderer){
 portraitLight(gl)
 await Promise.all([loadPerformance(),loadFace5(),loadHands5(),loadWeave5(),...['portrait','groom','wardrobe','wardrobe-court','wardrobe-ink','wardrobe-ion','wardrobe-night'].map(n=>loadModel(n+'.glb'))])
}

export async function painter(i:number){
 const face=await visage(i)
 const root=face.root
 const [hair,clothes]=await Promise.all([groom(i,face.pivot,root),wardrobe(i)])
 const actor=new Dancer(i),track=score(i)
 root.name='Camellia · '+track.title
 root.add(clothes.root)
 root.userData.clothReport=clothes.root.userData.clothReport
 clothes.root.traverse(node=>{
  const m=node as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
  if(m.isMesh)m.material.envMap=portraitEnv()
 })
 const viewer=new T.Vector3(),select=await detail(root)
 root.userData.selectRange=select
 const stroke=gestures(i,root), effect=chamberArt(i,root)
 const shadow=footlights(i,root),nib=new T.Vector3(),focus=new T.Vector3()
 const eye=new T.Vector3()
 const uv=new T.Quaternion()
 let last=-100,delay=0,performanceTime=0,from=0,cueAt=-1,end=0
 const start=track.start*track.duration
 const shift=(t:number)=>cueAt<0?delay:T.MathUtils.lerp(from,delay,T.MathUtils.smootherstep(t,cueAt,end))
 const changeTime=(offset:number)=>{delay=offset;last=-100;cueAt=-1}
 // Align a future performance to the moving visitor without discontinuities.
 // Only a room ahead is cued; manual walking leaves its original cadence.
 root.userData.cue=(t:number,until:number)=>{
   const duration=track.duration
   const best=[0,.501,.368,.234,.411,.486,.344,.364,.302,.285,.24,.734][i]
   const lead=until+3.19,base=shift(t)
   const target=best*duration-(t+lead+start+base)
   const delta=target-Math.round(target/duration)*duration
   from=base
   cueAt=t
   end=t+Math.max(lead-2.46,2)
   delay=base+T.MathUtils.clamp(delta,-(end-t)*.38,(end-t)*.38)
 }
 const pose=actor.pose
 root.userData.pose=pose
 root.userData.sampleTime=()=>performanceTime
 root.userData.offset=changeTime
 root.userData.phaseShift=shift
 root.userData.nib=nib
 root.userData.eyes=eye
 root.userData.headRotation=face.pivot.quaternion
 root.userData.track=track
 const sample=(seconds:number,t:number,c:T.Camera,studio:boolean)=>{
   if(!studio&&c.position.y<0)return
   const d=viewer.copy(c.position).distanceTo(root.position)
   const lod=d*Math.min(1,((c as T.PerspectiveCamera).fov||61)/61)
   select(lod)
   if(!studio&&last===t){hair.refresh(c);return}
   performanceTime=seconds
   actor.sample(performanceTime,t)
   const body=pose.p
   nib.copy(NIB).applyMatrix4(pose.skin[8])
   let influence=0
   if(hasBrush(i)){focus.copy(nib);influence=.54*pose.active}
   else if(i===8){focus.copy(body.leftHand).lerp(body.rightHand,.5);influence=.51}
   else if(i===7){focus.copy(body.leftHand.y>body.rightHand.y?body.leftHand:body.rightHand);influence=.34}
   if(influence){
     // Gaze leads the instrument. Keep the captured head orientation primary
     // on an overhead stroke and never pull the eyes behind the performer.
     const v=viewer.copy(focus).sub(body.head).applyQuaternion(uv.copy(actor.rotations[4]).invert())
     pose.gaze.lerp(focus,influence*T.MathUtils.smoothstep(v.z,.04,.32))
   }
   pose.attention=Math.min(.90,pose.attention+.28*(1-T.MathUtils.smoothstep(d,1.5,3.1)))
   face.update(t,c,pose)
   eye.set(0,.09,.066).applyQuaternion(face.pivot.quaternion).add(face.pivot.position)
   hair.update(t,c,pose)
   if(!studio){clothes.update(t,c,pose);shadow(pose);stroke(t,pose);effect(t,pose)}
   last=t
 }
 root.userData.sampleStudio=(seconds:number,clock:number,c:T.Camera)=>sample(seconds,clock,c,true)
 const update=(t:number,c:T.Camera)=>sample(t+start+shift(t),t,c,false)
 return {root,update,pose}
}
