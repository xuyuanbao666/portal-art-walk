// Smoke test against Vite or a live subdirectory. New profile and no sign-in.
import {chromium,devices} from 'playwright-core'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const base=new URL('full.html',process.argv[2]||'http://127.0.0.1:5227/').href
const tag=process.argv[3]||'check'
const dest='screenshots/'+tag
await mkdir(dest,{recursive:true})
const mobile=process.env.MOBILE==='1'
const clip=process.env.CLIP
const manifest=JSON.parse(await readFile('src/catalog.json','utf8'))
const list=(camera)=>Object.entries(manifest).filter(([name])=>name.startsWith('capture/')===camera).flatMap(([,s])=>s.parts.map(p=>p.key))
const defaultParts=list(false),tracking=list(true)
const app=await chromium.launch({channel:process.env.EDGE?'msedge':'chrome',headless:true,args:[
 '--ignore-gpu-blocklist','--enable-gpu','--force_high_performance_gpu','--autoplay-policy=no-user-gesture-required','--mute-audio',
 ...(process.platform==='win32'?['--use-angle=d3d11']:[])
]})
const tab=await app.newPage(mobile?devices['Pixel 7']:{viewport:{width:1440,height:900}})
const urls=[],requests=[],faults=[],errors=[],records={base,mobile,version:app.version(),faults,errors}
const shot=type=>tab.screenshot({path:dest+'/'+type+'.jpg',quality:94})
const click=async sel=>mobile?tab.locator(sel).tap():tab.locator(sel).click()
const has=key=>urls.some(u=>u.endsWith('/'+key))
const stamp=Date.now()
try{
 tab.on('pageerror',e=>errors.push(e.message.slice(0,195)))
 tab.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
 tab.on('requestfailed',r=>{if(r.url().startsWith('http'))faults.push([r.url(),r.failure()?.errorText])})
 tab.on('response',r=>{if(r.url().startsWith('http')){
   if(!r.ok())faults.push([r.url(),r.status()])
   else urls.push(r.url())
 }})
 await tab.addInitScript(()=>{
   window.cameraRequests=0
   if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:()=>{
      window.cameraRequests++;return Promise.reject(Error('No hardware allowed in this test'))
   }})
 })
 await tab.goto(base,{waitUntil:'domcontentloaded',timeout:120000})
 await tab.waitForTimeout(680)
 await shot('intro')
 await tab.waitForFunction(()=>document.body.dataset.state==='intro'||!document.getElementById('retryBoot').hidden,null,{timeout:270000})
 records.firstReadyMs=Date.now()-stamp
 assert.equal(await tab.locator('body').getAttribute('data-state'),'intro',await tab.locator('#loading').innerText())
 await tab.waitForTimeout(890)
 await shot('cover')
 const site=new URL('./',base)
 records.gateParts=defaultParts.filter(has).length
 records.earlyTracking=tracking.filter(has).length
 records.secure=await tab.evaluate(()=>isSecureContext)
 assert.equal(records.gateParts,defaultParts.length);assert.equal(records.earlyTracking,0)
 assert.equal(await tab.evaluate(()=>typeof portalQA),'undefined')
 console.log('Ready',records.firstReadyMs,records.gateParts,records.secure)
 const prior=requests.length
 await click('#play')
 await tab.waitForFunction(()=>document.getElementById('name').textContent==='星夜',null,{timeout:40000})
 await tab.waitForTimeout(1100)
 await shot('pass')
 records.world=await tab.locator('#name').textContent()
 records.newRequests=requests.slice(prior)
 assert.equal(records.newRequests.length,0)
 if(!mobile){
   await tab.keyboard.press('p')
   await tab.keyboard.press('t')
   await tab.keyboard.press('b')
   await tab.waitForTimeout(620)
   await shot('eyes')
   await tab.keyboard.press('k')
   await tab.waitForSelector('#studio5',{state:'visible'})
   assert.equal(await tab.evaluate(()=>window.cameraRequests),0)
   if(clip){
     await tab.locator('#mediaFile').setInputFiles(resolve(clip))
     await tab.waitForFunction(()=>/面部|左手|右手/.test(document.getElementById('labChannels').innerText),null,{timeout:160000})
     records.tracking=await tab.locator('#labChannels').innerText()
     await tab.locator('#labStop').click()
   }
   await tab.keyboard.press('Escape')
 }
 records.cameraRequests=await tab.evaluate(()=>window.cameraRequests)
 assert.equal(records.cameraRequests,0)
 assert.ok(requests.every(url=>url.startsWith(site.href)))
 assert.deepEqual(errors,[])
 const video=await app.newPage(mobile?devices['Pixel 7']:{viewport:{width:1360,height:820}})
 await video.goto(new URL('watch/',base).href,{waitUntil:'domcontentloaded',timeout:90000})
 await video.locator('video').evaluate(v=>{v.muted=true;void v.play()})
 await video.waitForFunction(()=>document.querySelector('video').currentTime>.22,null,{timeout:90000})
 records.film=await video.locator('video').evaluate(v=>{v.pause();return [v.videoWidth,v.videoHeight,v.duration]})
 assert.equal(records.film[0],1280);assert.equal(records.film[1],720);assert.ok(Math.abs(records.film[2]-60)<.1)
 assert.equal(await video.locator('.enter').evaluate(a=>a.href),site.href)
 await video.screenshot({path:dest+'/preview.jpg',quality:92})
 records.ok=true
 console.log('Passed',records)
}catch(error){
 console.log('Page',tab.url(),(await tab.locator('body').innerText({timeout:1000}).catch(()=>'-')).slice(0,300),faults.slice(0,6),errors)
 await shot('failure').catch(()=>{})
 throw error
}finally{
 await writeFile(dest+'/result.json',JSON.stringify({...records,requests,urls},null,2))
 await app.close()
}
