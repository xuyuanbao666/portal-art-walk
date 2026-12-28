/** Add a distant LOD using more indices on the same animated vertex buffers.
 * Keep the performers' tested contact surfaces as exact subsets of the near mesh.
 * Re-running this step strips an earlier LOD before rebuilding it.
 */
import fs from 'node:fs'
import path from 'node:path'
import {strict as assert} from 'node:assert'
import {deflateSync} from 'node:zlib'
import {read,write,out,qa,tmp,smoothIndices,hash,stride,grid,glb} from './mesh.mjs'
import {decode,model} from './decode.mjs'
import {brushes} from './animate.mjs'
import {dyeIndex} from './shaders.mjs'
const dir=process.env.PACK?path.join(tmp,process.env.PACK):out
fs.mkdirSync(dir,{recursive:true})
const report=dir===out?qa:dir
const star=read(path.join(qa,'actor.json'))
const gowns=read(path.join(qa,'costumes.json'))
const spans=[]
const crownStrips=glb('groom').mesh('Crown').props.fibre_strips
// Reconstruct the near grid's vertex lookup. Never collapse across UV seams,
// disconnected roots or tiny wisps: a complete lock is much cleaner in motion.
function structured(part,indices){
 const d=[]
 if(part.name==='Crown'){
   for(let i=0;i<crownStrips.length/3;i++){
     const n=crownStrips[3*i+1],s=crownStrips[3*i+2]
     if(n>100)d.push([37,17,19,9])
     else if(i<13)d.push([4,10,...(i%2===0?[3,5]:[0,0])])
     else if(i%2===0)d.push([4,s>30?9:6,0,0])
   }
 }else if(part.name==='Waves'){
   for(let j=0;j<45;j++)d.push(j%3===0?[5,18,4,10]:[3,13,...(j%3===1?[3,6]:[0,0])])
 }else if(part.name.endsWith('_Bodice_Silk'))d.push([40,22,23,14])
 else if(part.name.endsWith('_Neck_Dermis'))d.push([26,12,15,7])
 else return null
 const cap=indices.length-d.reduce((s,[n,m])=>s+6*n*m,0)
 assert(cap>=0&&(cap===0||part.name==='Crown'))
 const reduced=Array.from(indices.subarray(0,cap))
 let index=cap
 for(const [n,m,a,b] of d){
   if(a>0){
     const remap=new Uint16Array((n+1)*(m+1))
     const full=grid(0,n,m,n,m)
     for(let j=0;j<full.length;j++)remap[full[j]]=indices[index+j]
     for(const i of grid(0,n,m,a,b))reduced.push(remap[i])
   }
   index+=6*n*m
 }
 assert.equal(index,indices.length)
 return reduced
}
const goals={Portrait:1320,LidMargin:80,Meniscus:0,Lacrimal_Caruncle:0,Lashes:0,Mouth:38,
             Crown:790,Camellia:160,Petal:102,Eardrops:70,Hairpin:94,Waves:1420}
