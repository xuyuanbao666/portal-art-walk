// Fresh profiles. The browser has no saved cookies, HTTP cache or account.
// The first tap and transfer use the public UI; no game state is injected.
import {chromium,devices,webkit} from 'playwright-core'
import {writeFile,mkdir} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
const env=process.env,mode=env.MODE||'android',mobile=mode!=='desktop',ios=mode==='ios'
const url=env.APP||'http://127.0.0.1:5268/portal-art-walk/'
const dir='screenshots/'+(process.argv[2]||'performance')
await mkdir(dir,{recursive:true})
const args=['--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu','--use-angle=d3d11','--mute-audio']
if(env.NOGL)args.push('--disable-webgl')
if(env.FIRST)args.push('--disable-webgl2')
const browser=ios?await webkit.launch({headless:true,...(env.WK?{executablePath:env.WK}:{})}):await chromium.launch({channel:env.EDGE?'msedge':'chrome',headless:true,args})
const device=ios?devices['iPhone 13']:devices['Pixel 7']
const opts=mobile?{...device,userAgent:device.userAgent+(ios?' MicroMessenger/8.0.57 Mobile':' MicroMessenger/8.0.57.2841 XWEB/1190061 NetType/WIFI Language/zh_CN')}:{
 viewport:{width:1440,height:900}
}
const p=await browser.newPage(opts)
const files=[],errors=[],bad=[],transfers=[],consoleMessages=[]
let first=0
const info={url,mode,version:browser.version(),measuredUTC:new Date().toISOString(),drop:!!env.DROP,networkMbps:env.MBPS||null,latency:env.RTT||0,throttle:env.CPU||1,files,errors,bad,consoleMessages}
p.on('pageerror',e=>errors.push(e.message.slice(0,290)))
p.on('console',m=>{if(['error','warning'].includes(m.type())){if(consoleMessages.length<9)consoleMessages.push(m.text().slice(0,175))}})
p.on('request',r=>{if(/^http/.test(r.url()))files.push({name:r.url().replace(url,''),t:Date.now()-first})})
p.on('response',r=>{if(!r.ok()&&/^http/.test(r.url()))bad.push([r.url(),r.status()])})
p.on('requestfailed',r=>{if(!env.DROP&&/^http/.test(r.url()))bad.push([r.url(),r.failure()?.errorText])})
const sleep=n=>p.waitForTimeout(n)
const shot=n=>p.screenshot({path:dir+'/'+n+'.jpg',quality:93,timeout:22000})
const click=async id=>mobile?p.locator('#'+id).tap():p.locator('#'+id).click()
async function ready(){
  return p.evaluate(()=>{
    const a=performance.getEntriesByType('navigation')[0],q=x=>Math.round(x*10)/10
    return {entry:document.body.dataset.render,ready:document.body.dataset.ready,time:q(performance.now()),
     dns:q(a.domainLookupEnd-a.domainLookupStart),firstByte:q(a.responseStart),download:q(a.responseEnd-a.responseStart),network:q(a.responseEnd),bytes:a.transferSize,raw:a.decodedBodySize,
     fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
     drawn:performance.getEntriesByName('walk-ready')[0]?.startTime,
     presented:performance.getEntriesByName('walk-present')[0]?.startTime,
     tap:performance.getEntriesByName('first-tap')[0]?.startTime,
     resolution:[view.width,view.height],viewport:[innerWidth,innerHeight],hidden:document.hidden,
     model:performance.getEntriesByName('artist-visible')[0]?.startTime,hd:performance.getEntriesByName('first-hd')[0]?.startTime}
  })
}
try{
 if(!ios){
   const d=await p.context().newCDPSession(p)
   await d.send('Network.enable');await d.send('Network.setCacheDisabled',{cacheDisabled:true})
   if(env.MBPS)await d.send('Network.emulateNetworkConditions',{offline:false,latency:+(env.RTT||80),downloadThroughput:+env.MBPS*125000,uploadThroughput:250000})
   if(env.CPU)await d.send('Emulation.setCPUThrottlingRate',{rate:+env.CPU})
 }
 if(env.DROP)await p.route('**/*',r=>r.request().isNavigationRequest()||!r.request().url().startsWith('http')?r.continue():r.abort())
 await p.addInitScript(()=>{
    window.framesSeen=[];window.cues=[]
    window.slowJobs=[]
    if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(list=>{
       for(const x of list.getEntries())window.slowJobs.push([+x.startTime.toFixed(1),+x.duration.toFixed(1)])
    }).observe({entryTypes:['longtask']})
    let last=0,room=-1
    const read=t=>{
      if(last>0)window.framesSeen.push([t,t-last])
      const n=Number(document.body?.dataset.scene)
      if(n!==room&&Number.isFinite(n)){window.cues.push([n,t]);room=n}
      last=t;requestAnimationFrame(read)
    }
    requestAnimationFrame(read)
    document.addEventListener('pointerdown',()=>performance.mark('first-tap'),{once:true})
 })
 first=Date.now()
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:105000})
 await p.waitForFunction(()=>document.body.dataset.ready==='1'||!document.getElementById('failure').hidden,null,{timeout:15000})
 info.navigation=await ready();assert.equal(info.navigation.ready,'1')
 if(env.SHOTS)await shot('initial')
 if(env.HOLD)await sleep(+env.HOLD)
 await click('enter')
 info.interactive=await ready()
 await p.waitForFunction(()=>document.body.dataset.scene==='1',null,{timeout:8200})
 await sleep(520)
 info.landing=await ready()
 if(env.SHOTS)await shot('first-door')
 console.log('Start',info.interactive,'first room',info.landing.time)
 if(env.AUTO){
   await click('tour')
   await p.waitForFunction(()=>!document.getElementById('bloom').hidden,null,{timeout:155000})
   await sleep(2040)
   if(env.SHOTS)await shot('final')
   info.ending=await p.locator('#count').innerText()
   assert.ok(info.ending.includes('12 / 12'))
 }else{
   await click('back')
   await p.waitForFunction(()=>document.body.dataset.scene==='0',null,{timeout:9000})
   await sleep(500)
 }
 info.timing=await p.evaluate(()=>{
    const cuts=window.cues,frames=window.framesSeen.filter(([ts])=>ts>(performance.getEntriesByName('first-tap')[0]?.startTime||0))
    function summary(a){
      const v=a.map(t=>t[1]).sort((a,b)=>a-b)
      const p=n=>Math.round(v[Math.max(0,Math.ceil(v.length*n)-1)]*10)/10
      return {n:v.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1),over33:v.filter(t=>t>33.43).length,over50:v.filter(t=>t>50).length}
    }
    const gates=cuts.slice(1)
    const closest=frames.filter(([ms])=>gates.some(([,t])=>Math.abs(t-ms)<250))
    return {events:cuts,all:summary(frames),gates:summary(closest),peaks:frames.slice().sort((a,b)=>b[1]-a[1]).slice(0,8),marks:performance.getEntriesByType('mark').map(x=>[x.name,+x.startTime.toFixed(2)]),bytes:performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0)}
 })
 info.profile=await p.evaluate(()=>({jobs:window.slowJobs,large:window.walkQA?.stats.slow,chip:window.walkQA?.stats.chip,render:document.body.dataset.render,
  gl:window.walkQA?.stats.glFrames,worker:window.walkQA?.stats.worker,notes:window.walkQA?.stats.notes,assets:window.walkQA?.stats.assets,
  gpuPeaks:window.walkQA?.stats.gaps.slice(2).sort((a,b)=>b[1]-a[1]).slice(0,6),scale:window.walkQA?.renderer.scale}))
 console.log('Timing',info.timing.gates,info.timing.all,info.timing.events.map(x=>x[0]))
 assert.equal(info.timing.events[1][0],1)
 assert.equal(info.timing.events.at(-1)[0],0)
 assert.deepEqual(errors,[])
 if(!env.DROP)assert.deepEqual(bad,[])
 info.success=true
}catch(e){
  console.log('Failure',String(e).slice(0,260),errors,consoleMessages,bad.slice(0,5))
  await shot('failure').catch(()=>{})
  throw e
}finally{
 await writeFile(dir+'/result.json',JSON.stringify(info,null,2))
 await browser.close()
}
