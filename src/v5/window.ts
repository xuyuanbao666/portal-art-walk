import * as T from 'three'
import type {Door} from '../door'

type Plate={
 image:T.FramebufferTexture
 camera:T.Vector3
 clip:T.Matrix4
 crop:T.Vector4
 coverage:T.Vector4
 gate?:Door
 mirror:boolean
 ratio:number
 t:number
 seen:number
 phase:number
}
const projection=new T.Matrix4()
const shift=new T.Vector3(),ray=new T.Vector3(),pixel=new T.Vector2()
const p=new T.Vector4()

// A nested door is a window onto an already distant scene. Reproject the
// previous view on a plane behind that door. For any point on a given ray
// the exact displacement in homogeneous coordinates lies between the
// portal plane and infinity. Both extremes have to pass the pixel test.
function accurate(s:Plate,d:Door,cam:T.PerspectiveCamera,w:number,h:number,area:T.Box2){
 shift.subVectors(s.camera,cam.position)
 const e=s.clip.elements
 const dx=e[0]*shift.x+e[4]*shift.y+e[8]*shift.z
 const dy=e[1]*shift.x+e[5]*shift.y+e[9]*shift.z
 const dw=e[3]*shift.x+e[7]*shift.y+e[11]*shift.z
 // This budget applies to the full display, not to the smaller texture.
 const tolerance=s.mirror?3.5:1.6
 const mat=cam.projectionMatrix.elements,n=d.normal,eye=cam.position
 const dist=n.dot(d.pos)-n.dot(eye)
 for(let j=0;j<4;j++){
   // Project just the visible part of an opening clipped by its parent.
   const u=j&1?area.max.x:area.min.x,v=j&2?area.max.y:area.min.y
   ray.set((2*u-1+mat[8])/mat[0],(2*v-1+mat[9])/mat[5],-1).transformDirection(cam.matrixWorld)
   const length=dist/n.dot(ray)
   if(!(length>0&&length<250))return false
   ray.multiplyScalar(length).add(eye)
   p.set(ray.x,ray.y,ray.z,1).applyMatrix4(s.clip)
   if(p.w<.6||p.w+dw<.6)return false
   const x=(p.x+.5*dx)/(p.w+.5*dw),y=(p.y+.5*dy)/(p.w+.5*dw)
   const mx=(x*.5+.5)*s.crop.x+s.crop.z,my=(y*.5+.5)*s.crop.y+s.crop.w
   if(mx<s.coverage.x||mx>s.coverage.z||my<s.coverage.y||my>s.coverage.w)return false
   const ex=w*.25*Math.abs(dx-x*dw)/Math.min(p.w,p.w+dw)
   const ey=h*.25*Math.abs(dy-y*dw)/Math.min(p.w,p.w+dw)
   if(ex*ex+ey*ey>tolerance*tolerance)return false
 }
 projection.makeTranslation(shift.x*.5,shift.y*.5,shift.z*.5).multiply(d.matrix).premultiply(s.clip)
 return true
}

export class DistantGlass{
 private plates:Plate[]=[]
 private width=0
 private height=0
 hits=0
 saves=0
 warm(gl:T.WebGLRenderer,w:number,h:number){
   if(this.plates.length&&w===this.width&&h===this.height)return
   this.clear()
   this.width=w;this.height=h
   for(let j=0;j<12;j++){
     const image=new T.FramebufferTexture(Math.floor(w*.286),Math.floor(h*.306))
     image.colorSpace=T.SRGBColorSpace
     image.magFilter=image.minFilter=T.LinearFilter
     gl.initTexture(image)
     this.plates.push({image,camera:new T.Vector3(),clip:new T.Matrix4(),crop:new T.Vector4(),coverage:new T.Vector4(),
       mirror:false,ratio:0,t:-999,seen:-99,phase:0})
   }
 }
 clear(){
   for(const s of this.plates)s.image.dispose()
   this.plates.length=0
 }
 read(d:Door,cam:T.PerspectiveCamera,mirror:boolean,ratio:number,t:number,frame:number,area:T.Box2){
   const s=this.plates.find(s=>s.gate===d&&s.mirror===mirror&&s.ratio===ratio)
   if(!s||s.seen===frame||s.seen<frame-4||s.t>=t)return false
   // Stagger updates across openings, avoiding bursts in a hall of mirrors.
   const hz=mirror?16:22
   if(Math.floor(t*hz+s.phase)!==Math.floor(s.t*hz+s.phase)||!accurate(s,d,cam,this.width,this.height,area))return false
   const u=d.mesh.material.uniforms
   u.view.value=s.image
   u.crop.value.copy(s.crop)
   u.reproject.value.copy(projection)
   u.history.value=1
   s.seen=frame
   this.hits++
   return true
 }
 write(gl:T.WebGLRenderer,rt:T.WebGLRenderTarget,d:Door,cam:T.PerspectiveCamera,clip:T.Matrix4,
   mirror:boolean,ratio:number,t:number,frame:number){
   if(!this.plates.length||rt.samples||rt!==gl.getRenderTarget())return
   const w=rt.width,h=rt.height,{width,height}=this.plates[0].image.image
   if(w<width||h<height)return
   // All four corners must stay inside the rendered area, including a
   // bilinear filtering margin. A newly revealed edge always redraws.
   const sc=rt.scissor
   if(sc.z>width+2||sc.w>height+2)return
   pixel.set(Math.max(0,Math.min(w-width,Math.round(sc.x+(sc.z-width)/2))),
     Math.max(0,Math.min(h-height,Math.round(sc.y+(sc.w-height)/2))))
   let choice:Plate|undefined
   for(const s of this.plates){
     if(s.seen===frame)continue
     if(s.gate===d&&s.mirror===mirror){choice=s;break}
     if(!choice||choice.seen>s.seen)choice=s
   }
   if(!choice)return
   choice.gate=d;choice.mirror=mirror;choice.ratio=ratio
   choice.t=t;choice.seen=frame
   choice.phase=(d.i*.381966+d.other.i*.12788+(mirror?.49:0))%1
   choice.camera.copy(cam.position);choice.clip.copy(clip)
   choice.crop.set(w/width,h/height,-pixel.x/width,-pixel.y/height)
   // A crop coincident with the outer screen edge has the same clamp
   // behaviour as the source texture. Never clamp at an interior edge.
   choice.coverage.set(pixel.x===0&&sc.x<=0?-.00001:(Math.max(0,sc.x-pixel.x)+1.1)/width,
     pixel.y===0&&sc.y<=0?-.00001:(Math.max(0,sc.y-pixel.y)+1.1)/height,
     pixel.x+width===w&&sc.x+sc.z>=w?1.00001:(Math.min(width,sc.x+sc.z-pixel.x)-1.1)/width,
     pixel.y+height===h&&sc.y+sc.w>=h?1.00001:(Math.min(height,sc.y+sc.w-pixel.y)-1.1)/height)
   gl.copyFramebufferToTexture(choice.image,pixel)
   this.saves++
 }
}
