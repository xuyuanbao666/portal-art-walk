/** Offline renderer probe. Chrome is forced to SwiftShader. */
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../..',import.meta.url))
const out=path.resolve(root,'screenshots/players'),temp=path.join(out,'tmp')
process.env.TEMP=process.env.TMP=temp
fs.mkdirSync(temp,{recursive:true})
const args=['--disable-gpu','--use-angle=swiftshader','--enable-unsafe-swiftshader','--renderer-process-limit=1','--disable-background-networking','--num-raster-threads=1','--disable-breakpad','--disk-cache-dir='+temp+'\\chrome']
const browser=await chromium.launch({channel:'chrome',headless:true,args})
import {scenes} from './sources.mjs'
const cut=await scenes()
const shots={
 first:[[0],[0,26,.13,1.65,1.63,1.54,22],[0,226,.22],[4,1381,-.25],[8,2570,-.11],[11,3720,.23]],
 all:cut.map((s,i)=>[i,[26,470,755,1010,1381,1641,1885,2306,2570,2845,3264,3720][i]]),
 close:[[0,26,.14,1.08,1.59,1.56,23],[1,377,.07,1.18,1.58,1.55,24],[3,1010,.95,1.8,1.67,1.43,25],
        [9,2836,-.08,1.081,1.64,1.536,24],[10,3358,.21,2.26,1.32,1.20,24],[0,115,3.14,1.68,1.61,1.44,30]],
 contact:[[4,1273,1.943,1.36,1.16,1.05,26,.132],[5,1598,.88,1.85,1.50,1.36,23,-.28],
         [6,1915,2.66,1.32,.26,.212,24,.127],[11,3651,.98,1.49,.735,.674,24,.168]],
}
const mode=process.argv[2]||'first',gl=Number(process.argv[3])||2
const queue=process.env.SHOTS?JSON.parse(process.env.SHOTS):shots[mode]
const opts=process.argv.includes('--fallback')?'&fallback=1':''
const folder=path.join(out,process.env.LABEL||mode+'-'+gl+(opts?'-cpu':''))
fs.mkdirSync(folder,{recursive:true})
const width=+(process.env.WIDTH||512),height=+(process.env.HEIGHT||720)
const log={images:[],errors:[],network:[],ok:false}
try{
 const page=await browser.newPage({viewport:{width,height}})
 const errors=log.errors
 page.on('pageerror',e=>{errors.push(e.message);console.log('Error',e.message.slice(0,440))})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,600))}})
 await page.route('**/*',async r=>{
   const u=new URL(r.request().url())
   if(u.hostname!=='cast.invalid'){errors.push(u.href);return r.abort()}
   if(u.pathname==='/')return r.fulfill({path:path.join(root,'tools/players/view.html'),contentType:'text/html'})
   if(u.pathname==='/meta')return r.fulfill({json:cut})
   assert.match(u.pathname,/^\/players\/[A-Za-z0-9.-]+$/)
   let file=path.join(root,'public/walk',u.pathname)
   const candidate=process.env.PACK&&path.join(temp,process.env.PACK,path.basename(file))
   if(candidate&&fs.existsSync(candidate))file=candidate
   const size=fs.statSync(file).size
   assert.equal(u.searchParams.get('v'),'local-test')
   log.network.push({file:path.basename(file),size})
   return r.fulfill({path:file,contentType:file.endsWith('.js')?'text/javascript':'application/octet-stream'})
 })
 await page.goto('http://cast.invalid/?gl='+gl+opts,{waitUntil:'load'})
 await page.waitForFunction(()=>window.proof)
 log.config=await page.evaluate(()=>window.proof.config)
 console.log(log.config)
 log.tier=process.env.TIER||'balanced'
 await page.evaluate(tier=>window.proof.tier(tier),log.tier)
 assert.match(log.config.renderer,/SwiftShader/i)
 assert.equal(log.network.length,1)
 if(process.argv.includes('--idle')){
   log.idle=await page.evaluate(()=>window.proof.idleTest())
   console.log('Idle and relative path',log.idle)
 }
 const empty=await page.evaluate(()=>window.proof.draw(0))
 assert.equal(empty.calls,0)
 for(let j=0;j<queue.length;j++){
   const spec=queue[j]
   const load=await page.evaluate(room=>window.proof.load(room),spec[0])
   const state=await page.evaluate(data=>window.proof.draw(...data),spec)
   assert.equal(errors.length,0)
   const file='view'+String(j).padStart(2,'0')+'.png'
   await page.screenshot({path:path.join(folder,file),type:'png'})
   console.log(file,spec.join('/'),state.calls,state.triangles,'marker',state.marker.map(x=>x.toFixed(3)).join(','))
   log.images.push({spec,file,load,state})
 }
 await page.evaluate(()=>window.proof.finish())
 assert.equal(log.errors.length,0)
 log.ok=true
}finally{
 fs.writeFileSync(path.join(folder,'proof.json'),JSON.stringify(log,null,2))
 await browser.close()
}
