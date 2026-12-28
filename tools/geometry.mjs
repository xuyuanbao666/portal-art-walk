import {createHash} from 'node:crypto'
import {deflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
const hash=b=>createHash('sha256').update(b).digest('hex')
const widths={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}
const fields={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
const types={1:Uint8Array,2:Uint16Array,4:Uint32Array}
const bytes=b=>deflateSync(b,{level:2}).length

function curves(src){
  assert.equal(src.readUInt32LE(12),64)
  const data=Uint8Array.from(src)
  const w=new Uint16Array(data.buffer,16)
  for(let a=0;a<w.length;a+=256){
    for(let n=0;n<3;n++)
      for(let j=a+255;j>=a+4;j--)w[j]-=w[j-4]
  }
  const body=Buffer.alloc(src.length)
  src.copy(body,0,0,16)
  const count=w.length/4
  for(let j=0;j<4;j++){
    const lo=16+2*j*count,hi=lo+count
    for(let k=0;k<count;k++){
      const a=(w[4*k+j]<<16)>>16,v=(a<<1)^(a>>31)
      body[lo+k]=v&255;body[hi+k]=v>>8
    }
  }
  return body
}
function views(src){
  const n=src.readUInt32LE(12),head=JSON.parse(src.subarray(20,20+n))
  const shape=new Map()
  for(const a of head.accessors){
    const word=widths[a.componentType],stride=word*fields[a.type]
    if(a.bufferView!=null&&word&&stride)shape.set(a.bufferView,[word,stride])
  }
  return head.bufferViews.map((view,i)=>{
    const pos=28+n+(view.byteOffset??0),size=view.byteLength
    const data=src.subarray(pos,pos+size)
    return {pos,size,data,key:hash(data),geometry:shape.get(i)}
  })
}
function transform(buffer,word,stride,delta){
  const data=Uint8Array.from(buffer),out=Buffer.alloc(data.length)
  if(delta){
    const x=new types[word](data.buffer)
    const shift=32-word*8
    for(let j=x.length-1;j>=stride/word;j--){
      const diff=((x[j]-x[j-stride/word])<<shift)>>shift
      x[j]=(diff<<1)^(diff>>31)
    }
  }
  let offset=0
  for(let lane=0;lane<stride;lane++)
    for(let i=lane;i<data.length;i+=stride)out[offset++]=data[i]
  return out
}
// The five costumes share the same hands, shoes, and many index buffers.
// Refer to byte-identical ranges in the first glTF instead of resending them.
export function encoder(reference){
  const shared=new Map(views(reference).map(v=>[v.key,v.pos]))
  return (id,src)=>{
    if(id==='models/filaments5.bin')return {bytes:curves(src),format:'curves'}
    if(!id.endsWith('.glb'))return {bytes:src}
    const layout=[],payload=Buffer.from(src)
    const use=id.startsWith('models/wardrobe-')
    for(const {pos,size,data,key,geometry} of views(src)){
      if(size<144)continue
      if(use&&shared.has(key)){
        layout.push([pos,size,0,shared.get(key)])
        payload.fill(0,pos,pos+size);continue
      }
      if(!geometry||size%geometry[1]||pos%geometry[0])continue
      const [word,stride]=geometry
      let best=bytes(data)-12,choice
      for(const delta of [0,1]){
         const trial=transform(data,word,stride,delta)
         const weight=bytes(trial)
         if(weight<best){best=weight;choice={delta,trial}}
      }
      if(choice){
        layout.push([pos,size,word,stride,choice.delta])
        choice.trial.copy(payload,pos)
      }
    }
    const head=Buffer.from(JSON.stringify(layout)),tag=Buffer.alloc(4)
    tag.writeUInt32LE(head.length)
    return {bytes:Buffer.concat([tag,head,payload]),format:'views',base:use?'models/wardrobe.glb':undefined}
  }
}
