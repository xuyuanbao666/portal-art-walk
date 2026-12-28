import * as T from 'three'
import type {BodyPose} from './rig.ts'
import {DressSkin} from './tailor4Skin.ts'
import {WEAVE_HEIGHT,WEAVE_WIDTH,fitInkRibbon,putWeave5Rows,sampleWeave5,weave5Header} from './weave5.ts'

// Simulation lives in actor-local metres. The same field is exported to Blender
// at the motion sample times, including the gait correction before the PBD pass.
export const RINGS=13,WIDTH=24,STRIDE=WIDTH+1,HEIGHT=3*RINGS
const DT=1/60
const {sin,cos,sqrt,max,min,exp,abs}=Math
const clamp=(x:number)=>max(0,min(1,x))
const smooth=(x:number)=>{x=clamp(x);return x*x*(3.-2.*x)}
const zones=['Train','LeftSleeve','RightSleeve']
const vec=()=>new T.Vector3()
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t

// Support of a moving limb in an outward cloth normal. A rounded parabolic
// cap keeps the envelope continuous across a nearly horizontal bent knee.
function support(a:T.Vector3,b:T.Vector3,x:number,y:number,z:number,nx:number,nz:number,r:number,falloff:number){
 const start=(a.x-x)*nx+(a.z-z)*nz,dy=b.y-a.y,dy0=y-a.y
 const step=(b.x-a.x)*nx+(b.z-a.z)*nz
 const t=clamp((dy0*dy+.5*step/falloff)/max(1e-9,dy*dy))
 const h=dy0-t*dy
 return start+step*t+r-falloff*h*h
}

