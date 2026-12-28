/** Offline GLB reader, attribute-aware surface reduction and PLR5 encoding.
 * All coordinates are in painter space, metres, +Y up, +Z towards the visitor.
 */
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {deflateSync} from 'node:zlib'
import {strict as assert} from 'node:assert'
import {MeshoptSimplifier as S} from 'meshoptimizer'
import sharp from 'sharp'
export const root=path.resolve(fileURLToPath(new URL('../..',import.meta.url)))
export const src=path.resolve(root,'../Portal')
export const out=path.join(root,'public/walk/players')
export const qa=path.join(root,'screenshots/players')
export const tmp=path.join(qa,'tmp')
export const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
export const write=(p,d)=>fs.writeFileSync(p,JSON.stringify(d,null,2))
export const hash=raw=>createHash('sha256').update(raw).digest('hex')
export const lerp=(a,b,f)=>a+(b-a)*f
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const ease=(x,a,b)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)}
export const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
export const encoded=v=>v<.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055
export const rgb=v=>[v>>16,(v>>8)&255,v&255].map(x=>x/255)
export const kinds={skin:0,white:1,iris:2,hair:3,petal:4,gold:5,pearl:6,silk:7,satin:8,lace:9,leather:10,paint:11,diode:12,dark:13,nail:14,alloy:15,brow:16}
export const stride=40
sharp.concurrency(1)
sharp.cache(false)
await S.ready
S.useExperimentalFeatures=true
export function glb(name){
 const file=path.join(src,'public/models',name+'.glb'),bin=fs.readFileSync(file)
 const bytes=bin.readUInt32LE(12)
 const info=JSON.parse(bin.toString('utf8',20,20+bytes))
 const offset=28+bytes
 function data(id,start=0){
   const v=info.bufferViews[id]
   assert(!v.byteStride)
   return offset+bin.byteOffset+(v.byteOffset||0)+start
 }
 function accessor(id){
   const a=info.accessors[id]
   const ctor=type=>({5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[type])
   const T=ctor(a.componentType),w=a.type==='SCALAR'?1:Number(a.type.slice(-1))
   const result=a.bufferView===undefined?new T(a.count*w):new T(bin.buffer,data(a.bufferView,a.byteOffset),a.count*w)
   if(a.sparse){
      const {indices,values,count}=a.sparse,C=ctor(indices.componentType)
      const ids=new C(bin.buffer,data(indices.bufferView,indices.byteOffset),count)
      const vals=new T(bin.buffer,data(values.bufferView,values.byteOffset),count*w)
      for(let i=0;i<count;i++)result.set(vals.subarray(i*w,(i+1)*w),ids[i]*w)
   }
   return result
 }
 function mesh(n){
    const node=typeof n==='number'?info.nodes[n]:info.nodes.find(x=>x.name===n)
    const x=info.meshes[node.mesh],p=x.primitives[0]
    const a=Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,accessor(v)]))
    const target=Object.fromEntries((x.extras?.targetNames||[]).map((name,k)=>[name,accessor(p.targets[k].POSITION)]))
    return {name:node.name,props:node.extras||{},node,n:a.POSITION.length/3,p:a.POSITION,
        normals:a.NORMAL,tex:a.TEXCOORD_0,indices:new Uint32Array(accessor(p.indices)),a,target}
 }
 function image(name){
   let im=info.images.find(x=>x.name===name)
   if(!im)throw Error('No image '+name)
   const v=info.bufferViews[im.bufferView],at=offset+(v.byteOffset||0)
   return sharp(bin.subarray(at,at+v.byteLength)).removeAlpha()
 }
 return {name,info,mesh,image,sha:hash(bin)}
}
export async function sampler(image,size){
 const {data,info}=await image.resize(size,size,{fit:'fill'}).raw().toBuffer({resolveWithObject:true})
 const n=info.channels
 return (u,v)=>{
  const i=clamp(u*size-.5,0.,size-1.001),j=clamp(v*size-.5,0.,size-1.001)
  const x=Math.floor(i),y=Math.floor(j),a=i-x,b=j-y
  const at=(y*size+x)*n
  return [0,1,2].map(k=>lerp(lerp(data[at+k],data[at+n+k],a),lerp(data[at+n*size+k],data[at+n*(size+1)+k],a),b)/255)
 }
}
export const one=i=>[i*1024+1023,0,0]
export function packed(a){
 const parts=a.filter(x=>x[1]>.00039).sort((i,j)=>j[1]-i[1]).slice(0,3)
 if(!parts.length)throw Error('Unweighted vertex')
 const total=parts.reduce((n,v)=>n+v[1],0)
 let used=0,result=[0,0,0]
 for(let i=parts.length-1;i>=0;i--){
    const level=i?Math.round(parts[i][1]*1023/total):1023-used
    used+=level
    result[i]=level?parts[i][0]*1024+level:0
 }
 return result
}
export const vector=(a,i)=>[a[i*3],a[i*3+1],a[i*3+2]]
export const uv=(a,i)=>a?[a[2*i],a[2*i+1]]:[0.,0.]
export function part(m,j,kind,col,bone=one(4),tex=[0.,0.]){
 return {pos:vector(m.p,j),normal:vector(m.normals,j),kind,col,bone,uv:tex}
}
export function smoothIndices(m,triangles,{weld=false,lock=false,features=null,limit=.025}={}){
 let index=m.indices
 if(weld){
   const coords=new Map(),map=new Uint32Array(m.n)
   for(let i=0;i<m.n;i++){
     const k=vector(m.p,i).map(x=>Math.round(x*1e6)).join('/')
     if(!coords.has(k))coords.set(k,i)
     map[i]=coords.get(k)
   }
   index=index.map(x=>map[x])
 }
 if(triangles*3>=index.length)return index
 // The source portrait has split glTF vertices at UV seams. Compact unused
 // aliases before QEM, or they are treated as permanent complex vertex locks.
 const ids=Uint32Array.from(new Set(index))
 const remap=new Uint32Array(m.n)
 ids.forEach((id,i)=>remap[id]=i)
 index=index.map(x=>remap[x])
 const positions=new Float32Array(ids.length*3)
 for(let i=0;i<ids.length;i++)positions.set(m.p.subarray(ids[i]*3,ids[i]*3+3),i*3)
 const flags=lock?['LockBorder']:[]
 let simple
 if(features){
    const ar=features(0),n=ar.length
    const d=new Float32Array(n*ids.length)
    for(let i=0;i<ids.length;i++)d.set(features(ids[i]),n*i)
    ;[simple]=S.simplifyWithAttributes(index,positions,3,d,n,Array(n).fill(1),null,triangles*3,limit,flags)
 }else [simple]=S.simplify(index,positions,3,triangles*3,limit,flags)
 if(simple.length>triangles*4.3&&!lock){
    const [a]=S.simplify(index,positions,3,triangles*3,.1,flags)
    if(a.length<simple.length)simple=a
 }
 return simple.map(x=>ids[x])
}
export function grid(start,n,m,width,rows,reverse=false){
 const levels=Array.isArray(rows)?rows:Array.from({length:rows+1},(_,i)=>Math.round(i*m/rows))
 const ring=Array.isArray(width)?width:Array.from({length:width+1},(_,i)=>Math.round(i*n/width))
 const index=[]
 for(let j=1;j<levels.length;j++){
   const from=start+(n+1)*levels[j-1],to=start+(n+1)*levels[j]
   for(let i=1;i<ring.length;i++){
     const a=from+ring[i-1],b=from+ring[i],c=to+ring[i],d=to+ring[i-1]
     if(reverse)index.push(a,d,c,a,c,b)
     else index.push(a,b,c,a,c,d)
   }
 }
 return index
}
export function subsampleStrips(m,fn){
 const raw=m.props.fibre_strips
 const index=[]
 for(let k=0;k<raw.length;k+=3){
    const [i,n,s]=raw.slice(k,k+3)
    const options=fn(k/3,n,s)
    if(!options)continue
    index.push(...grid(i,n,s,options[0],options[1]))
 }
 return index
}
export class Batch{
 constructor(){this.points=[];this.faces=[];this.ranges={};this.stats=[]}
 submit(group,name,indices,vertex){
   const start=this.faces.length
   const remap=new Map()
   for(let j=0;j<indices.length;j++){
     let k=indices[j],id=remap.get(k)
     if(id===undefined){
       id=this.points.length
       const pt=vertex(k)
       remap.set(k,id);this.points.push(pt)
     }
     this.faces.push(id)
   }
   if(!this.ranges[group])this.ranges[group]={first:start,size:0}
   const record=this.ranges[group]
   assert.equal(record.first+record.size,start)
   record.size+=indices.length
   this.stats.push({group,name,v:remap.size,t:indices.length/3})
 }
 bake(file,extra,texture){
   const n=this.points.length,m=this.faces.length
   assert(n<65536&&m%3===0&&Math.max(...this.faces.slice(0,3000))<n)
   const raw=Buffer.alloc(n*stride)
   function short(value,at){assert(Number.isFinite(value));raw.writeInt16LE(clamp(Math.round(value),-32767,32767),at)}
   function byte(value,at){assert(Number.isFinite(value));raw[at]=clamp(Math.round(value),-127,127)&255}
   for(let i=0;i<n;i++){
     const v=this.points[i],o=stride*i
     for(let k=0;k<3;k++){
       let q=(v.pos[k]-(k===1?1:0))*30000
       assert(Math.abs(q)<32767,'vertex outside position bounds '+q)
       short(q,o+k*2);byte(v.normal[k]*127,o+6+k)
       assert(Number.isFinite(v.col[k]),'colour '+i)
       raw[o+9+k]=clamp(Math.round(v.col[k]*255),0,255)
       raw.writeUInt16LE(v.bone[k]||0,o+14+2*k)
     }
     assert(Number.isInteger(v.kind))
     raw[o+12]=v.kind
     raw.writeUInt16LE(v.band||0,o+20)
     if(v.uv)for(let j=0;j<2;j++)short(v.uv[j]*2048,o+22+2*j)
     if(v.chart)for(let j=0;j<2;j++)raw.writeUInt16LE(v.chart[j],o+26+2*j)
     for(let j=0;j<4;j++){
       if(v.move)byte(v.move[j]*10000,o+30+j)
       if(v.pose)byte(v.pose[j]*10000,o+34+j)
     }
   }
   // Byte planes and second-order index differencing compress repeating
   // skin codes and spline strips without external decoders.
   const stream=Buffer.alloc(n*stride+m*2)
   for(let j=0;j<stride;j++){
     let prev=0
     const continuous=j<9||j===22||j===24||j===26||j===28
     for(let i=0;i<n;i++){
       const v=raw[stride*i+j]
       stream[j*n+i]=continuous?(v-prev)&255:v
       prev=v
     }
   }
   let last=0
   for(let j=0;j<m;j++){
     const diff=this.faces[j]-last
     last=this.faces[j]
     stream[n*stride+j]=diff&255;stream[n*stride+j+m]=(diff>>8)&255
   }
   const head=JSON.stringify({n,m,ranges:this.ranges,stride,...extra})
   const meta=Buffer.from(head+' '.repeat((4-head.length%4)%4))
   const u=Buffer.alloc(4);u.writeUInt32LE(meta.length)
   const payload=Buffer.concat([u,meta,stream,...(texture?[texture]:[])])
   const compressed=deflateSync(payload,{level:9})
   const prefix=Buffer.alloc(8);prefix.write('PLR5');prefix.writeUInt32LE(payload.length,4)
   const output=Buffer.concat([prefix,compressed])
   fs.writeFileSync(path.join(out,file),output)
   const status={file,sha256:hash(output),bytes:output.length,triangles:m/3,vertices:n,ranges:this.ranges,meshes:this.stats}
   console.log(file,'triangles',m/3,'vertices',n,'bytes',output.length,JSON.stringify(this.ranges))
   return status
 }
}
