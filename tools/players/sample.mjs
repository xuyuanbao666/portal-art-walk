/** Archive → actor-local motion with the full studio's native TypeScript.
 * No browser, camera, server, tracking model, or GPU required.
 */
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import * as T from 'three'
import {unpack,stage,source,raw,bytes,hash} from './sources.mjs'
unpack()
const {decodeScore,BIND,BONE_JOINTS,NIB,hasBrush,hasPalette,Dancer,visage,Tresses,
    fingerPivots,FingerMotion,decodeHands5,setHandSource,sunGrip5,fitSolarDisc}=await stage()
const meta=decodeScore(bytes('motion/camellia.prt'))
const count=meta.scenes.reduce((sum,s)=>sum+s.count,0)
assert.equal(count,3847)
const digest=id=>hash(raw(id))
const checksums=Object.fromEntries(['motion/camellia.prt','motion/face5.bin','motion/weave5.bin','motion/hands5.bin','models/groom.glb','models/portrait.glb'].map(k=>['public/'+k,digest(k)]))
const handshake=decodeHands5(bytes('motion/hands5.bin'))
assert.equal(handshake.bodySHA256,checksums['public/motion/camellia.prt'])
setHandSource('capture')
assert.equal(sunGrip5.gain,1)
assert.equal(sunGrip5.reserve,0)
const solar=Array.from({length:meta.scenes[8].count},(_,j)=>{
   const p={x:0,z:0}
   const r=.144*fitSolarDisc(j/meta.scenes[8].count,p)
   return [p.x,p.z,r]
})
function nodes(name){
   const b=raw('models/'+name+'.glb')
   return JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12))).nodes
}
const eyes=nodes('portrait').filter(n=>n.name==='EyeL'||n.name==='EyeR')
const waves=nodes('groom').find(n=>n.name==='Waves')
globalThis.studioPortrait=name=>{
   assert.equal(name,'portrait.glb')
   const model=new T.Group()
   for(const n of eyes){
      const eye=new T.Group()
      eye.name=n.name;eye.position.fromArray(n.translation);model.add(eye)
   }
   return model
}
globalThis.portalImages={'motion/face5.bin':'data:application/octet-stream;base64,'+raw('motion/face5.bin').toString('base64')}
const camera=new T.PerspectiveCamera(33,.8,.01,20)
camera.position.set(.22,1.57,2)
camera.lookAt(0,1.52,0);camera.updateMatrixWorld()
const guide=new Float32Array(1260*count),faces=[]
const digits=new Float32Array(240*count)
const output=path.join(source,'captures/stage5')
fs.mkdirSync(output,{recursive:true})
for(const {room,first,count:frames} of meta.scenes){
   const actor=new Dancer(room),face=await visage(room)
   const hair=new Tresses(room,{userData:waves.extras})
   const viewer=new T.Vector3(),focus=new T.Vector3(),q=new T.Quaternion()
   // Same studio camera, focus priorities and half-second warm-up as painter.ts.
   for(let k=-15;k<frames;k++){
      const t=(k+first)/30,pose=actor.sample(k/30,t),body=pose.p
      const d=viewer.copy(camera.position).distanceTo(face.root.position)
      let w=0
      if(hasBrush(room)){focus.copy(NIB).applyMatrix4(pose.skin[8]);w=.54*pose.active}
      else if(room===8){focus.copy(body.leftHand).lerp(body.rightHand,.5);w=.51}
      else if(room===7){focus.copy(body.leftHand.y>body.rightHand.y?body.leftHand:body.rightHand);w=.34}
      if(w){
         viewer.copy(focus).sub(body.head).applyQuaternion(q.copy(actor.rotations[4]).invert())
         pose.gaze.lerp(focus,w*T.MathUtils.smoothstep(viewer.z,.04,.32))
      }
      pose.attention=Math.min(.90,pose.attention+.28*(1-T.MathUtils.smoothstep(d,1.5,3.1)))
      face.update(t,camera,pose);hair.update(t,face.pivot,pose,true)
      if(k<0)continue
      const h=hair.state(),f=face.state()
      const {liveWeight,pupil,focus:fixation,sources}=face.root.userData.faceReport()
      assert(liveWeight===0&&Object.keys(f.morphs).length===17&&sources.length)
      assert(h.chains===15&&h.links===12&&hair.report().rootGap<1e-5)
      faces.push({...f,pupil,focus:fixation,sources})
      guide.set(h.points,(k+first)*1260)
      guide.set(h.rotations,(k+first)*1260+540)
   }
   // The glove controller samples twice as fast as the body and bakes every
   // second pose after a 48-tick lead-in, including locked prop grips.
   const dancer=new Dancer(room),fingers=new FingerMotion(room,hasBrush(room),hasPalette(room))
   for(let k=-48;k<frames*2;k++){
      const t=k/60
      fingers.update(t,dancer.sample(t),0)
      if(k>=0&&k%2===0)digits.set(fingers.rotations.value,(first+k/2)*240)
   }
   console.log(room+1,'frames',frames,'total',faces.length)
}
assert.equal(faces.length,count)
assert(guide.every(Number.isFinite)&&digits.every(Number.isFinite))
const streams={'hair.f32':Buffer.from(guide.buffer),'face.json':Buffer.from(JSON.stringify(faces)),'digits.f32':Buffer.from(digits.buffer)}
const streamSHA256={}
for(const [file,body]of Object.entries(streams)){
    fs.writeFileSync(path.join(output,file),body)
    streamSHA256[file]=hash(body)
}
const record={...meta,count,checksums,solar,pairs:BONE_JOINTS,nib:NIB.toArray(),
   bind:Object.fromEntries(Object.entries(BIND).map(([k,v])=>[k,v.toArray()])),
   pivots:fingerPivots.map(v=>v.toArray()),eyeCenters:eyes.map(n=>n.translation),streamSHA256}
fs.writeFileSync(path.join(output,'score.json'),JSON.stringify(record,null,2))
console.log('Actor samples',streamSHA256)
