import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {loadPacked} from './packed'

const models=new Map<string,Promise<T.Group>>()
const loader=new GLTFLoader()
const packaged=(globalThis as typeof globalThis & {portalImages?:Record<string,string>}).portalImages
export function binary(uri:string):ArrayBuffer{
 const value=uri.slice(uri.indexOf(',')+1)
 const typed=Uint8Array as typeof Uint8Array & {fromBase64?:(token:string)=>Uint8Array<ArrayBuffer>}
 if(typed.fromBase64)return typed.fromBase64(value).buffer
 const raw=atob(value),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 return bytes.buffer
}
async function read(name:string){
 const uri='models/'+name
 const data=packaged?.[uri]
 if(data){
   let raw=binary(data)
   if(data.startsWith('data:application/x-deflate;')){
     raw=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
   }
   const model=await loader.parseAsync(raw,'')
   delete packaged![uri]
   return model.scene
 }
 return (await loader.parseAsync(await loadPacked(uri),'')).scene
}
export async function loadModel(name:string):Promise<T.Group>{
 if(!models.has(name))models.set(name,read(name))
 const original=await models.get(name)!
 return clone(original) as T.Group
}
