import {L,mod,anchor,form,player,model,visible,project,clamp,blend} from './space.js'
import {frame} from './gold.js'
import * as code from './shaders.js'

export const rgb=n=>[(n>>16)/255,((n>>8)&255)/255,(n&255)/255]
const gold=[0xc58d55,0xd79b47,0xdbb261,0xd6a05a,0xf0b85e,0x806043,0xde4527,0xe2a642,0xe2b75c,0xffcf39,0x365674,0xc58643].map(rgb)
const dark=[0x562c1f,0x6a3816,0x3a5041,0x6b3929,0x6e1712,0x33291f,0x551819,0x312725,0x6d3a21,0x401e38,0x130e32,0x453635].map(rgb)
const light=[0xffe7aa,0xffe088,0xe3ffee,0xffe5b4,0xffd370,0xf9d8a4,0xffb96e,0xfdd089,0xfff4bd,0xff4899,0x70fff7,0xffdfa1].map(rgb)
const dust=[0xffdb88,0xffe389,0xffb6d8,0xffdaa8,0xffb238,0xd74323,0xffb1b1,0xf49037,0xffdc7d,0xffe137,0x6de9ff,0xfdf4e4].map(rgb)
// Side wall, ceiling and depth in metres. Open landscapes use a very
// distant lighting sphere, with a larger parallax band near the ground.
const halls=[[7.9,8.7,14],[17,20,29],[15,16,27],[12,17,24],[6.6,6.8,17],[21,24,36],[18,24,36],[11,14,19],[26,32,42],[8.8,11,19],[8.2,14,17],[10,12,18]]
const screen=[-1,-1,3,-1,-1,3]
export async function program(gl,vertex,fragment){
 const parallel=gl.getExtension('KHR_parallel_shader_compile')
 const p=gl.createProgram()
 for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const s=gl.createShader(type)
   gl.shaderSource(s,text);gl.compileShader(s)
   gl.attachShader(p,s);gl.deleteShader(s)
 }
 gl.bindAttribLocation(p,0,'pos')
 gl.linkProgram(p)
 const handle={id:p,use(){gl.useProgram(p)}}
 // LINK_STATUS and uniform enumeration may otherwise block the UI for
 // the full shader compile on WebViews without offscreen WebGL support.
 if(parallel){
   const until=performance.now()+8000
   while(!gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR)&&!gl.isContextLost()&&performance.now()<until)
     await new Promise(resolve=>setTimeout(resolve,7))
 }
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'Shader link')
 const uniforms=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)
 for(let j=0;j<uniforms;j++){
    const name=gl.getActiveUniform(p,j).name
    handle[name]=gl.getUniformLocation(p,name)
 }
 return handle
}
function buffer(gl,data,type=gl.ARRAY_BUFFER){
 const b=gl.createBuffer()
 gl.bindBuffer(type,b);gl.bufferData(type,data,gl.STATIC_DRAW)
 return b
}
function attribute(gl,n,k,size=0,offset=0){
 gl.enableVertexAttribArray(n);gl.vertexAttribPointer(n,k,gl.FLOAT,false,size*4,offset*4)
}
function seedPoints(){
 let seed=31413
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const a=[]
 for(let i=0;i<308;i++)a.push((rnd()*2-1)*4.35,rnd(),(rnd()*2-1)*3.79,rnd())
 return new Float32Array(a)
}
const PI=Math.PI
function portalBox(m,x,z,r,prior){
 let left=1,right=-1,bottom=1,top=-1
 const cy=form(r)===2?3.92:3.93,w=form(r)===2?2.02:1.42
 for(const u of [-w,w])for(const y of [-.025,cy]){
   const q=project(m,x+u,y,z)
   if(q[2]<.00001)return prior
   left=Math.min(left,q[0]);right=Math.max(right,q[0]);bottom=Math.min(bottom,q[1]);top=Math.max(top,q[1])
 }
 return [Math.max(prior[0],left-.003),Math.max(prior[1],bottom-.003),Math.min(prior[2],right+.003),Math.min(prior[3],top+.003)]
}
const full=[-1,-1,1,1]
export async function stage(canvas,gl,library){
 const shaders=Promise.all([program(gl,code.quad,code.environment),program(gl,code.metalV,code.metalF),
   program(gl,code.mask,code.plain),program(gl,code.pointsV,code.pointsF)])
 const tri=buffer(gl,new Float32Array(screen)),sparks=buffer(gl,seedPoints())
 const frames=[]
 const mesh=id=>{
    if(frames[id])return frames[id]
    const g=frame(id)
    const record={v:buffer(gl,g.vertices),i:buffer(gl,g.indices,gl.ELEMENT_ARRAY_BUFFER),n:g.indices.length,
       a:buffer(gl,g.opening),count:g.opening.length/3}
    frames[id]=record
    return record
 }
 mesh(0);mesh(1);mesh(2)
 const [sky,frameP,opening,dots]=await shaders
 const normals=gl.getAttribLocation(frameP.id,'n'),matAttr=gl.getAttribLocation(frameP.id,'kind')
 const pointAttr=gl.getAttribLocation(dots.id,'spark')
 const stored=new Map()
 const texture=(im)=>{
   if(stored.has(im))return stored.get(im)
   const t=gl.createTexture()
   gl.bindTexture(gl.TEXTURE_2D,t)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
   gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)
   stored.set(im,t)
   return t
 }
 let time=0,tick=0,dir,level,avatar,art
 function mask(id,z,depth,op){
   const g=mesh(form(id))
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
   gl.depthMask(false);gl.colorMask(false,false,false,false)
   gl.stencilFunc(gl.EQUAL,depth,255);gl.stencilOp(gl.KEEP,gl.KEEP,op)
   opening.use()
   gl.uniformMatrix4fv(opening.clip,false,model(dir,anchor(id),0,z))
   gl.bindBuffer(gl.ARRAY_BUFFER,g.a);attribute(gl,0,3)
   gl.drawArrays(gl.TRIANGLES,0,g.count)
   gl.colorMask(true,true,true,true);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP)
 }
 const box=b=>{
    if(b===full){gl.disable(gl.SCISSOR_TEST);return}
    const w=canvas.width/2,h=canvas.height/2
    const x=Math.floor((1+b[0])*w),y=Math.floor((1+b[1])*h)
    gl.enable(gl.SCISSOR_TEST);gl.scissor(x,y,Math.max(0,Math.ceil((1+b[2])*w)-x),Math.max(0,Math.ceil((1+b[3])*h)-y))
 }
 function chamber(k,depth,way,rect){
    const i=mod(k),a=anchor(k),b=anchor(k+1)
    const cx=(a+b)*.5,cz=-(k+.5)*L
    const room=library[i]
    const cast=player(k)
    const visibleCast=dir.v.economy?blend((14.3-Math.abs(dir.p[2]-cast[2]))/1.8):1
    const figure=avatar?.has(i)?visibleCast*blend((time-(room.entrance??=time))/.47):0
    const fade=blend((time-room.change)/.52)
    box(rect)
    gl.stencilFunc(gl.EQUAL,depth,255)
    gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.BLEND)
    sky.use()
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture(room.img))
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture(fade<1&&room.prev?room.prev:room.img))
    gl.activeTexture(gl.TEXTURE0)
    gl.uniform1i(sky.picture,0);gl.uniform1i(sky.previous,1);gl.uniform1f(sky.ratio,fade)
    gl.uniform3fv(sky.forward,dir.fwd)
    gl.uniform3f(sky.across,dir.right[0]*dir.w,0,dir.right[2]*dir.w)
    gl.uniform3f(sky.up,dir.up[0]*dir.h,dir.up[1]*dir.h,dir.up[2]*dir.h)
    gl.uniform3f(sky.origin,dir.p[0]-cx,dir.p[1]-1.62,dir.p[2]-cz)
    gl.uniform4f(sky.hall,...halls[i],a-cx)
    const dest=dir.fwd[2]<0?k+1:k
    gl.uniform4f(sky.plane,anchor(dest)-cx,-dest*L-cz,form(dest)===2?1.93:1.40,0)
    gl.uniform3f(sky.figure,cast[0]-cx,cast[2]-cz,figure)
    gl.uniform3fv(sky.tone,dust[mod(dest)])
    gl.uniform1f(sky.id,i);gl.uniform1f(sky.seconds,time)
    gl.bindBuffer(gl.ARRAY_BUFFER,tri);attribute(gl,0,2)
    gl.drawArrays(gl.TRIANGLES,0,3)
    const draw=[]
    for(const sign of [1,-1]){
       if(way&&sign!==way)continue
       const n=k+(sign===1?1:0)
       const x=anchor(n),z=-n*L
       const gap=Math.abs(dir.p[2]-z)
       if(depth>=3||gap>L*2.9)continue
       if(!visible(dir.mat,x,2.08,z,form(n)===2?2.65:2.14,2.49)&&gap>.56)continue
       draw.push(n)
       const flat=gap<.0002?dir.p[2]-sign*.0002:z
       const region=portalBox(dir.mat,x,flat,n,rect)
       if(region[0]>=region[2]||region[1]>=region[3])continue
       box(region)
       mask(n,flat,depth,gl.INCR)
       chamber(k+sign,depth+1,sign,region)
       box(region)
       mask(n,flat,depth+1,gl.DECR)
       box(rect)
       gl.stencilFunc(gl.EQUAL,depth,255)
    }
    gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true)
    gl.disable(gl.CULL_FACE)
    if(draw.length){
       frameP.use()
       for(const n of draw){
         const j=mod(n),g=mesh(form(n)),x=anchor(n),z=-n*L
         gl.uniformMatrix4fv(frameP.clip,false,model(dir,x,0,z))
         gl.uniform3f(frameP.eye,dir.p[0]-x,dir.p[1],dir.p[2]-z)
         gl.uniform3fv(frameP.gold,gold[j]);gl.uniform3fv(frameP.shadowColor,dark[j]);gl.uniform3fv(frameP.lamp,light[j])
         gl.uniform1f(frameP.style,j);gl.uniform1f(frameP.seconds,time)
         gl.bindBuffer(gl.ARRAY_BUFFER,g.v)
         attribute(gl,0,3,7);attribute(gl,normals,3,7,3);attribute(gl,matAttr,1,7,6)
         gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.i)
         gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0)
       }
       gl.disableVertexAttribArray(normals);gl.disableVertexAttribArray(matAttr)
    }
    if(figure>.001&&depth<=2&&visible(dir.mat,cast[0],1,cast[2],1.5,1.25)){
       const [x,y,z,angle]=cast
       const dx=dir.p[0]-x,dz=dir.p[2]-z,s=Math.sin(angle),c=Math.cos(angle)
       const m=model(dir,...cast)
       gl.activeTexture(gl.TEXTURE0)
       avatar.draw(i,time,m,[c*dx-s*dz,dir.p[1],s*dx+c*dz],figure)
       gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,depth,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP)
       gl.disable(gl.CULL_FACE);gl.colorMask(true,true,true,true);box(rect)
       if(i===8&&avatar.radius(i,time)>0){
          const center=avatar.marker(i,time)
          dots.use()
          gl.uniformMatrix4fv(dots.clip,false,m)
          gl.uniform1f(dots.k,18);gl.uniform1f(dots.t,figure)
          gl.uniform1f(dots.px,canvas.height*.5/dir.h)
          gl.uniform3fv(dots.glow,light[i])
          gl.disableVertexAttribArray(pointAttr)
          gl.vertexAttrib4f(pointAttr,...center,avatar.radius(i,time))
          gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
          gl.depthMask(false);gl.drawArrays(gl.POINTS,0,1)
          gl.disable(gl.BLEND);gl.depthMask(true)
       }
    }
    if(depth<=1){
       if(art)art.room(i,model(dir,cx,0,cz),time,dir,k)
       gl.enable(gl.DEPTH_TEST);gl.depthMask(false)
       gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,[0,1,3,4,8,10].includes(i)?gl.ONE:gl.ONE_MINUS_SRC_ALPHA)
       dots.use()
       gl.uniformMatrix4fv(dots.clip,false,model(dir,cx,0,cz))
       gl.uniform1f(dots.k,i);gl.uniform1f(dots.t,time)
       gl.uniform1f(dots.px,canvas.height*.5/dir.h)
       gl.uniform3fv(dots.glow,dust[i])
       gl.bindBuffer(gl.ARRAY_BUFFER,sparks)
       if(pointAttr!==0)gl.disableVertexAttribArray(0)
       attribute(gl,pointAttr,4)
       gl.drawArrays(gl.POINTS,0,i===10?308:i===4?185:118)
       gl.disableVertexAttribArray(pointAttr)
       gl.disable(gl.BLEND);gl.depthMask(true)
    }
 }
 return {
   setActor(x){avatar=x},setArt(x){art=x},
   upload(img){gl.activeTexture(gl.TEXTURE0);texture(img)},
   discard(im){if(im&&stored.has(im)){gl.deleteTexture(stored.get(im));stored.delete(im)}},
   count(){return stored.size},
   draw(v,t,k){
    dir=v;time=t;tick++
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.disable(gl.SCISSOR_TEST);gl.enable(gl.STENCIL_TEST)
    gl.stencilMask(255);gl.clearStencil(0)
    gl.colorMask(true,true,true,true);gl.depthMask(true)
    gl.clear(gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
    gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP)
    chamber(k,0,0,full)
    gl.disable(gl.SCISSOR_TEST);gl.disable(gl.STENCIL_TEST)
    gl.activeTexture(gl.TEXTURE0)
   }
 }
}
