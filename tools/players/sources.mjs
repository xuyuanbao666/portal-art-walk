/** Build tools use the checked-in archive + the same TypeScript actor as the
 * full studio. Resolve these modules on Node without starting Vite or WebGL.
 */
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {inflateSync} from 'node:zlib'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {recover} from '../../src/recover.mjs'
const project=fileURLToPath(new URL('../..',import.meta.url))
export const source=path.join(project,'screenshots/players/tmp/original')
export const raw=key=>fs.readFileSync(path.join(source,'public',key))
export const bytes=key=>Uint8Array.from(raw(key)).buffer
export const hash=data=>createHash('sha256').update(data).digest('hex')
const catalog=JSON.parse(fs.readFileSync(path.join(project,'src/catalog.json'),'utf8'))
export function unpack(){
 let base
 for(const [id,s]of Object.entries(catalog)){
   if(id.startsWith('capture/')||id==='models/filaments5.bin')continue
   assert(/^(models|motion)\/[a-zA-Z0-9_.-]+$/.test(id))
   const target=path.join(source,'public',id)
   if(fs.existsSync(target)&&hash(fs.readFileSync(target))===s.sha256){
      if(id==='models/wardrobe.glb')base=bytes(id)
      continue
   }
   const parts=s.parts.map(({key,size,hash:tag})=>{
      assert(/^[a-zA-Z0-9_-]+\.bin$/.test(key))
      const piece=fs.readFileSync(path.join(project,'public/packs',key))
      assert.equal(piece.length,size);assert.equal(hash(piece),tag)
      return piece
   })
   const compressed=Buffer.concat(parts)
   const decoded=recover(Uint8Array.from(s.zipped?inflateSync(compressed):compressed).buffer,s.format,s.base?base:undefined)
   if(id==='models/wardrobe.glb')base=decoded
   const body=Buffer.from(decoded)
   assert.equal(body.length,s.length);assert.equal(hash(body),s.sha256)
   fs.mkdirSync(path.dirname(target),{recursive:true})
   fs.writeFileSync(target,body)
 }
}
export async function stage(){
 const outfile=path.join(source,'performance.mjs')
 await build({stdin:{contents:[
  'export * from "./src/rig.ts"','export {Dancer,decodeScore} from "./src/repertoire.ts"',
  'export {handChannel,FingerMotion,fingerPivots} from "./src/tailor4Digits.ts"',
  'export {fitGrip5} from "./src/hands5Grip.ts"','export {decodeHands5,setHandSource,sunGrip5} from "./src/hands5.ts"',
  'export {fitSolarDisc} from "./src/tailor4Sun.ts"','export {visage} from "./src/visage.ts"',
  'export {Tresses} from "./src/groom4Dynamics.ts"','export {decodeWeave5,sampleWeave5} from "./src/weave5.ts"'
 ].join('\n'),loader:'ts',resolveDir:project},bundle:true,format:'esm',platform:'node',
 packages:'external',target:'node22',outfile,plugins:[{
    name:'pose-only',
    setup(c){
      // Portrait state only reads two eye pivots. Discard render materials and
      // geometry here; actor.mjs loads all surface data from the original GLBs.
      c.onResolve({filter:/^\.\/glb$/},()=>({path:'eye-root',namespace:'motion'}))
      c.onLoad({filter:/.*/,namespace:'motion'},()=>({contents:'export const loadModel=n=>globalThis.studioPortrait(n)'}))
    }
 }]})
 return import(pathToFileURL(outfile).href)
}
// The offline viewer only needs clip starts, counts and sampler offsets.
export async function scenes(){
 const {decode}=await import('./decode.mjs')
 const list=[]
 let first=0
 for(let index=1;index<=12;index++){
   const name='act'+String(index).padStart(2,'0')+'.bin'
   const data=fs.readFileSync(path.join(project,'public/walk/players',name))
   const {meta}=await decode(Uint8Array.from(data).buffer)
   list.push({room:meta.room,first,count:meta.frames,start:meta.start})
   first+=meta.frames
 }
 assert.equal(first,3847)
 return list
}