class Fabric {
 readonly band:number
 readonly sleeve:boolean
 readonly width:number
 readonly rest:Float32Array
 readonly ids:Uint16Array
 readonly skinned:Float32Array
 readonly guide:Float32Array
 readonly frame:Float32Array
 readonly pos:Float32Array
 readonly view:Float32Array
 private readonly delta:Float32Array
 private readonly velocity:Float32Array
 private readonly lower:Float32Array
 private readonly upper:Float32Array
 private readonly weight:Float32Array
 private readonly links:Float32Array
 private readonly centers=new Float32Array(RINGS*3)
 private readonly radius=new Float32Array(RINGS)
 private readonly normal:Float32Array
 private readonly normal0:Float32Array
 private readonly heading=vec()
 private readonly left=vec()
 private readonly right=vec()
 contacts=0
 constructor(band:number,xyz:string,binding:string){
   this.band=band
   this.sleeve=band!==0
   const w=this.width=this.sleeve?12:WIDTH,n=RINGS*w
   const rest=this.rest=new Float32Array(xyz.split(',').map(Number))
   this.ids=new Uint16Array(binding.split(',').map(Number))
   if(rest.length!==n*3||this.ids.length!==n*3||!rest.every(Number.isFinite))throw Error('Invalid cloth lattice '+band)
   this.skinned=rest.slice();this.guide=rest.slice();this.frame=rest.slice()
   this.pos=rest.slice();this.view=rest.slice()
   this.delta=new Float32Array(n*3);this.velocity=new Float32Array(n*3)
   this.normal=new Float32Array(n*3);this.normal0=new Float32Array(n*3)
   this.lower=new Float32Array(n*3);this.upper=new Float32Array(n*3)
   this.weight=new Float32Array(n)
   const links:number[]=[]
   function link(a:number,b:number,k:number){
     const i=a*3,j=b*3
     const dist=Math.hypot(rest[i]-rest[j],rest[i+1]-rest[j+1],rest[i+2]-rest[j+2])
     if(dist>1e-6)links.push(i,j,dist,k,dist)
   }
   for(let y=0;y<RINGS;y++){
     const c=3*y
     for(let x=0;x<w;x++){
       const j=x+y*w
       this.weight[j]=this.sleeve?smooth((y-1)/1.8)*smooth((10-y)/1.6):smooth((y-1)/3)
       const at=(u:number,v:number)=>w*(y+v)+(x+w+u)%w
       link(j,at(1,0),.76)
       if(y){link(j,at(0,-1),.89);link(j,at(1,-1),.33);link(j,at(-1,-1),.33)}
       if(y>1)link(j,at(0,-2),.35)
       if(y>3)link(j,at(0,-4),.19)
       for(let d=0;d<3;d++)this.centers[c+d]+=rest[j*3+d]/w
     }
     if(this.sleeve){
       let r=1
       for(let x=0;x<w;x++){
         const a=(x+y*w)*3
         r=min(r,Math.hypot(rest[a]-this.centers[c],rest[a+1]-this.centers[c+1],rest[a+2]-this.centers[c+2]))
       }
       this.radius[y]=min(.045,.84*r)
     }
   }
   this.links=new Float32Array(links)
 }
 private normals(p:Float32Array,out:Float32Array){
   const stride=this.width*3
   for(let i=0,x=0;i<p.length;i+=3,x=(x+3)%stride){
     const a=x?i-3:i+stride-3,b=x===stride-3?i-stride+3:i+3
     const c=i<stride?i:i-stride,d=i>=p.length-stride?i:i+stride
     const ax=p[b]-p[a],ay=p[b+1]-p[a+1],az=p[b+2]-p[a+2]
     const bx=p[d]-p[c],by=p[d+1]-p[c+1],bz=p[d+2]-p[c+2]
     const X=ay*bz-az*by,Y=az*bx-ax*bz,Z=ax*by-ay*bx
     const f=1/sqrt(max(1e-14,X*X+Y*Y+Z*Z))
     out[i]=X*f;out[i+1]=Y*f;out[i+2]=Z*f
   }
 }
 pose(skin:DressSkin,pose:BodyPose){
   const raw=this.skinned,g=this.guide
   skin.transform(this.rest,this.ids,raw)
   g.set(raw)
   if(this.sleeve)return
   const p=pose.p,b=this.rest,w=this.width
   const {hips,leftHip,rightHip,leftKnee,rightKnee,leftAnkle,rightAnkle}=p
   const heading=this.heading.set(0,0,1).transformDirection(pose.skin[0])
   heading.y=0;heading.normalize()
   const C=heading.z,S=heading.x
   // Horizontal support planes of both legs. Waist follows pelvic pitch, but
   // the bottom of the skirt should still hang under gravity in a deep bow.
   for(let y=2;y<RINGS;y++){
     const v=y/(RINGS-1),hang=smooth((v-.10)/.58),sweep=smooth((v-.083)/.097)
     const height=b[3*y*w+1]+(hips.y-.92)*(1.-.86*v*v)
     const l=this.left,r=this.right
     if(height>=leftKnee.y)l.lerpVectors(leftHip,leftKnee,clamp((leftHip.y-height)/max(.012,leftHip.y-leftKnee.y)))
     else l.lerpVectors(leftKnee,leftAnkle,clamp((leftKnee.y-height)/max(.012,leftKnee.y-leftAnkle.y)))
     if(height>=rightKnee.y)r.lerpVectors(rightHip,rightKnee,clamp((rightHip.y-height)/max(.012,rightHip.y-rightKnee.y)))
     else r.lerpVectors(rightKnee,rightAnkle,clamp((rightKnee.y-height)/max(.012,rightKnee.y-rightAnkle.y)))
     const cx=(l.x+r.x)*.5-hips.x,cz=(l.z+r.z)*.5-hips.z
     const allowance=.006*smooth((v-.44)/.36)
     for(let x=0;x<w;x++){
       const i=3*(x+w*y),nx=sin((x/w-.5)*Math.PI*2),nz=cos((x/w-.5)*Math.PI*2)
       const ax=C*nx+S*nz,az=C*nz-S*nx
       const centerX=hips.x+C*b[i]+S*b[i+2]+.41*cx
       const centerZ=hips.z+C*b[i+2]-S*b[i]+.41*cz
       const vertical=b[i+1]+(hips.y-.92)*(1.-.86*v*v)
       let px=lerp(raw[i],centerX,hang),py=lerp(raw[i+1],vertical,hang),pz=lerp(raw[i+2],centerZ,hang)
       // The skirt's inside radius grows with the knees as they advance.
       const thigh=max(support(leftHip,leftKnee,px,py,pz,ax,az,.103,3.41),
                       support(rightHip,rightKnee,px,py,pz,ax,az,.103,3.41))
       const calf=max(support(leftKnee,leftAnkle,px,py,pz,ax,az,.091,3.26),
                      support(rightKnee,rightAnkle,px,py,pz,ax,az,.091,3.26))
       const shoe=max(support(leftAnkle,p.leftToe,px,py,pz,ax,az,.081,4.27),
                      support(rightAnkle,p.rightToe,px,py,pz,ax,az,.081,4.27))
       const beyond=max(thigh,calf,shoe)+allowance
       const push=max(0,beyond)*sweep
       g[i]=px+push*ax;g[i+2]=pz+push*az
       g[i+1]=max(.031,py+min(.027,.19*push))
       if(push>.001)this.contacts++
       this.lower[i]=ax;this.lower[i+1]=az
       this.lower[i+2]=g[i]*ax+g[i+2]*az-min(.074,max(.006,.006-beyond))
     }
   }
 }
 reset(){
   this.frame.set(this.guide);this.pos.set(this.guide);this.delta.fill(0);this.velocity.fill(0)
 }
 // The sleeve basis changes independently from the wrist's brush twist.
 // Evaluate those same affine rows on the 12 x 13 guide for the normal
 // correction. The full 72 x 49 shell is evaluated by the vertex shader.
 replay(skin:DressSkin,cache:Float32Array,clock:number,wake:number,field:Float32Array){
   const band=this.band,w=this.width,raw=this.skinned
   const start=band===0?0:band===1?936:1404
   if(!band)skin.transform(this.rest,this.ids,raw)
   for(let r=0;r<RINGS;r++){
     const m=1872+12*(49*(band-1)+r*4)
     const strength=wake*(band?.00022:.00122*(r/12)**2)
     for(let u=0;u<w;u++){
       const vertex=r*w+u,i=vertex*3
       if(band){
         const x=this.rest[i]-(band===1?.269:-.269),y=this.rest[i+1]-1.099,z=this.rest[i+2]-.004
         for(let d=0;d<3;d++)raw[i+d]=cache[m+d]*x+cache[m+d+3]*y+cache[m+d+6]*z+cache[m+d+9]
       }
       for(let d=0;d<3;d++){
         const j=i+d
         this.pos[j]=this.frame[j]=this.guide[j]=raw[j]+cache[start+j]
       }
       if(strength&&this.weight[vertex]){
         // A bounded visitor wake fits inside the baked clearance. It
         // follows each pleat's phase and dies away at all sewn ends.
         const angle=2*Math.PI*u/w,pressure=strength*this.weight[vertex]*sin(clock*4.22+r*.59+angle*3)
         this.pos[i]+=pressure*(.72+.28*cos(angle))
         this.pos[i+1]+=pressure*.14
         this.pos[i+2]+=pressure*.31*sin(angle)
       }
     }
   }
   this.write(field)
 }
 advance(substeps:number,wx:number,wz:number){
   const p=this.pos,f=this.frame,g=this.guide,mass=this.weight
   const velocity=this.velocity,delta=this.delta,before=this.upper
   // Carry both end seams rigidly. A changing accelerator displaces the fabric
   // relative to its carrier, without dragging a sleeve away from its wrist.
   const drag=this.sleeve?.819:.921,inertia=this.sleeve?.45:.72
   const spring=this.sleeve?.119:.044
   this.normals(p,this.normal)
   for(let i=0;i<p.length;i+=3){
     const w=mass[i/3]
     const nx=this.normal[i],ny=this.normal[i+1],nz=this.normal[i+2]
     const pressure=(wx*nx+wz*nz)*(1.+.22*sin(p[i+1]*13.+p[i+2]*22.))
     for(let d=0;d<3;d++){
       const j=i+d,carry=(g[j]-f[j])/substeps
       const change=carry-delta[j],off=p[j]-f[j]
       f[j]+=carry;delta[j]=carry
       before[j]=p[j]+carry
       if(!w){p[j]=f[j];continue}
       const air=d===0?pressure*nx+.39*wx:d===2?pressure*nz+.39*wz:.52*pressure*ny-(this.sleeve?2.4:5.1)
       const v=drag*velocity[j]-spring*off+(-inertia*change+air*DT*DT)*w
       p[j]=before[j]+min(.036,max(-.036,v))
     }
   }
   if(this.sleeve){
     this.centers.fill(0)
     for(let i=0;i<p.length;i+=3){
       const c=3*Math.floor(i/(3*this.width))
       this.centers[c]+=f[i]/this.width;this.centers[c+1]+=f[i+1]/this.width;this.centers[c+2]+=f[i+2]/this.width
     }
   }
   const links=this.links
   for(let j=0;j<links.length;j+=5){
     const a=links[j],b=links[j+1]
     const x=f[a]-f[b],y=f[a+1]-f[b+1],z=f[a+2]-f[b+2]
     const now=sqrt(x*x+y*y+z*z)
     // Uniform elastic allowance. Huge pre-bends at the inside elbow must
     // not ask the solver to restore a straight, fully extended sleeve.
     links[j+4]=now+min(.003,max(-.003,.095*(links[j+2]-now)))
   }
   for(let pass=0;pass<4;pass++){
     for(let j=0;j<links.length;j+=5){
       const q=pass&1?links.length-j-5:j
       const a=links[q],b=links[q+1],wa=mass[a/3],wb=mass[b/3]
       if(!wa&&!wb)continue
       const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
       const d=sqrt(x*x+y*y+z*z)
       if(d<1e-7)continue
       const k=(1.-links[q+4]/d)*links[q+3]/(wa+wb)
       p[a]+=x*k*wa;p[a+1]+=y*k*wa;p[a+2]+=z*k*wa
       p[b]-=x*k*wb;p[b+1]-=y*k*wb;p[b+2]-=z*k*wb
     }
     this.project()
   }
   for(let i=0;i<p.length;i++)velocity[i]=p[i]-before[i]
 }
 private project(){
   const p=this.pos,f=this.frame,w=this.width,c=this.centers
   for(let y=2;y<RINGS;y++){
     const center=y*3,r=this.radius[y]
     const limit=this.sleeve?.022:.043+.047*y/12
     for(let i=y*w*3;i<(y+1)*w*3;i+=3){
       if(!this.weight[i/3])continue
       const x=p[i]-f[i],h=p[i+1]-f[i+1],z=p[i+2]-f[i+2]
       const travel=x*x+h*h+z*z
       if(travel>limit*limit){
         const k=limit/sqrt(travel)
         p[i]=f[i]+k*x;p[i+1]=f[i+1]+k*h;p[i+2]=f[i+2]+k*z
       }
       if(this.sleeve){
         const dx=p[i]-c[center],dy=p[i+1]-c[center+1],dz=p[i+2]-c[center+2]
         const d=dx*dx+dy*dy+dz*dz
         if(d<r*r&&d>1e-8){
           const lift=min(.004,r-sqrt(d))/sqrt(d)
           p[i]+=dx*lift;p[i+1]+=dy*lift;p[i+2]+=dz*lift
           this.contacts++
         }
       }else{
         const nx=this.lower[i],nz=this.lower[i+1]
         const penetration=this.lower[i+2]-p[i]*nx-p[i+2]*nz
         if(penetration>0){
           const k=min(.007,penetration)
           p[i]+=nx*k;p[i+2]+=nz*k;this.contacts++
         }
         if(p[i+1]<.023){p[i+1]=.023;this.contacts++}
       }
     }
   }
 }
 write(field:Float32Array){
   const v=this.view
   for(let i=0;i<v.length;i++)v[i]=this.guide[i]+(this.pos[i]-this.frame[i])
   this.normals(this.skinned,this.normal0)
   this.normals(v,this.normal)
   const a=this.normal0,b=this.normal
   for(let y=0;y<RINGS;y++)for(let x=0;x<=this.width;x++){
     const i=(y*this.width+x%this.width)*3
     const dst=4*((y+this.band*RINGS)*STRIDE+x),n=dst+4*STRIDE*HEIGHT
     field[dst]=v[i]-this.skinned[i]
     field[dst+1]=v[i+1]-this.skinned[i+1]
     field[dst+2]=v[i+2]-this.skinned[i+2]
     field[n]=a[i+1]*b[i+2]-a[i+2]*b[i+1]
     field[n+1]=a[i+2]*b[i]-a[i]*b[i+2]
     field[n+2]=a[i]*b[i+1]-a[i+1]*b[i]
     field[n+3]=1/max(.24,1.+a[i]*b[i]+a[i+1]*b[i+1]+a[i+2]*b[i+2])
   }
 }
 metrics(){
   let peak=0,ground=Infinity,pinned=0,stretch=0,correction=0,travel=0
   const p=this.view,g=this.guide,r=this.rest,b=this.skinned,L=this.links
   for(let i=0;i<p.length;i+=3){
     const disp=Math.hypot(p[i]-g[i],p[i+1]-g[i+1],p[i+2]-g[i+2])
     peak=max(peak,disp);ground=min(ground,p[i+1])
     travel=max(travel,Math.hypot(p[i]-r[i],p[i+1]-r[i+1],p[i+2]-r[i+2]))
     correction=max(correction,Math.hypot(p[i]-b[i],p[i+1]-b[i+1],p[i+2]-b[i+2]))
     if(!this.weight[i/3])pinned=max(pinned,disp)
   }
   for(let i=0;i<L.length;i+=5){
     const a=L[i],b=L[i+1]
     const d=Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2])
     const target=Math.hypot(g[a]-g[b],g[a+1]-g[b+1],g[a+2]-g[b+2])
     stretch=max(stretch,(d-target)/max(.018,target))
   }
   return {peak,ground,pinned,stretch,correction,travel,contacts:this.contacts}
 }
}

