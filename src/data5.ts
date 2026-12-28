import {hasPacked,loadPacked} from './packed.ts'
// Accept the same local resources in the single-file and Vite editions.
const pending=new Map<string,Promise<ArrayBuffer>>()
export function bytes5(path:string):Promise<ArrayBuffer>{
  if(!pending.has(path))pending.set(path,fetchLocal(path).catch(e=>{pending.delete(path);throw e}))
  return pending.get(path)!
}
async function fetchLocal(path:string){
  const embedded=(globalThis as typeof globalThis & {portalImages?:Record<string,string>}).portalImages
  const value=embedded?.[path]
  if(value){
    const str=value.slice(value.indexOf(',')+1)
    const raw=Uint8Array as typeof Uint8Array & {fromBase64?:(s:string)=>Uint8Array<ArrayBuffer>}
    let bytes:Uint8Array<ArrayBuffer>
    if(raw.fromBase64)bytes=raw.fromBase64(str)
    else {
      const binary=atob(str)
      bytes=new Uint8Array(binary.length)
      for(let j=0;j<bytes.length;j++)bytes[j]=binary.charCodeAt(j)
    }
    delete embedded![path]
    if(value.startsWith('data:application/x-deflate;')){
      return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
    }
    return bytes.buffer
  }
  if(hasPacked(path))return loadPacked(path)
  const response=await fetch('./'+path)
  if(!response.ok)throw Error('缺少本地资源 '+path)
  return response.arrayBuffer()
}
