import {chromium,devices} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const url=process.argv[2]||'http://127.0.0.1:5227/portal-art-walk/'
const dir='screenshots/'+(process.argv[3]||'screen-test')
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--force_high_performance_gpu','--mute-audio']})
const t=await browser.newPage({...devices['Pixel 7']})
const start=Date.now(),errors=[],results={}
const snap=id=>t.screenshot({path:dir+'/'+id+'.jpg',quality:92})
try{
 t.on('pageerror',e=>errors.push(e.message))
 await t.goto(url,{waitUntil:'domcontentloaded',timeout:130000})
 await t.waitForFunction(()=>document.getElementById('percent').textContent!=='0%')
 await t.locator('#watchPreview').tap()
 await t.waitForFunction(()=>document.querySelector('#filmPlayer').currentTime>.1,null,{timeout:150000})
 results.previewAfter=(Date.now()-start)/1000
 console.log('Preview plays after',results.previewAfter)
 await snap('phone')
 await t.locator('#filmClose').tap()
 await t.waitForFunction(()=>document.querySelector('#filmPlayer').paused)
 const button=await t.evaluate(()=>document.body.dataset.state==='intro'?'#watchIntro':'#watchPreview')
 await t.locator(button).tap()
 await t.waitForFunction(()=>document.querySelector('#shortFilm').open&&!document.querySelector('#filmEnter').hidden,null,{timeout:370000})
 results.readyAfter=(Date.now()-start)/1000
 await snap('ready')
 await t.locator('#filmEnter').tap()
 await t.waitForFunction(()=>document.body.dataset.state==='walk'&&document.querySelector('#filmPlayer').paused)
 await t.locator('#tour').tap()
 await t.waitForFunction(()=>document.getElementById('name').textContent==='星夜',null,{timeout:45000})
 await t.waitForTimeout(850)
 results.scene=await t.locator('#name').innerText()
 await snap('walk')
 assert.deepEqual(errors,[])
 results.ok=true
 console.log(results)
}catch(e){
 await snap('failure')
 throw e
}finally{
 await writeFile(dir+'/result.json',JSON.stringify({url,results,errors},null,2))
 await browser.close()
}
