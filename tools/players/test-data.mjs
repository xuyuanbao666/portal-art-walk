/** Compare compact motion to the actual desktop tape; pipe reduced cloth
 * into the original triangle-intersection predicate without temporary movies.
 */
import {readFileSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import path from 'node:path'
import {decode,model,take} from './decode.mjs'
import {performer,brushes} from './animate.mjs'
import {dyeIndex} from './shaders.mjs'
import {cpuDrape} from './cpu.mjs'
import {decodeScore,Dancer} from '../../../Portal/src/repertoire.ts'
import {decodeWeave5,sampleWeave5} from '../../../Portal/src/weave5.ts'
import {NIB} from '../../../Portal/src/rig.ts'
const root=fileURLToPath(new URL('../..',import.meta.url))
const src=path.join(root,'../Portal')
const dir=path.join(root,'public/walk/players')
const qa=path.join(root,'screenshots/players')
const data=f=>JSON.parse(readFileSync(path.join(qa,f),'utf8'))
const packet=async name=>{
 const owner=process.env.MOTION&&name.startsWith('act')&&name!=='actor.bin'?path.join(qa,'tmp',process.env.MOTION):dir
 const raw=readFileSync(path.join(owner,name))
 const input=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)
 const [a,b]=await Promise.all([decode(input),decode(input,true)])
 assert.deepEqual(new Uint8Array(a.data),new Uint8Array(b.data))
 return a
}
const actor=model(await packet('actor.bin'))
const dresses=await Promise.all(Array.from({length:5},(_,i)=>packet('dress'+i+'.bin').then(model)))
const actorMeta=data('actor.json').asset,dressMeta=data('costumes.json')
const raw=readFileSync(path.join(src,'public/motion/camellia.prt'))
const meta=decodeScore(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))
const solar=JSON.parse(readFileSync(path.join(src,'captures/stage5/score.json'),'utf8')).solar
const args=process.argv.slice(2),name=process.env.CHECK||'accuracy'
const exact=args.includes('--exact')
const reference=new Float32Array(3048)
if(exact){
 const n=readFileSync(path.join(src,'public/motion/weave5.bin'))
 await decodeWeave5(n.buffer.slice(n.byteOffset,n.byteOffset+n.byteLength))
}
function feed(a,q){
 for(let j=0;j<624;j++)for(let k=0;k<3;k++)q[4*j+k]=a[3*j+k]
 for(let j=0;j<98;j++)for(let k=0;k<3;k++){
   const start=1872+j*12,at=2496+12*j+4*k
   q[at]=a[start+3*k];q[at+1]=a[start+3*k+1];q[at+2]=a[start+3*k+2];q[at+3]=a[start+9+k]
 }
}
const scan=!args.includes('--motion-only')
const step=args.includes('--240')?.25:args.includes('--120')?.5:args.includes('--60')?1:args.includes('--short')?20:2
const child=scan?spawn(path.join(qa,'tmp/player-check.exe'),[],{stdio:['pipe','pipe','pipe'],windowsHide:true}):null
const exit=scan?once(child,'exit'):null,log=[]
const notes=[]
if(scan)child.stderr.on('data',s=>notes.push(s))
if(scan)child.stdout.on('data',s=>log.push(s))
const write=async x=>{
 if(!scan)return
 const b=Buffer.from(x.buffer,x.byteOffset,x.byteLength)
 if(!child.stdin.write(b))await once(child.stdin,'drain')
}
await write(Int32Array.of(12))
const report={ok:false,total:0,markerError:0,bodyError:0,rooms:[],step60:step}
const stableTag=x=>Array.from(x).reduce((a,b)=>a+b*b,0)
function group(obj){
 const name=obj.name.split('_').slice(1).join('_')
 if(name==='Train_Silk'||name==='Train_Satin')return 0
 if(name==='LeftSleeve_Silk')return 1
 if(name==='RightSleeve_Silk'||name==='RightSleeve_Alloy')return 2
 if(name.startsWith('LeftLeg'))return 6
 if(name.startsWith('RightLeg'))return 7
 if(name.startsWith('LeftShoe'))return 8
 if(name.startsWith('RightShoe'))return 9
 if(name.startsWith('LeftHand'))return 10
 if(name.startsWith('RightHand'))return 11
 if(name.startsWith('Brush'))return 20
 if(name.startsWith('Palette'))return 21
 return undefined
}
function points(plate,desc,accept,regions){
 let i=0,j=0
 for(const part of desc.meshes){
   const start=i,first=j
   i+=part.v;j+=part.t*3
   if(!accept.includes(part.group))continue
   const region=group(part)
   if(region===undefined)continue
   const item=regions.get(region)||{id:region,v:[],index:[]}
   regions.set(region,item)
   const count=region===0&&part.name.endsWith('_Satin')?Math.min(part.t,552):part.t
   const code=new Uint16Array(plate.v.buffer)
   const mask=plate.idx.subarray(first,first+count*3)
   const width=1+mask.reduce((a,b)=>Math.max(a,b),0)-start
   for(const k of mask)item.index.push(k-start+item.v.length/40)
   for(let k=0;k<width;k++){
     const off=start+k
     item.v.push(...plate.v.subarray(off*40,off*40+40))
   }
 }
}
function recover(p,q,t){
 const at=8*q,[x,y,z,w,X,Y,Z,W]=t.subarray(at,at+8)
 const px=p.x,py=p.y,pz=p.z
 const a=y*pz-z*py+w*px+X,b=z*px-x*pz+w*py+Y,c=x*py-y*px+w*pz+Z
 return [px+2*(y*c-z*b+w*X-W*x),py+2*(z*a-x*c+w*Y-W*y),pz+2*(x*b-y*a+w*Z-W*z)]
}
for(const scene of meta.scenes){
 const room=scene.room,id=dyeIndex[room]
 const clip=take(await packet('act'+String(room+1).padStart(2,'0')+'.bin'))
 const motion=performer(clip,actor.meta.rig)
 const dancer=new Dancer(room)
 const hands=[brushes[room]?'brush':'left',room===0?'palette':room===10?'machine':'right']
 const n=scene.count
 const summary={room,samples:0,triangleCount:dressMeta[id].triangles+['head','hair',...hands].reduce((s,k)=>s+actor.meta.ranges[k].size/3,0),
                  bytes:(JSON.parse(readFileSync(process.env.MOTION?path.join(qa,'tmp',process.env.MOTION,'motion.json'):path.join(qa,'motion.json'),'utf8')).rooms[room].bytes),bodyError:0,markerError:0,radiusError:0}
 assert(summary.triangleCount<40000)
 const regions=new Map()
 points(dresses[id],dressMeta[id],['dress'],regions)
 points(actor,actorMeta,hands,regions)
 await write(Int32Array.of(room,Math.ceil(n*2/step),regions.size))
 for(const rec of regions.values()){
    const raw=Uint8Array.from(rec.v)
    const c=new Uint16Array(raw.buffer),s=new Int16Array(raw.buffer)
    const count=rec.v.length/40
    const xyz=new Float32Array(3*count),uv=new Uint16Array(count)
    for(let i=0;i<count;i++){
       xyz[3*i]=s[20*i]/30000;xyz[3*i+1]=1.+s[20*i+1]/30000;xyz[3*i+2]=s[20*i+2]/30000
       uv[i]=c[20*i+14]
    }
    rec.evaluate=cpuDrape(raw,count)
    await write(Int32Array.of(rec.id,count,rec.index.length/3))
    await write(xyz);await write(uv);await write(Int32Array.from(rec.index))
 }
 for(let j=0;j<n*2;j+=step){
    const sec=j/60-timeOffset(scene),ref=dancer.sample(j/60)
    motion.update(sec)
    const before=stableTag(motion.skin)+stableTag(motion.face)+stableTag(motion.locks)
    const marker=motion.marker(sec)
    motion.marker(sec+.24);motion.marker(sec-1.72)
    const after=stableTag(motion.skin)+stableTag(motion.face)+stableTag(motion.locks)
    assert.equal(before,after)
    const expected=brushes[room]?NIB.clone().applyMatrix4(ref.skin[8]):ref.p.leftHand.clone().lerp(ref.p.rightHand,.5)
    if(room===8){
       const a=Math.floor(j/2),b=(a+1)%n,f=(j%2)*.5
       expected.x+=solar[a][0]*(1-f)+solar[b][0]*f
       expected.z+=solar[a][1]*(1-f)+solar[b][1]*f
       summary.radiusError=Math.max(summary.radiusError,Math.abs(motion.radius(sec)-solar[a][2]*(1-f)-solar[b][2]*f))
    }
    const e=expected.toArray()
    summary.markerError=Math.max(summary.markerError,Math.hypot(...marker.map((x,k)=>x-e[k])))
    for(const joint of [0,1,2,3,5,6,7,8,9,10,11,12,13,14,15,16,17,18]){
       const p=NIB.clone().applyMatrix4(ref.skin[joint]).toArray()
       summary.bodyError=Math.max(summary.bodyError,Math.hypot(...recover(NIB,joint,motion.skin).map((x,k)=>x-p[k])))
    }
    assert(motion.field.every(Number.isFinite)&&motion.locks.every(Number.isFinite))
    if(exact){sampleWeave5(room,j/(2*n),reference);feed(reference,motion.field)}
    if(scan){
       await write(Int32Array.of(step<1?Math.round(j/step):j))
       if(room===8)await write(Float32Array.of(...marker,motion.radius(sec)))
       for(const item of regions.values()){
          const all=item.evaluate(motion.skin,motion.field)
          const q=new Float32Array(all.length/2)
          for(let i=0,k=0;i<all.length;i+=6){q[k++]=all[i];q[k++]=all[i+1];q[k++]=all[i+2]}
          await write(q)
       }
    }
    summary.samples++
 }
 report.total+=summary.samples
 report.markerError=Math.max(report.markerError,summary.markerError)
 report.bodyError=Math.max(report.bodyError,summary.bodyError)
 report.rooms.push(summary)
 console.log('Room',room,summary.samples,'triangles',summary.triangleCount,'body um',summary.bodyError*1e6,'marker mm',summary.markerError*1000)
}
function timeOffset(r){return r.start*r.count/30}
if(scan){
 child.stdin.end()
 const [code]=await exit
 const diagnostic=Buffer.concat(notes).toString().trim()
 console.log(diagnostic)
 assert.equal(code,0)
 const sun=/Solar gap ([-.0-9e+]+) mm at ([0-9]+) hand ([0-9]+)/.exec(diagnostic)
 assert(sun)
 report.solar={minMM:+sun[1],sample:+sun[2],part:+sun[3]}
 const hits=Buffer.concat(log).toString().trim().split(/\r?\n/)
 const counts={},peak={},stamps=new Set()
 for(const line of hits.slice(1)){
   const [r,f,a,b,n]=line.split(',').map(Number)
   const key=a+'-'+b
   counts[key]=(counts[key]||0)+1
   if(!peak[key]||peak[key].n<n)peak[key]={r,f,n}
   stamps.add(r+'@'+f)
 }
 Object.assign(report,{intersections:{byRegion:counts,peak,affected:stamps.size}})
 writeFileSync(path.join(qa,name+'.csv'),hits.join('\n')+'\n')
 console.log('Strict intersections',stamps.size,counts,peak)
}
report.ok=report.bodyError<.00002&&report.markerError<.00002&&(!scan||(report.solar.minMM>0&&report.intersections.affected===0))
writeFileSync(path.join(qa,name+'.json'),JSON.stringify(report,null,2))
assert(report.ok)
