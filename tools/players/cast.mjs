/** Camellia Pocket. WebGL1 and WebGL2. Import and construction perform no I/O.
 * The app owns the framebuffer, camera matrix, clock, canvas and portal effects.
 */
import {decode,model,take} from './decode.mjs'
import {performer,brushes} from './animate.mjs'
import {dyes,dyeIndex,edges,lights,shaderText} from './shaders.mjs'
import {cpuDrape} from './cpu.mjs'
const registry=new Map()
const valid=i=>Number.isInteger(i)&&i>=0&&i<12
const finite=s=>Number.isFinite(s)?s:0
export function marker(room,seconds){return registry.get(room)?.marker(finite(seconds))??null}
export function radius(room,seconds){return registry.get(room)?.radius(finite(seconds))??0}
const names=['P','N','tone','joints','UV','chart','blink','smile']
async function program(gl,gl2,useField,aborted){
 const compiler=gl.getExtension("KHR_parallel_shader_compile")
 const p=gl.createProgram(),units=[]
 try{
   const [vs,fs]=shaderText(gl2,useField)
   for(const [type,code]of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
     const s=gl.createShader(type)
     units.push(s)
     gl.shaderSource(s,code);gl.compileShader(s);gl.attachShader(p,s)
   }
   for(let j=0;j<names.length;j++)gl.bindAttribLocation(p,j,names[j])
   gl.linkProgram(p)
   // LINK_STATUS, active uniforms and even attribute lookups can synchronously
   // wait for a complete ANGLE pipeline. Do not touch them until the driver
   // reports completion. Yield enough time for the walker to submit more frames.
   if(compiler){
      for(let spin=0;spin<480;spin++){
          await new Promise(resolve=>setTimeout(resolve,spin>40?22:10))
          if(aborted())throw Error('Player compilation superseded')
          if(gl.getProgramParameter(p,compiler.COMPLETION_STATUS_KHR))break
      }
   }else{
      await new Promise(resolve=>setTimeout(resolve,16))
      if(aborted())throw Error('Player compilation superseded')
   }
   if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
      const message=units.map(s=>gl.getShaderInfoLog(s)).join(' ')+' '+gl.getProgramInfoLog(p)
      throw Error('Player pipeline: '+message)
   }
   const list=['clip','eye','key','rim','silk','satin','weave','fabric','opacity','scene','irisCue','direct','bone[0]','look[0]']
   const loc={}
   for(const name of list)loc[name.split('[')[0]]=gl.getUniformLocation(p,name)
   return {p,loc}
 }catch(e){gl.deleteProgram(p);throw e}
 finally{for(const s of units)gl.deleteShader(s)}
}
async function hardware(gl,forceCPU,aborted){
 const gl2=typeof gl.texStorage2D==='function'
 let field=!forceCPU&&gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)>0&&(gl2||!!gl.getExtension('OES_texture_float'))
 let linked
 try{linked=await program(gl,gl2,field,aborted)}
 catch(err){
   if(!field||aborted())throw err
   field=false;linked=await program(gl,gl2,false,aborted)
 }
 const {p,loc}=linked
 const ext=!gl2&&gl.getExtension('OES_vertex_array_object')
 const vao=gl2?{create:()=>gl.createVertexArray(),bind:v=>gl.bindVertexArray(v),drop:v=>gl.deleteVertexArray(v)}:
  ext?{create:()=>ext.createVertexArrayOES(),bind:v=>ext.bindVertexArrayOES(v),drop:v=>ext.deleteVertexArrayOES(v)}:null
 const store=new Map()
 const vertex=gl.ARRAY_BUFFER,index=gl.ELEMENT_ARRAY_BUFFER,target=gl.TEXTURE_2D
 let texture=null
 if(field){
    texture=gl.createTexture()
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(target,texture)
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texImage2D(target,0,gl2?gl.RGBA32F:gl.RGBA,64,15,0,gl.RGBA,gl.FLOAT,null)
    gl.bindTexture(target,null);gl.activeTexture(gl.TEXTURE0)
 }
 const channels=[[3,gl.SHORT,false,0],[3,gl.BYTE,true,6],[4,gl.UNSIGNED_BYTE,false,9],
     [4,gl.UNSIGNED_SHORT,false,14],[2,gl.SHORT,false,22],[2,gl.UNSIGNED_SHORT,false,26],
     [4,gl.BYTE,false,30],[4,gl.BYTE,false,34]]
 function attributes(m){
    gl.bindBuffer(index,m.element)
    gl.bindBuffer(vertex,m.array)
    for(let k=0;k<channels.length;k++){
      gl.enableVertexAttribArray(k)
      const a=channels[k]
      gl.vertexAttribPointer(k,a[0],a[1],a[2],40,a[3])
    }
    if(m.dynamic){
       gl.bindBuffer(vertex,m.dynamic)
       gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0)
       gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12)
    }
 }
 function upload(mesh){
    if(store.has(mesh))return store.get(mesh)
    const {meta,v,idx,atlas}=mesh,m={range:meta.ranges,low:meta.low||meta.ranges}
    m.array=gl.createBuffer();m.element=gl.createBuffer()
    m.vao=vao?.create()
    if(vao)vao.bind(m.vao)
    gl.bindBuffer(vertex,m.array);gl.bufferData(vertex,v,gl.STATIC_DRAW)
    gl.bindBuffer(index,m.element);gl.bufferData(index,idx,gl.STATIC_DRAW)
    if(!field&&atlas&&!meta.portrait){
       m.dynamic=gl.createBuffer()
       m.deform=cpuDrape(v,meta.n)
       gl.bindBuffer(vertex,m.dynamic);gl.bufferData(vertex,24*meta.n,gl.DYNAMIC_DRAW)
    }
    if(atlas){
       const size=meta.size*meta.size
       const pixels=new Uint8Array(4*size)
       if(meta.portrait){
         for(let i=0;i<size;i++){
           const c=atlas[2*i]+atlas[2*i+1]*256
           pixels[4*i]=Math.round((c>>>11)*255/31)
           pixels[4*i+1]=Math.round(((c>>>5)&63)*255/63)
           pixels[4*i+2]=Math.round((c&31)*255/31)
           pixels[4*i+3]=((atlas[2*size+(i>>>1)]>>>((i&1)*4))&15)*17
         }
       }else for(let i=0;i<atlas.length;i++){
         const t=atlas[i]
         pixels[4*i]=(t&15)*17
         pixels[4*i+1]=(t>>>4)*17
         pixels[4*i+3]=255
       }
       m.atlas=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(target,m.atlas)
       gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
       gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
       gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.REPEAT)
       gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.REPEAT)
       gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
       gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
       gl.texImage2D(target,0,gl.RGBA,meta.size,meta.size,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
       gl.generateMipmap(target)
       gl.bindTexture(target,null)
    }
    if(vao){attributes(m);vao.bind(null)}else gl.bindBuffer(index,null)
    gl.bindBuffer(vertex,null)
    store.set(mesh,m)
    return m
 }
 function vertexSet(m){
   if(vao)vao.bind(m.vao)
   else attributes(m)
 }
 let coarse=false
 function drawRange(m,name){
    const r=(coarse?m.low:m.range)[name]
    gl.drawElements(gl.TRIANGLES,r.size,gl.UNSIGNED_SHORT,r.first*2)
 }
 function color(uniform,n){
   gl.uniform3f(uniform,((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255)
 }
 function draw(slot,room,seconds,clip,eye,opacity,low){
    coarse=low
    const main=upload(slot.actor),dress=upload(slot.dress),pose=slot.pose
    pose.update(seconds)
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.colorMask(true,true,true,true)
    gl.disable(gl.CULL_FACE)
    if(opacity<.999){
       gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    }else gl.disable(gl.BLEND)
    gl.useProgram(p)
    gl.uniformMatrix4fv(loc.clip,false,clip)
    gl.uniform3f(loc.eye,eye[0],eye[1],eye[2])
    gl.uniform1f(loc.opacity,opacity);gl.uniform1f(loc.scene,room)
    gl.uniform4fv(loc.look,pose.face);gl.uniform1f(loc.irisCue,pose.face[13])
    color(loc.key,lights[room]);color(loc.rim,edges[room]);color(loc.silk,dyes[room][0]);color(loc.satin,dyes[room][1])
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(target,dress.atlas);gl.uniform1i(loc.fabric,0)
    if(field){
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(target,texture);gl.uniform1i(loc.weave,1)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
      gl.texSubImage2D(target,0,0,0,64,15,gl.RGBA,gl.FLOAT,pose.field)
    }else{
      gl.bindBuffer(vertex,dress.dynamic)
      gl.bufferSubData(vertex,0,dress.deform(pose.skin,pose.field))
    }
    gl.uniform4fv(loc.bone,pose.skin)
    gl.uniform1f(loc.direct,field?0:1)
    vertexSet(dress);drawRange(dress,'dress')
    gl.uniform1f(loc.direct,0)
    vertexSet(main)
    drawRange(main,brushes[room]?'brush':'left')
    drawRange(main,room===0?'palette':room===10?'machine':'right')
    if(main.atlas){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(target,main.atlas)}
    drawRange(main,'head')
    gl.uniform4fv(loc.bone,pose.locks)
    drawRange(main,'hair')
    if(vao)vao.bind(null)
    else{
      for(let i=0;i<8;i++)gl.disableVertexAttribArray(i)
      gl.bindBuffer(index,null)
    }
    gl.bindBuffer(vertex,null)
    if(field){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(target,null)}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(target,null)
    gl.disable(gl.BLEND)
    gl.depthMask(true);gl.colorMask(true,true,true,true)
 }
 function close(){
   for(const m of store.values()){
     if(vao)vao.drop(m.vao)
     gl.deleteBuffer(m.array);gl.deleteBuffer(m.element)
     if(m.atlas)gl.deleteTexture(m.atlas)
     if(m.dynamic)gl.deleteBuffer(m.dynamic)
   }
   store.clear()
   if(texture)gl.deleteTexture(texture)
   gl.deleteProgram(p)
 }
 return {field,draw,upload,close}
}
export function cast(gl,baseURL,redraw,idle){
 const files=new Map(),pending=new Map(),slots=new Map()
 const controller=typeof AbortController==='function'?new AbortController():null
 let closed=false,driver=null,compiling=null,generation=0
 let budget='balanced'
 function setBudget(level){
   budget=level==='economy'||level==='full'?level:'balanced'
 }
 const changed=()=>{if(!closed&&redraw)redraw()}
 const directory=new URL(baseURL||'./',globalThis.document?.baseURI||globalThis.location?.href||import.meta.url)
 if(!directory.pathname.endsWith('/'))directory.pathname+='/'
 const version=directory.searchParams.get('v')||new URL(import.meta.url).searchParams.get('v')
 const url=name=>{
   const u=new URL(name,directory)
   if(version)u.searchParams.set('v',version)
   return u.href
 }
 function load(key,kind){
    let job=files.get(key)
    if(!job){
       job=fetch(url(key),{mode:'same-origin',credentials:'same-origin',signal:controller?.signal}).then(async res=>{
         if(!res.ok)throw Error('Missing player '+key+' ('+res.status+')')
         const pack=await decode(await res.arrayBuffer())
         return kind(pack)
       }).catch(err=>{files.delete(key);throw err})
       files.set(key,job)
    }
    return job
 }
 async function prepare(slot){
   if(closed||gl.isContextLost())return
   if(!driver){
      if(!compiling){
        const token=generation
        const invalid=()=>closed||token!==generation||gl.isContextLost()
        compiling=hardware(gl,false,invalid).then(h=>{
           if(invalid()){if(!gl.isContextLost())h.close();return}
           driver=h
        }).finally(()=>{if(generation===token)compiling=null})
      }
      await compiling
   }
   if(closed||gl.isContextLost()||!driver)return
   driver.upload(slot.actor)
   driver.upload(slot.dress)
 }
 function request(room){
    if(!valid(room))return Promise.reject(new RangeError('Unknown room'))
    if(closed)return Promise.resolve()
    if(pending.has(room))return pending.get(room)
    if(slots.has(room))return Promise.resolve()
    const done=Promise.all([load('actor.bin',model),load('dress'+dyeIndex[room]+'.bin',model),
              load('act'+String(room+1).padStart(2,'0')+'.bin',take)]).then(async ([actor,dress,motion])=>{
      if(closed)return
      if(motion.meta.room!==room||dress.meta.style!==dyeIndex[room])throw Error('Wrong player asset')
      const pose=performer(motion,actor.meta.rig)
      const slot={actor,dress,pose}
      if(typeof idle==='function')await idle()
      if(closed)return
      await prepare(slot)
      if(closed)return
      slots.set(room,slot);registry.set(room,pose)
      changed()
    }).catch(err=>{if(!closed)throw err}).finally(()=>pending.delete(room))
    pending.set(room,done)
    return done
 }
 function draw(room,seconds,clip,eye,opacity=1){
    const slot=slots.get(room)
    if(!slot||closed||opacity<=.0001||!clip||!eye||gl.isContextLost())return
    if(!driver)return
    // Hysteresis prevents flicker when standing near the changeover.
    const d=Math.hypot(eye[0],eye[1]-1.,eye[2])
    slot.low=budget==='full'?false:budget==='economy'?d>=(slot.low?2.65:3.1):d>=(slot.low?6.6:7.2)
    driver.draw(slot,room,finite(seconds),clip,eye,Math.min(1,opacity),slot.low)
 }
 function lost(){generation++;driver=null;compiling=null}
 async function restored(){
    if(closed||!slots.size)return
    try{
       if(typeof idle==='function')await idle()
       for(const slot of slots.values())await prepare(slot)
       changed()
    }catch(err){if(!closed&&!gl.isContextLost())console.warn(err)}
 }
 gl.canvas?.addEventListener?.('webglcontextlost',lost)
 gl.canvas?.addEventListener?.('webglcontextrestored',restored)
 function dispose(){
    if(closed)return
    closed=true;generation++
    controller?.abort()
    gl.canvas?.removeEventListener?.('webglcontextlost',lost)
    gl.canvas?.removeEventListener?.('webglcontextrestored',restored)
    if(driver&&!gl.isContextLost())driver.close()
    for(const [r,s]of slots)if(registry.get(r)===s.pose)registry.delete(r)
    driver=null;files.clear();slots.clear();pending.clear()
 }
 return {request,draw,dispose,setBudget,has:room=>!closed&&slots.has(room),
   marker:(room,t)=>slots.get(room)?.pose.marker(finite(t))??null,
   radius:(room,t)=>slots.get(room)?.pose.radius(finite(t))??0}
}
