import {bytes5} from './data5.ts'
import type {TrackedHands,FacialCapture} from './input5.ts'

export interface Recognition5{
  time:number
  face:FacialCapture|null
  turn:[number,number,number]
  hands:TrackedHands
  points:number[][]
  land0?:Float32Array
  land1?:Float32Array
  ms:number
}

export class Reader5 {
 private workers:Worker[]=[]
 private results:Array<Recognition5|undefined>=[]
 private arrivals=0
 private warm=0
 private handles:string[]=[]
 private disposed=false
 private timer=0
 busy=false
 ready=false
 constructor(private receive:(data:Recognition5)=>void,private error:(cause:string)=>void,
   readonly split=navigator.hardwareConcurrency>=8&&!matchMedia('(pointer:coarse)').matches,
   readonly device:'CPU'|'GPU'='CPU') {}

 async start(){
   try{
     // i8x16.splat, SIMD is probed locally to avoid requesting a second binary.
     const simd=WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,9,1,7,0,65,0,253,15,26,11]))
     const lib=simd?'vision_wasm_internal':'vision_wasm_nosimd_internal'
     const [solver,sdk,loader,wasm,face,hand]=await Promise.all(
       ['solve.js','tasks.js',lib+'.js',lib+'.wasm','face_landmarker.task','hand_landmarker.task'].map(f=>bytes5('capture/'+f))
     )
     if(this.disposed)return
     const run=URL.createObjectURL(new Blob([loader,'\n;\n',sdk,'\n;\n',solver],{type:'text/javascript'}))
     this.handles.push(run)
     this.timer=window.setTimeout(()=>{this.stop();this.error('追踪器启动超时。')},45000)
     const passes=this.split?['face','hand']:['both']
     for(const [index,role] of passes.entries()){
       const w=new Worker(run,{name:'Camellia · '+role})
       this.workers.push(w)
       w.onmessage=({data})=>{
         if(this.disposed)return
         if(data.kind==='ready'&&++this.warm===passes.length){this.ready=true;window.clearTimeout(this.timer)}
         if(data.kind==='motion'){
           this.results[index]=data.tracks
           if(++this.arrivals===passes.length){
             const result=this.results[0]!,second=this.results[1]
             if(second){
               result.hands=second.hands
               result.land0=second.land0;result.land1=second.land1
               result.ms=Math.max(result.ms,second.ms)
             }
             window.clearTimeout(this.timer)
             this.busy=false
             this.receive(result)
           }
         }
         if(data.kind==='error'){this.stop();this.error(data.message)}
       }
       w.onerror=e=>{if(!this.disposed){this.stop();this.error(e.message)}}
       w.postMessage({kind:'boot',src:{wasm,role,device:this.device,face:role==='hand'?null:face,hand:role==='face'?null:hand}})
     }
   }catch(e){if(!this.disposed){this.stop();this.error((e as Error).message)}}
 }
 async send(source:HTMLVideoElement|HTMLImageElement|HTMLCanvasElement,time:number){
   if(this.disposed||!this.ready||this.busy||!this.workers.length)return false
   this.busy=true
   this.timer=window.setTimeout(()=>{this.stop();this.error('识别单帧超时。')},this.device==='GPU'?23500:12000)
   try{
    const w=source instanceof HTMLVideoElement?source.videoWidth:source.width
    const h=source instanceof HTMLVideoElement?source.videoHeight:source.height
    this.arrivals=0
    const k=Math.min(1,848/Math.max(1,w,h))
    const first=await createImageBitmap(source,{resizeWidth:Math.round(w*k),resizeHeight:Math.round(h*k),resizeQuality:'low'})
    // The second detector sees a clone of the first frame even if a live
    // stream advanced while the two workers were being scheduled.
    const packets=this.split?[first,await createImageBitmap(first)]:[first]
    if(this.disposed){packets.forEach(b=>b.close());return false}
    for(const [j,bitmap] of packets.entries())this.workers[j].postMessage({kind:'frame',bitmap,time},[bitmap])
    return true
   }catch(e){this.busy=false;if(!this.disposed)this.error((e as Error).message);return false}
 }
 stop(){
   window.clearTimeout(this.timer);this.disposed=true
   this.busy=this.ready=false
   for(const w of this.workers)w.terminate()
   this.workers=[];this.results=[]
   this.handles.forEach(s=>URL.revokeObjectURL(s));this.handles.length=0
 }
}
