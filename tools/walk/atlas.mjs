// One large front face, five half-size sides. The extra 2.6 percent of
// projection is a guard band for anisotropic/bilinear sampling at the joins.
import sharp from 'sharp'
import {mkdir,writeFile} from 'node:fs/promises'
const root='screenshots/bake-'+(process.env.SIZE||1536)
const out='public/walk/rooms',pre='walk/media'
await mkdir(out,{recursive:true})
await mkdir(pre,{recursive:true})
const positions=[[0,0],[2,0],[2,1],[2,2],[0,2],[1,2]]
const tile=async (id,w,q,base)=>{
 const parts=await Promise.all(positions.map(async ([x,y],j)=>{
   const n=w*(j?1:2)
   const path=root+'/'+id+'-'+j+'.png'
   const image=base?j===0?await sharp(path).resize(n).png().toBuffer():await sharp(await sharp(path).resize(Math.max(13,Math.round(n/4.3))).png().toBuffer()).resize(n).png().toBuffer():await sharp(path).resize(n,n,{kernel:'lanczos3'}).png().toBuffer()
   return {input:image,left:x*w,top:y*w}
 }))
 const p=sharp({create:{width:w*3,height:w*3,channels:3,background:'#222'}}).composite(parts)
 return p.webp({quality:q,effort:w>256?4:6}).toBuffer()
}
const manifest=[]
const which=process.argv.slice(2).map(Number)
for(let id=0;id<12;id++){
 if(which.length&&!which.includes(id))continue
 const line=[]
 for(const [d,w,q,dir] of [['base',id===0?172:id===1?135:id===2?66:42,id===0?54:id===1?49:39,pre],['m',264,78,out],['h',680,85,out]]){
  if(process.env.BASE&&d!=='base')continue
  const img=await tile(id,w,q,d==='base')
  await writeFile(dir+'/'+d+id+'.webp',img)
  line.push(img.byteLength)
 }
 manifest.push(line)
 console.log(id,...line)
}
console.log('total bytes per tier',manifest.reduce((s,x)=>x.map((a,j)=>a+s[j]),[0,0,0]))
