import {webkit,chromium} from 'playwright-core'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
const home=fileURLToPath(new URL('../..',import.meta.url))
const screen=path.join(home,'screenshots/players'),scratch=path.join(screen,'tmp')
process.env.TEMP=process.env.TMP=scratch
const mode=process.argv[2]||'baseline',wk=!process.argv.includes('--chrome')
const root=process.env.PACK?path.join(scratch,process.env.PACK):path.join(home,'public/walk/players')
const browser=wk?await webkit.launch({headless:true,executablePath:process.env.WK||undefined}):
  await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking','--num-raster-threads=1','--renderer-process-limit=1','--disk-cache-dir='+scratch+'\\bench']})
import {scenes} from './sources.mjs'
const meta=await scenes()
const report={mode,browser:browser.version(),wk,results:[],errors:[]}
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1})
 page.on('pageerror',e=>{report.errors.push(e.message);console.log('Error',e.message.slice(0,250))})
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,450))})
 await page.route('**/*',r=>{
    const u=new URL(r.request().url())
    if(u.hostname!=='probe.invalid')return r.abort()
    if(u.pathname==='/')return r.fulfill({path:path.join(home,'tools/players/view.html'),contentType:'text/html'})
    if(u.pathname==='/meta')return r.fulfill({json:meta})
    const file=path.basename(u.pathname)
    let src=path.join(root,file)
    if(!fs.existsSync(src))src=path.join(home,'public/walk/players',file)
    return r.fulfill({path:src,contentType:file.endsWith('.js')?'text/javascript':'application/octet-stream'})
 })
 await page.goto('http://probe.invalid/?gl=2'+(process.argv.includes('--real')?'&real=1':''),{waitUntil:'load'})
 await page.waitForFunction(()=>window.proof,null,{timeout:15000})
 const data=await page.evaluate(async flags=>{
    const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2')
    const q=window.proof
    // Diagnostic controls isolate the driver's deferred vertex and fragment
    // translation costs. They intentionally disable the corresponding image.
    if(flags.includes('--plain-vs')||flags.includes('--plain-fs')){
       const source=gl.shaderSource.bind(gl)
       gl.shaderSource=(s,code)=>{
         if(flags.includes('--plain-fs')&&code.includes('imageOut'))
            code=code.slice(0,code.indexOf('uniform mediump sampler2D fabric'))+'void main(){FRAG=vec4(vTone.rgb+.05*vN+.0001*vec3(vUV,detail.z)+.001*vP,1.);}'
         if(flags.includes('--plain-vs')&&code.includes('ATTR vec3 P;'))
            code=code.slice(0,code.indexOf('void skin('))+'void main(){vP=P/30000.+vec3(0.,1.,0.);vTone=tone/255.;vUV=UV/2048.;detail=vec4(chart,0.,0.);vN=N;gl_Position=clip*vec4(vP,1.);}'
         return source(s,code)
       }
    }
    q.draw(0)
    const events=[],ext=gl.getExtension('KHR_parallel_shader_compile')
    const stamp=performance.now()
    for(const f of ['compileShader','linkProgram','createProgram','getProgramParameter','bufferData','texImage2D','texSubImage2D','generateMipmap','drawElements']){
       const orig=gl[f].bind(gl)
       gl[f]=(...args)=>{
          const t=performance.now()
          const result=orig(...args)
          if(events.length<45)events.push({f,t:t-stamp,ms:performance.now()-t})
          return result
       }
    }
    const wait=()=>new Promise(ok=>requestAnimationFrame(ok))
    const stats={config:q.config,extension:!!ext,rows:[],events}
    await wait()
    let gaps=[],running=true,prev=0
    function watch(t){
       if(prev)gaps.push(t-prev)
       prev=t
       if(running)requestAnimationFrame(watch)
    }
    requestAnimationFrame(watch)
    await wait();await wait()
    const a=performance.now()
    await q.load(0)
    stats.load0=performance.now()-a
    const start=performance.now()
    stats.first=q.draw(0,26,0,3.6)
    await wait();await wait()
    stats.firstTwo=performance.now()-start
    await q.load(1);await wait();await wait()
    running=false;stats.startup=gaps
    for(const [mode,range]of [['blank',0],['full',3.3],['full',10.],['balanced',10.],['economy',3.3],['economy',10.],['economy',18.]]){
       if(!q.tier&&['balanced','economy'].includes(mode))continue
       q.tier?.(mode)
       const samples=[],cpu=[]
       let state
       for(let n=0;n<(flags.includes('--startup')?5:15);n++){
          const start=performance.now()
          const now=range?q.draw(0,26+n,.1,range):q.draw(0,4,.1,3.6,1.3,.9,35,0,0)
          state=now
          const time=performance.now()-start
          await wait()
          if(n>2){samples.push(performance.now()-start);cpu.push(time)}
       }
       const quant=(a,k)=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length*k)]
       stats.rows.push({mode,range,ms:quant(samples,.5),p90:quant(samples,.9),cpu:quant(cpu,.5),triangles:state.triangles})
    }
    q.finish()
    return stats
 },process.argv.slice(3))
 report.results.push(data);console.log('Renderer',data.config,'async',data.extension)
 console.log('Startup',data.load0,data.first.elapsed,data.firstTwo,Math.max(...data.startup),'costly calls',data.events.filter(x=>x.ms>=3))
 console.table(data.rows);assert.equal(report.errors.length,0)
}finally{
 fs.writeFileSync(path.join(screen,'measure-'+mode+'.json'),JSON.stringify(report,null,2))
 await browser.close()
}
