// Bake the static room lighting of the source gallery into six calibrated
// perspectives. Dynamic doors, figures and near-field effects get rendered live.
import {chromium} from 'playwright-core'
import {writeFile,mkdir,readFile} from 'node:fs/promises'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const url=process.env.STUDIO||'http://127.0.0.1:5218/?qa'
const size=+(process.env.SIZE||1536)
const dir='screenshots/bake-'+size
const ids=(process.argv[2]||'0,1,2,3,4,5,6,7,8,9,10,11').split(',').map(Number)
const positions=[
 [0,1.61,2.63,7.32],[0,1.62,1.1,7.91],[0,1.62,1.4,8.08],[0,1.62,1.93,5.81],
 [.24,1.62,1.57,7.6],[0,1.62,2.15,6.35],[0,1.62,1.71,7.1],[0,1.62,1.63,7.12],
 [0,1.62,1.68,7.96],[0,1.62,1.61,7.24],[0,1.62,1.64,6.01],[0,1.62,2.65,7.36]
]
const axes=[[0,0],[-Math.PI/2,0],[Math.PI,0],[Math.PI/2,0],[0,Math.PI/2],[0,-Math.PI/2]]
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu','--use-angle=d3d11','--mute-audio']})
const tab=await browser.newPage({viewport:{width:size,height:size}})
const errors=[]
tab.on('pageerror',e=>errors.push(e.message))
tab.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,190))})
const summaries=[]
try{
 await tab.goto(url,{waitUntil:'domcontentloaded',timeout:130000})
 await tab.waitForFunction(()=>window.portalQA?.ready,null,{timeout:160000})
 await tab.evaluate(size=>{
   const a=portalQA,rr=a.renderer,b=a.portals
   a.freeze(true);b.temporal=false;a.quality(3)
   rr.setDrawingBufferSize(size,size,1)
   b.clear()
   b.grade.fragmentShader=b.grade.fragmentShader.replace(/x\*=1\.-\(\.82\+\.34\*lens\.x\).*?;/,'')
   b.grade.needsUpdate=true;b.cinema=false;b.key.enabled=false
   const render=rr.render
   a.controls.flat().forEach(d=>d.bounds.makeEmpty())
   rr.render=function(s,c){
     const w=a.worlds.findIndex(q=>q.scene===s)
     if(w>=0){
       for(const d of a.controls[w])d.group.visible=false
       a.worlds[w].portrait.visible=false
       if(s.userData.butterfly)s.userData.butterfly.visible=false
       for(const o of s.children)if(o.children.length===3&&o.children[0]?.children.length===2&&o.children[1]?.children.length===2&&o.children[2]?.material?.uniforms?.signZ)o.visible=false
     }
     return render.apply(this,arguments)
   }
   window.shoot5=(i,pose,axis)=>{
    const [x,y,z,t]=pose,[yaw,pitch]=axis,c=a.c
    c.position.set(x,y,z);c.rotation.set(pitch,yaw,0,'YXZ')
    c.fov=2*Math.atan(1.026)*180/Math.PI;c.aspect=1;c.updateProjectionMatrix();c.updateMatrixWorld()
    b.draw(i,c,t)
    return {url:rr.domElement.toDataURL('image/png'),count:b.status().triangles,draws:b.status().draws}
   }
 },size)
 for(const room of ids){
   const pose=process.env.POSES?JSON.parse(process.env.POSES)[room]||positions[room]:positions[room]
   const tiles=[]
   for(const [face,axis] of axes.entries()){
      const x=await tab.evaluate(args=>window.shoot5(...args),[room,pose,axis])
      const data=Buffer.from(x.url.split(',')[1],'base64')
      await writeFile(dir+'/'+room+'-'+face+'.png',data)
      if(face===0)summaries.push({room,pose,counts:x.count,draws:x.draws})
      tiles.push({input:await sharp(data).resize(340).png().toBuffer(),left:340*(face%3),top:340*Math.floor(face/3)})
   }
   await sharp({create:{width:1020,height:680,channels:3,background:'black'}}).composite(tiles).jpeg({quality:95}).toFile(dir+'/room-'+room+'.jpg')
   console.log('Baked',room,pose)
 }
 const covers=await Promise.all(ids.map(async (i,j)=>({input:await sharp(dir+'/'+i+'-0.png').resize(368).png().toBuffer(),left:j%4*368,top:Math.floor(j/4)*368})))
 await sharp({create:{width:1472,height:368*Math.ceil(ids.length/4),channels:3,background:'black'}}).composite(covers).jpeg({quality:95}).toFile(dir+'/overview.jpg')
 await writeFile(dir+'/report.json',JSON.stringify({poses:positions,axes,summaries,errors},null,2))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
