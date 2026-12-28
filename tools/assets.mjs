import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
import {deflateSync,inflateSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {resolve,dirname,join} from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {encoder} from './geometry.mjs'
import {recover} from '../src/recover.mjs'

const top=fileURLToPath(new URL('../',import.meta.url))
const catalog=join(top,'src','catalog.json')
const bundle=join(top,'public','packs')
const hash=data=>createHash('sha256').update(data).digest('hex')
const block=3*1024*1024
const action=process.argv[2]||'verify'
const names=['models','motion','capture']
let manifest={}
if(action==='pack'){
  if(!process.argv[3])throw Error('Pass an existing model, motion and capture asset directory')
  const rawRoot=resolve(process.argv[3])
  const encode=encoder(await readFile(join(rawRoot,'models/wardrobe.glb')))
  await mkdir(bundle,{recursive:true})
  for(const dir of names){
    for(const file of (await readdir(join(rawRoot,dir))).sort((a,b)=>a==='wardrobe.glb'?-1:b==='wardrobe.glb'?1:a<b?-1:a>b?1:0)){
      if(!/\.(glb|prt|task|bin|wasm)$/.test(file))continue
      const id=dir+'/'+file
      const data=await readFile(join(rawRoot,id))
      const body=encode(id,data)
      const compressed=deflateSync(body.bytes,{level:9})
      const zipped=compressed.length<body.bytes.length*.98
      const bytes=zipped?compressed:body.bytes
      const parts=[]
      for(let i=0;i<bytes.length;i+=block){
        const piece=bytes.subarray(i,i+block)
        const tag=hash(piece)
        const key=file.replaceAll('.','-')+'-'+i/block+'-'+tag.slice(0,12)+'.bin'
        await writeFile(join(bundle,key),piece)
        parts.push({key,size:piece.length,hash:tag})
      }
      manifest[id]={length:data.length,sha256:hash(data),zipped,format:body.format,base:body.base,parts}
    }
  }
  assert.equal(Object.keys(manifest).length,16)
  await writeFile(catalog,JSON.stringify(manifest,null,2)+'\n')
}else{
  manifest=JSON.parse(await readFile(catalog,'utf8'))
}
let before=0,travel=0,capture=0,blocks=0,base
for(const [path,s] of Object.entries(manifest)){
  if(!/^(models|motion|capture)\/[a-zA-Z0-9_.-]+$/.test(path))throw Error('Invalid asset identifier')
  const chunks=await Promise.all(s.parts.map(async part=>{
    if(!/^[a-zA-Z0-9_-]+\.bin$/.test(part.key))throw Error('Invalid asset name')
    const b=await readFile(join(bundle,part.key))
    assert.equal(hash(b),part.hash)
    assert.equal(b.length,part.size)
    return b
  }))
  blocks+=chunks.length
  const packed=Buffer.concat(chunks)
  const content=s.zipped?inflateSync(packed):packed
  const decoded=recover(Uint8Array.from(content).buffer,s.format,s.base?base:undefined)
  if(path==='models/wardrobe.glb')base=decoded
  const data=Buffer.from(decoded)
  assert.equal(data.length,s.length);assert.equal(hash(data),s.sha256)
  before+=data.length
  if(path.startsWith('capture/'))capture+=packed.length
  else travel+=packed.length
  if(action==='unpack'){
    const out=join(top,'unpacked',path)
    await mkdir(dirname(out),{recursive:true})
    await writeFile(out,data)
  }
}
console.log({files:Object.keys(manifest).length,blocks,before,travel,capture,checked:true})