export class WardrobeDynamics {
 readonly skin=new DressSkin()
 private pixels=new Float32Array(STRIDE*(HEIGHT*2+WEAVE_HEIGHT)*4)
 readonly field=this.pixels.subarray(0,STRIDE*HEIGHT*8)
 readonly texture=new T.DataTexture(this.pixels,STRIDE,HEIGHT*2+WEAVE_HEIGHT,T.RGBAFormat,T.FloatType)
 private cache=new Float32Array(WEAVE_WIDTH)
 private playback=false
 private phase=NaN
 private wake=0
 private last=NaN
 private carry=0
 private steps=0
 private parts:Fabric[]=[]
 private view=vec()
 private previousView=vec()
 private draft=0
 private epoch:number
 constructor(root:T.Group,epoch:number){
   this.epoch=epoch
   root.traverse(node=>{
     fitInkRibbon(node as T.Mesh)
     const data=node.userData
     const k=zones.indexOf(data.zone)
     if(k>=0&&data.knots)this.parts.push(new Fabric(k,data.knots,data.binding))
   })
   this.parts.sort((a,b)=>a.band-b.band)
   if(this.parts.length!==3)throw Error('Expected three clothing grids, received '+this.parts.length)
   this.texture.name='Camellia cloth and tangent correction'
   this.texture.magFilter=T.NearestFilter
   this.texture.minFilter=T.NearestFilter
   this.texture.generateMipmaps=false
   this.texture.needsUpdate=true
 }
 update(t:number,cam:T.Camera,root:T.Group,pose:BodyPose=this.skin.bind){
   if(this.last===t&&(!this.playback||this.phase===pose.phase))return
   this.skin.update(pose)
   root.worldToLocal(cam.getWorldPosition(this.view))
   const elapsed=t-this.last
   const reset=!Number.isFinite(elapsed)||elapsed<0||elapsed>.12
   if(!reset&&this.view.lengthSq()<3.24){
     this.draft=min(1.75,this.draft+min(.67,this.previousView.distanceTo(this.view)/max(elapsed,.015)*.14))
   }
   this.previousView.copy(this.view)
   this.playback=pose.clip!=='bind'&&sampleWeave5(this.epoch,pose.phase,this.cache)
   if(this.playback){
     this.last=t
     this.phase=pose.phase
     if(reset)this.draft=this.wake=0
     else{
       this.wake+=(min(1,this.draft)-this.wake)*(1-exp(-elapsed*9.1))
       this.draft*=exp(-elapsed*5.7)
     }
     putWeave5Rows(this.pixels,this.cache)
     for(const part of this.parts)part.replay(this.skin,this.cache,t,this.wake,this.field)
     this.steps++
     this.texture.needsUpdate=true
     return
   }
   // Uncached poses are used by the offline predictor and bind-pose tools.
   this.pixels[4*(78*STRIDE+24)+3]=0
   for(const part of this.parts)part.pose(this.skin,pose)
   if(reset){
     this.carry=DT*4;this.draft=0
     for(const part of this.parts)part.reset()
   }else this.carry+=min(DT*4,elapsed)
   this.last=t
   const strength=[1.05,2.75,2.56,1.61,1.07,2.77,3.05,1.94,3.2,1.78,2.95,1.43][this.epoch]
   const count=Math.floor(this.carry/DT+1e-7)
   for(let k=count;k>0;k--){
     this.carry=max(0,this.carry-DT)
     const clock=t-this.carry+this.epoch*.73
     const wx=strength*(.77*sin(clock*1.58)+.5*cos(clock*2.74)+.24*sin(clock*6.12))+.68*this.draft
     const wz=strength*(.7*sin(clock*1.47+.9)+.27*cos(clock*3.5))+.16*this.draft
     this.draft*=exp(-DT*5.7)
     for(const part of this.parts)part.advance(k,wx,wz)
     this.steps++
   }
   for(const part of this.parts)part.write(this.field)
   this.texture.needsUpdate=true
 }
 metrics(){return this.parts.map(f=>({band:f.band,...f.metrics(),steps:this.steps,
   solver:this.playback?'weave5':'predictor',sampleRate:this.playback?60:0,wake:this.wake,
   bake:this.playback?weave5Header()?.clips[this.epoch]:undefined}))}
}

