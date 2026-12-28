import {chromium,devices} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
const file='screenshots/'+(process.argv[2]||'look')
const loc=process.env.APP||'http://127.0.0.1:5268/portal-art-walk/'
await mkdir(file,{recursive:true})
const args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--force_high_performance_gpu','--mute-audio']
const b=await chromium.launch({channel:'chrome',headless:true,args})
const mobile=devices['Pixel 7']
const visit=async(label,opt)=>{
  const t=await b.newPage(opt)
  const save=async n=>t.screenshot({path:file+'/'+label+'-'+n+'.jpg',quality:94})
  t.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,325))})
  t.on('pageerror',e=>console.error(e.message))
  if(process.env.PAUSE)await t.route('**/walk/**',r=>r.abort())
  if(process.env.NOGL)await t.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return k==='2d'?orig.call(this,k,...a):null}})
  await t.goto(loc+'?qa',{waitUntil:'domcontentloaded'})
  await t.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:5600})
  await save('first');await t.waitForTimeout(Number(process.env.STAY||1700));await save('home')
  console.log(label,await t.evaluate(()=>({mode:document.body.dataset.render,ready:walkQA.stats.ready,present:walkQA.stats.present,scene:walkQA.s.room,angles:[walkQA.s.yaw,walkQA.s.tilt],frame:walkQA.stats.frames,pixels:[view.width,view.height],actors:!!walkQA.actor})))
  if(!process.env.HOME){
    await t.locator('#enter').click();await t.waitForTimeout(1060);await save('move')
    await t.waitForTimeout(1390);await save('next')
    await t.waitForTimeout(1750);await save('land')
    await t.locator('#map').click({timeout:4000});await save('map')
    await t.locator('#places button').nth(10).click()
    await t.waitForTimeout(1450);await save('neon')
  }
  await t.close()
}
try{
 if(!process.env.DESKTOP)await visit('phone',{...mobile})
 if(!process.env.PHONE)await visit('desk',{viewport:{width:1460,height:883}})
}finally{await b.close()}
