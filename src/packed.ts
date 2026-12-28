import catalog from './catalog.json'
import {recover} from './recover.mjs'

type Part={key:string,size:number,hash:string}
type Pack={length:number,sha256:string,zipped:boolean,format?:string,base?:string,parts:Part[]}
type Progress=(done:number,total:number)=>void
const bank:Record<string,Pack>=catalog
const total=Object.entries(bank).filter(([n])=>!n.startsWith('capture/'))
 .reduce((n,[,f])=>n+f.parts.reduce((m,p)=>m+p.size,0),0)
let notify:Progress|undefined
const received=new Map<string,number>()
let done=0
export const hasPacked=(path:string)=>Object.hasOwn(bank,path)
export function assetProgress(listener?:Progress){notify=listener}
function progress(p:Part,n:number){
 if(!notify)return
 const prior=received.get(p.key)||0
 const count=Math.max(prior,Math.min(n,p.size))
 done+=count-prior;received.set(p.key,count)
 notify(done,total)
}
const queue:Array<()=>void>=[]
let free=5
async function slot<T>(run:()=>Promise<T>){
 if(free>0)free--
 else await new Promise<void>(ok=>queue.push(ok))
 try{return await run()}
 finally{const next=queue.shift();if(next)next();else free++}
}
async function piece(p:Part):Promise<ArrayBuffer>{
 for(let attempt=0;attempt<3;attempt++){
  const abort=new AbortController()
  let timer=0
  const watchdog=()=>{clearTimeout(timer);timer=window.setTimeout(()=>abort.abort(),35000)}
  try{
   watchdog()
   const res=await fetch('./packs/'+p.key,{signal:abort.signal,cache:attempt?'reload':'default',credentials:'omit'})
   if(!res.ok)throw Error(p.key+' (HTTP '+res.status+')')
   const buf=new Uint8Array(p.size)
   if(res.body){
      const stream=res.body.getReader()
      let at=0
      for(;;){
       const {done,value}=await stream.read()
       if(done)break
       watchdog()
       buf.set(value,at);at+=value.byteLength
       progress(p,at)
      }
      if(at!==p.size)throw Error('Incomplete transfer '+p.key)
   }else{
      const b=await res.arrayBuffer()
      if(b.byteLength!==p.size)throw Error('Incomplete transfer '+p.key)
      buf.set(new Uint8Array(b))
   }
   if(globalThis.crypto?.subtle){
     const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',buf))
     if(Array.from(hash,v=>v.toString(16).padStart(2,'0')).join('')!==p.hash)throw Error('Asset checksum mismatch '+p.key)
   }
   progress(p,p.size)
   return buf.buffer
  }catch(err){
    if(attempt===2)throw err
    await new Promise(resolve=>setTimeout(resolve,420*(attempt+1)))
  }finally{clearTimeout(timer)}
 }
 throw Error('Missing '+p.key)
}

let reference:Promise<ArrayBuffer>|undefined
export function loadPacked(path:string):Promise<ArrayBuffer>{
 if(path==='models/wardrobe.glb')return reference??=decode(path)
 return decode(path)
}
async function decode(path:string):Promise<ArrayBuffer>{
 const spec=bank[path]
 if(!spec)throw Error('Unlisted resource '+path)
 const referenceBuffer=spec.base?loadPacked(spec.base):null
 const chunks=await Promise.all(spec.parts.map(p=>slot(()=>piece(p))))
 const input=new Blob(chunks)
 const bytes=spec.zipped?await new Response(input.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer():
   chunks.length===1?chunks[0]:await input.arrayBuffer()
 const output=recover(bytes,spec.format,referenceBuffer?await referenceBuffer:undefined)
 if(output.byteLength!==spec.length)throw Error('Incomplete resource '+path)
 return output
}
