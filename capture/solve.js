// Worker holds native landmark graphs. Pixels stay inside this worker, are
// never emitted on the result channel and are closed after each inference.
let face,hand,prior=0
const cap=(x,limit)=>Math.max(-limit,Math.min(limit,x))
async function init(src){
 const vision=VisionRuntime
 const factory=self.ModuleFactory
 const files={wasmLoaderPath:'',wasmBinaryPath:'embedded.wasm'}
 self.Module={wasmBinary:new Uint8Array(src.wasm),printErr:m=>/^INFO:/.test(m)?console.info(m):console.error(m)}
 const base=b=>({modelAssetBuffer:new Uint8Array(b),delegate:src.device==='GPU'?'GPU':'CPU'})
 if(src.role!=='hand')face=await vision.FaceLandmarker.createFromOptions(files,{
  baseOptions:base(src.face),runningMode:'VIDEO',numFaces:1,
  minFaceDetectionConfidence:.48,minFacePresenceConfidence:.48,
  outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true
 })
 self.ModuleFactory=factory
 self.Module={wasmBinary:new Uint8Array(src.wasm),printErr:m=>/^INFO:/.test(m)?console.info(m):console.error(m)}
 if(src.role!=='face')hand=await vision.HandLandmarker.createFromOptions(files,{
  baseOptions:base(src.hand),runningMode:'VIDEO',numHands:2,
  minHandDetectionConfidence:.47,minHandPresenceConfidence:.45,minTrackingConfidence:.45
 })
 self.postMessage({kind:'ready'})
}
const point=x=>[x.x,x.y,x.z]
const pack=points=>new Float32Array(points.flatMap(point))
function solve(bitmap,time){
 const stamp=prior=Math.max(prior+1,Math.round(time))
 const at=performance.now()
 const f=face?.detectForVideo(bitmap,stamp)
 const h=hand?.detectForVideo(bitmap,stamp)
 const tracks={time,face:null,turn:[0,0,0],hands:[null,null],points:[],light:0,ms:0,faces:0}
 if(f?.faceBlendshapes.length){
   tracks.faces=1
   tracks.face=Object.fromEntries(f.faceBlendshapes[0].categories.map(c=>[c.categoryName,c.score]))
   const m=f.facialTransformationMatrixes[0]?.data
   if(m)tracks.turn=[cap(Math.atan2(m[8],m[10]),1.2),cap(Math.asin(cap(m[9],1)),.93),cap(Math.atan2(-m[4],m[5]),.94)]
   const pts=f.faceLandmarks[0]
   tracks.points=[33,133,159,145,362,263,386,374,468,473,1,61,291,13,14,70,300].map(k=>point(pts[k]))
 }
 const hits=h?h.worldLandmarks.map((p,k)=>({p,k,v:h.handedness[k]?.[0]?.score||0})).sort((a,b)=>b.v-a.v):[]
 for(const {p,k} of hits){
   // Unmirrored video. A front-facing preview is reflected only by CSS.
   let side=h.handedness[k]?.[0]?.categoryName==='Right'?0:1
   if(tracks.hands[side])side=1-side
   tracks.hands[side]=pack(p)
   tracks['land'+side]=pack(h.landmarks[k])
 }
 tracks.ms=performance.now()-at
 self.postMessage({kind:'motion',tracks})
}
self.onmessage=async({data})=>{
 try{
   if(data.kind==='boot')await init(data.src)
   else if(data.kind==='frame')solve(data.bitmap,data.time)
 }catch(err){self.postMessage({kind:'error',message:err?.message||String(err)})}
 finally{if(data.bitmap)data.bitmap.close()}
}
