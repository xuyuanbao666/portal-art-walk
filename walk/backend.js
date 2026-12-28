// Shared graphics backend. The compositor thread only receives camera poses;
// browser input, navigation, accessibility and audio always stay in the DOM.
import {view,L} from './space.js'
import {stage} from './render.js'
import {inlineRooms,streaming} from './stream.js'

export async function createBackend(config,send){
 const {canvas,sources,state,root,check,opts}=config
 const mark=name=>send({mark:name})
 const views=inlineRooms(sources)
 const attrs={alpha:false,antialias:!opts.noAA,depth:true,stencil:true,powerPreference:state.coarse?'default':'high-performance'}
 mark('context-start')
 const gl=(!opts.first&&canvas.getContext('webgl2',attrs))||canvas.getContext('webgl',attrs)
 if(!gl||gl.getParameter(gl.STENCIL_BITS)<1)throw Error('No stencil context')
 mark('context-created')
 const ext=check&&gl.getExtension('WEBGL_debug_renderer_info')
 const chip=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):''
 const api=gl.createVertexArray?'webgl2':'webgl'
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();send({lost:true})})
 const rooms=await views
 const render=await stage(canvas,gl,rooms)
 mark('programs')
 let actor=null,frame=0,wait=0,live=true
 const stream=streaming(rooms,render,state,(module,base,idle)=>{
     actor=module.cast(gl,base,()=>{},idle)
     render.setActor(actor)
     return actor
 },root,mark)
 const draw=data=>{
   if(!live)return
   let from=performance.now()
   Object.assign(state,data.pose)
   state.economy=data.scale<.67||!state.hi
   actor?.setBudget?.(state.economy?'economy':state.coarse?'balanced':'full')
   if(data.w!==canvas.width||data.h!==canvas.height){canvas.width=data.w;canvas.height=data.h}
   const v=view(state,state.aspect)
   render.draw(v,state.t,Math.floor(state.s/L))
   const drew=performance.now()
   stream.frame()
   frame++
   const elapsed=performance.now()-from
   const message={frame,api,changed:elapsed>14?[+from.toFixed(1),+(drew-from).toFixed(1),+(elapsed-drew+from).toFixed(1)]:null}
   if(frame===1)message.chip=chip
   if(check&&frame%15===0)message.info={textures:render.count(),current:rooms[state.room].rank,actor:!!actor?.has(state.room)}
   if(data.save){
     if(canvas.convertToBlob)canvas.convertToBlob().then(blob=>send({blob})).catch(()=>{})
     else canvas.toBlob(blob=>send({blob}))
   }
   send(message)
 }
 return {draw,stop(){live=false;stream.stop()},rooms,render,get actor(){return actor}}
}
if(typeof document==='undefined'){
 let live
 const send=v=>self.postMessage(v)
 self.onmessage=async({data})=>{
  try{
    if(data.init){live=await createBackend(data,send);send({booted:true});return}
    if(data.stop){live?.stop();return}
    live?.draw(data)
  }catch(e){send({error:String(e?.message||e).slice(0,250)})}
 }
}
