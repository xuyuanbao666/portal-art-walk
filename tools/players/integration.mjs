/** One browser at a time. Exercise the host entry point and the optional worker. */
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {player} from '../../walk/space.js'
const root=fileURLToPath(new URL('../..',import.meta.url)),qa=path.join(root,'screenshots/players')
const temp=path.join(qa,'tmp')
process.env.TEMP=process.env.TMP=temp
const defaultURL='http://127.0.0.1:5268/portal-art-walk/'
const url=process.env.APP||defaultURL
const out=path.join(qa,process.env.LABEL||'integration')
fs.mkdirSync(out,{recursive:true})
const args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--disable-background-networking','--mute-audio','--disk-cache-dir='+temp+'\\host-cache']
const browser=await chromium.launch({channel:'chrome',headless:true,args})
const checked=[]
try{
 for(const mode of ['main','worker']){
  const page=await browser.newPage({viewport:{width:412,height:868},isMobile:true,hasTouch:true,deviceScaleFactor:1.5,locale:'zh-CN'})
  const log={mode,errors:[],files:[],warnings:[]}
  checked.push(log)
  page.on('pageerror',e=>{log.errors.push(e.message);console.log('err',e.message.slice(0,200))})
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')log.warnings.push(m.text().slice(0,300))})
  page.on('response',res=>{if(res.url().includes('walk/players/'))log.files.push({url:res.url(),status:res.status()})})
  const start=performance.now()
  await page.goto(url+'?qa'+(mode==='main'?'&main':''),{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.body.dataset.ready==='1'&&!!window.walkQA,null,{timeout:15000})
  log.initial=performance.now()-start
  if(mode==='main')await page.waitForFunction(()=>walkQA.actor?.has(0),null,{timeout:18000})
  else{
    await page.waitForFunction(()=>walkQA.stats.worker&&walkQA.stats.glFrames>=30,null,{timeout:14000})
    await page.waitForTimeout(1500)
    assert(log.files.some(r=>r.url.includes('/act01.bin')))
  }
  log.loaded=performance.now()-start
  await page.waitForTimeout(650)
  log.state=await page.evaluate(()=>({render:document.body.dataset.render,actors:!!walkQA.actor,
    dimensions:[innerWidth,innerHeight],present:walkQA.stats.present,worker:walkQA.stats.worker,assets:walkQA.stats.assets,frame:walkQA.stats.frames,t:walkQA.s.t}))
  await page.screenshot({path:path.join(out,mode+'-entry.jpg'),quality:95,type:'jpeg'})
  if(mode==='main'){
    const cases=[[0,3.1,1.54,1.24,53,0],[0,2.19,1.61,1.40,42,-.21],[0,1.51,1.64,1.54,36,.23],[1,3.3,1.58,1.26,52,-.11]]
    for(const [i,[room,d,y,aim,fov,shift]]of cases.entries()){
       const [x,,z,bias]=player(room),q=bias+shift
       const setup=[x+d*Math.sin(q),-z-d*Math.cos(q),-q,Math.atan2(aim-y,d),y,fov]
       const raw=await page.evaluate(async({room,setup})=>{
         await walkQA.actor.request(room)
         const t=walkQA.s.t+.7
         walkQA.still(...setup,t)
         const img=walkQA.still(...setup,t+.77)
         return img.toDataURL('image/png').split(',')[1]
       },{room,setup})
       fs.writeFileSync(path.join(out,'view0'+i+'.png'),Buffer.from(raw,'base64'))
    }
    log.gl=await page.evaluate(()=>{
      const gl=document.getElementById('surface').getContext('webgl2')
      return gl?{error:gl.getError(),renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}:null
    })
    if(log.gl)assert.equal(log.gl.error,0)
  }else{
    await page.locator('#enter').click({timeout:6000})
    await page.waitForTimeout(1040);await page.screenshot({path:path.join(out,'worker-walk.jpg'),quality:94,type:'jpeg'})
  }
  console.log(mode,JSON.stringify(log.state),log.gl,log.files.length,log.warnings.slice(-3))
  assert.equal(log.errors.length,0)
  await page.close()
 }
}finally{
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(checked,null,2))
 await browser.close()
}