function target(part){
 const n=part.name
 if(n in goals)return goals[n]
 if(n.startsWith('Brow'))return 40
 if(n.startsWith('Eye'))return n.endsWith('Limbus')?56:110
 if(part.group!=='dress'){
    if(/_[A-Za-z]+Hand_(Nail|Gilt|Pearl)$/.test(n))return 0
    return part.t
 }
 if(/_Train_(Silk|Satin)$|Sleeve_(Silk|Alloy)$|Yoke_|Leg_|Shoe_(Leather|Satin)$|Bodice_Diode/.test(n))return part.t
 if(/_Bodice_Silk/.test(n))return 642
 if(/_Neck_/.test(n))return 190
 if(/_Belt_Satin|_Collier_Gilt/.test(n))return part.t
 if(/_Belt_Pearl/.test(n))return 88
 if(/_Belt_Gilt/.test(n))return 105
 if(/_(Collier_Gilt|Bodice_Lace|Bodice_Gilt|Bodice_Alloy)/.test(n))return 78
 if(/_Bodice_Satin|_Belt_(Silk|Petal)/.test(n))return 90
 if(/Plate_|Sleeve_(Gilt|Satin|Diode)/.test(n))return part.t
 return 0
}
let prior=0,next=0
async function reduce(rec){
 const original=fs.readFileSync(path.join(out,rec.file))
 const pack=await decode(original.buffer.slice(original.byteOffset,original.byteOffset+original.length))
 const {meta,v,idx,atlas}=model(pack)
 const {n,ranges}=meta
 assert.equal(meta.stride,stride)
 const near=Object.values(ranges).reduce((t,r)=>Math.max(t,r.first+r.size),0)
 const low={},groups=[],far=[]
 let start=0,offset=0
 const q=new Int16Array(v.buffer)
 for(const part of rec.meshes){
   const goal=target(part)
   const prefix=['left','right','machine','brush','palette'].includes(part.group)
   const first=prefix?offset:near+far.length
   const indices=idx.subarray(offset,offset+part.t*3)
   const structure=structured(part,indices)
   assert(indices.every(x=>x>=start&&x<start+part.v))
   if(prefix){
     if(goal>0)assert.equal(goal,part.t)
   }else if(structure)far.push(...structure)
   else if(goal>=part.t)for(const x of indices)far.push(x)
   else if(goal>0){
     const p=new Float32Array(part.v*3)
     for(let k=0;k<part.v;k++)for(let a=0;a<3;a++)p[k*3+a]=q[(k+start)*20+a]/30000
     const shape={n:part.v,p,indices:Uint32Array.from(indices,x=>x-start)}
     const reduced=smoothIndices(shape,goal,{weld:true,limit:.145})
     for(const x of reduced)far.push(x+start)
   }
   const size=prefix?goal*3:near+far.length-first
   groups.push({...part,first,size,identical:goal>=part.t})
   if(!low[part.group])low[part.group]={first,size:0}
   if(size)assert.equal(low[part.group].first+low[part.group].size,first)
   low[part.group].size+=size
   start+=part.v;offset+=part.t*3
 }
 assert.equal(start,n);assert.equal(offset,near)
 const m=near+far.length
 const all=new Uint16Array(m)
 all.set(idx.subarray(0,near));all.set(far,near)
 const stream=Buffer.alloc(n*stride+m*2)
 stream.set(new Uint8Array(pack.data,pack.base,n*stride))
 let last=0
 for(let j=0;j<m;j++){
   const d=all[j]-last
   last=all[j]
   stream[n*stride+j]=d&255;stream[n*stride+j+m]=(d>>8)&255
 }
 const head=JSON.stringify({...meta,m,low})
 const header=Buffer.from(head+' '.repeat((4-head.length%4)%4))
 const u=Buffer.alloc(4);u.writeUInt32LE(header.length)
 const payload=Buffer.concat([u,header,stream,...(atlas?[atlas]:[])])
 const prefix=Buffer.alloc(8);prefix.write('PLR5');prefix.writeUInt32LE(payload.length,4)
 const output=Buffer.concat([prefix,deflateSync(payload,{level:9})])
 const proof=model(await decode(output.buffer.slice(output.byteOffset,output.byteOffset+output.length),true))
 assert.deepEqual(proof.v,v)
 assert.deepEqual(proof.atlas,atlas)
 assert.deepEqual(proof.idx.subarray(0,near),idx.subarray(0,near))
 assert.deepEqual(proof.idx,all)
 for(const part of groups)if(part.size>0&&!part.identical){
    assert(!/_Train_|Sleeve_|Leg_|Shoe_|Hand_|Brush_|Palette_/.test(part.name),part.name)
 }
 fs.writeFileSync(path.join(dir,rec.file),output)
 const plain=rec.nearBytes??original.length
 prior+=plain;next+=output.length
 const coarse=Object.values(low).reduce((s,x)=>s+x.size/3,0)
 Object.assign(rec,{nearBytes:plain,bytes:output.length,sha256:hash(output),totalIndices:m,coarse,low})
 console.log(rec.file,'extra B',output.length-plain,'tris',near/3,coarse)
 spans.push({name:rec.file,nearFaces:near/3,coarseFaces:coarse,nearVerticesIdentical:true,nearIndicesIdentical:true,groups})
}
for(const item of [star.asset,...gowns])await reduce(item)
const counts=dyeIndex.map((id,room)=>{
  const a=star.asset,d=gowns[id]
  const parts=['head','hair',brushes[room]?'brush':'left',room===0?'palette':room===10?'machine':'right']
  const sum=m=>parts.reduce((s,k)=>s+m[k].size/3,0)
  const count={room,near:d.triangles+sum(a.ranges),coarse:d.coarse+sum(a.low)}
  assert(count.near<40000&&count.coarse<count.near)
  return count
})
write(path.join(report,'actor.json'),star)
write(path.join(report,'costumes.json'),gowns)
write(path.join(report,'tier.json'),{prior,next,counts,spans})
console.table(counts)
console.log('Additional bytes',next-prior)
