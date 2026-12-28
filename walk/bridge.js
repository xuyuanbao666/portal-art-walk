import {paper} from './flat.js'
import {streaming} from './stream.js'
import {L,mod} from './space.js'

// There is no WebGL initialization on the critical path. The first renderer
// can already cross the doors in either direction with only embedded data.
export function bridge(canvas,rooms,s,sources,stats,qa,save){
 const light=paper(canvas,rooms)
 let node,worker,backend,pipe,posted=0,shown=false,started=false,busy=false,present=0,closed=0,requested=false
 let readyAt=0,last=0,slow=0,scale=1,adjust=0,dead=false,preparing=0,lastPaper=-10,paperAspect=0
 const root=new URL('./',location.href).href
 const launchUrl=new URL('./walk/core.js'+WALK_VERSION,root).href
 const options=new URLSearchParams(location.search)
 const reduced=options.has('paper')
 const opts={first:options.has('first'),noAA:options.has('noaa')}
 const mark=id=>performance.mark(id)
 const demo=options.has('main')
 const near=()=>Math.abs(s.s-Math.round(s.s/L)*L)<.9&&Math.abs(s.speed)>.2
 function snapshot(){
   const {x,y,s:at,tilt,yaw,fov,t,room,hi,aspect,coarse,speed,active}=s
   return {x,y,s:at,tilt,yaw,fov,t,room,hi,aspect,coarse,speed,active}
 }
 function switchOn(){
   shown=true;readyAt=s.t
   node.classList.add('drawn')
   document.body.dataset.render=stats.api
   mark('gl-visible')
 }
 function next(data){
   if(dead||!node)return
   if(data.error||data.lost){fail(data.error||'Interrupted context');return}
   if(data.mark){mark(data.mark);return}
   if(data.blob){save(data.blob);return}
   if(data.booted){started=true;clearTimeout(preparing);return}
   if(!data.frame)return
   busy=false
   const ts=performance.now()
   if(data.frame===1){stats.chip=data.chip;stats.api=data.api;stats.worker=!!worker;mark('first-gpu')}
   if(qa){
     stats.glFrames=data.frame
     if(data.changed)stats.slow.push(data.changed)
     if(data.info)stats.assets=data.info
     if(stats.gaps.length<45000)stats.gaps.push([+ts.toFixed(2),+(ts-last).toFixed(2),+s.s.toFixed(3)])
   }
   if(data.frame>3&&s.coarse&&last>0&&ts-last<600){
     const load=ts-last
     slow=slow*.88+Math.min(1,Math.max(0,(load-21)/20))*.12
     if(slow>.46&&scale>.43&&ts-adjust>1150&&!near()){
       scale=Math.max(.40,scale*(slow>.71?.69:.81));adjust=ts;slow=.08
     }
   }
   last=ts
   if(!shown&&data.frame>=2&&!near())switchOn()
   // In a software-only WebKit renderer a 1 MP scene can run well below
   // display rate. The immediate projection remains available for recovery.
 }
 function clear(){
   clearTimeout(preparing)
   if(worker)worker.terminate()
   if(backend)backend.stop()
   worker=backend=null
   if(node)node.remove()
   node=null;started=shown=busy=false;last=0
   document.body.dataset.render='perspective'
   light.show();paperAspect=0
 }
 function fail(why){
   const tryAgain=!!worker
   if(qa)stats.notes.push(String(why))
   clear()
   if(tryAgain){setup(false);return}
   dead=true;pipe=streaming(rooms,light,s,null,root,mark)
 }
 async function setup(thread){
   try{
    node=document.createElement('canvas')
    node.id='surface';node.setAttribute('aria-hidden','true')
    canvas.after(node)
    node.width=canvas.width;node.height=canvas.height
    const config={init:true,sources,root,state:snapshot(),check:qa,opts}
    if(thread){
      worker=new Worker(launchUrl,{type:'module'})
      const current=worker
      const area=node.transferControlToOffscreen()
      worker.onmessage=e=>{if(current===worker)next(e.data)}
      worker.onerror=e=>{e.preventDefault();if(current===worker)fail(e.message)}
      worker.postMessage({...config,canvas:area},[area])
      preparing=setTimeout(()=>{if(current===worker&&!started)fail('Renderer timeout')},17000)
    }else{
      const {createBackend}=await import(/* @vite-ignore */launchUrl)
      backend=await createBackend({...config,canvas:node},next)
      started=true;clearTimeout(preparing)
    }
   }catch(e){fail(e?.message||e)}
 }
 function begin(){
   if(reduced){
     dead=true;pipe=streaming(rooms,light,s,null,root,mark);return
   }
   const canThread=!!(window.Worker&&window.OffscreenCanvas&&canvas.transferControlToOffscreen&&window.createImageBitmap)
   setup(canThread&&!demo)
 }
 function draw(v,t,k){
   if(!shown||t-readyAt<.3){
     if(s.active||paperAspect!==s.aspect||(pipe&&t-lastPaper>.4)){
       light.show()
       light.draw(v,t,k)
       lastPaper=t;paperAspect=s.aspect
     }
   }else light.hide()
    if(pipe)pipe.frame()
   if(!started||busy)return
    const w=Math.round(s.width*scale),h=Math.round(s.height*scale)
    const data={pose:snapshot(),w,h,save:requested,scale}
    requested=false;busy=true
    if(worker)worker.postMessage(data)
    else try{backend.draw(data)}catch(e){fail(e.message)}
 }
 return {begin,draw,photo(){if(shown)requested=true;return shown},get backend(){return backend},get worker(){return worker},get drawn(){return shown},get scale(){return scale}}
}
