import * as T from 'three'
import {Door,doors} from './door'
import {DistantGlass} from './v5/window'
import {StageLight} from './shade'
import {air5,airChunk,exposeAir} from './v5/air'
export interface Stage {
  scene:T.Scene
  update:(t:number,cam:T.Camera)=>void
  portrait?:T.Group
}
export const worlds:(Stage|undefined)[]=Array(12)
const v3=T.Vector3
const plane=new T.Plane(), vector=new T.Vector4(), corner=new T.Vector4()
function clip(c:T.PerspectiveCamera, n:T.Vector3,p:T.Vector3){
  plane.setFromNormalAndCoplanarPoint(n,p).applyMatrix4(c.matrixWorldInverse)
  if(plane.constant>0)plane.negate()
  if(plane.constant>-.018)return
  vector.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant-.0002)
  const mat=c.projectionMatrix,e=mat.elements
  corner.set((Math.sign(vector.x)+e[8])/e[0],(Math.sign(vector.y)+e[9])/e[5],-1,(1+e[10])/e[14])
  const k=vector.dot(corner)
  if(k<1e-4)return
  vector.multiplyScalar(2/k)
  e[2]=vector.x;e[6]=vector.y;e[10]=1+vector.z;e[14]=vector.w
  c.projectionMatrixInverse.copy(mat).invert()
}
export function through(cam:T.PerspectiveCamera,d:Door,c:T.PerspectiveCamera){
  c.copy(cam,false)
  c.matrixWorld.multiplyMatrices(d.to,cam.matrixWorld)
  c.matrixWorld.decompose(c.position,c.quaternion,c.scale)
  c.updateMatrixWorld()
  c.updateProjectionMatrix()
  clip(c,d.other.normal,d.other.pos)
  return c
}
type Slot={rt:T.WebGLRenderTarget,busy:boolean,last:number}
// A thick frame can graze the frustum even after its opening has passed
// completely behind us. Test the ray with the largest approach to the
// portal plane. Over a rectangular sub-frustum this is always a corner.
const normalInView=new T.Vector3()
function looksAway(c:T.PerspectiveCamera,d:Door,rect:T.Box2){
 const sx=c.position.x-d.pos.x,sz=c.position.z-d.pos.z
 const signed=sx*d.normal.x+sz*d.normal.z
 if(Math.abs(signed)<.000001)return false
 const n=normalInView.copy(d.normal).transformDirection(c.matrixWorldInverse)
 if(signed<0)n.negate()
 const e=c.projectionMatrix.elements
 const x=n.x<0?rect.max.x:rect.min.x,y=n.y<0?rect.max.y:rect.min.y
 return n.x*(2*x-1+e[8])/e[0]+n.y*(2*y-1+e[9])/e[5]-n.z>1e-6
}
const full=new T.Box2(new T.Vector2(0,0),new T.Vector2(1,1))
function aperture(proj:T.Matrix4,d:Door,parent:T.Box2){
  const box=new T.Box2(),p=new T.Vector4()
  let behind=0
  for(const x of [-1,1])for(const y of [-.02,3.91]){
    p.set(x*(d.form==='moon'?2.01:1.405),y,0,1).applyMatrix4(d.matrix).applyMatrix4(proj)
    if(p.w<.002){behind++;continue}
    box.expandByPoint(new T.Vector2(.5*p.x/p.w+.5,.5*p.y/p.w+.5))
  }
  if(behind===4)return box.makeEmpty()
  if(behind>0)return parent.clone()
  return box.expandByScalar(.009).intersect(parent)
}
export class PortalRenderer{
  quality=2
  scale=1
  focusDistance=1.5
  aperture=0
  cinema=true
  key=new StageLight()
  private pool:Slot[]=[]
  private printing=false
  temporal=true
  private glass=new DistantGlass()
  private cams=Array.from({length:5},()=>new T.PerspectiveCamera())
  private mirror=new T.PerspectiveCamera()
  private mirrorCam=new T.PerspectiveCamera()
  private finish=new T.Scene()
  private spread=new T.Scene()
  private screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  // Multi-scale optical scattering. Extract only high luminance or saturated
  // emissive pixels, then gather a soft halo without washing out dark pigment.
  private bright=new T.ShaderMaterial({
    uniforms:{src:{value:null},delta:{value:new T.Vector2()}},
    depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
     varying vec2 st; uniform vec2 delta;uniform sampler2D src;
     vec3 brightAt(vec2 offset){
       vec3 p=texture2D(src,st+offset*delta).rgb;
       float peak=max(p.x,max(p.y,p.z)),low=min(p.x,min(p.y,p.z));
       return p*(smoothstep(.78,1.,peak)*(.40+.6*(peak-low)));
     }
     void main(){
       vec3 p=brightAt(vec2(0.))*.25;
       p+=(brightAt(vec2(1.,1.))+brightAt(vec2(-1.,-1.))+brightAt(vec2(-1.,1.))+brightAt(vec2(1.,-1.)))*.125;
       p+=(brightAt(vec2(0.,2.))+brightAt(vec2(0.,-2.))+brightAt(vec2(2.,0.))+brightAt(vec2(-2.,0.)))*.0625;
       gl_FragColor=vec4(p,1.);
       #include <colorspace_fragment>
     }`
  })
  private grade=new T.ShaderMaterial({
    uniforms:{...air5,src:{value:null},texel:{value:new T.Vector2()},halo:{value:null},glow:{value:0},
      depthMap:{value:null},lens:{value:new T.Vector4(0,2,.008,260)}},
    depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D src;
      uniform sampler2D halo;
      uniform sampler2D depthMap;
      uniform vec4 lens;
      float distanceAt(vec2 uv){
        float d=texture2D(depthMap,uv).x;
        return lens.z*lens.w/(lens.w+d*(lens.z-lens.w));
      }
      uniform float glow;
      uniform vec2 texel;
      ${airChunk}
      void main(){
        vec3 x=texture2D(src,st).rgb;
        vec3 n=texture2D(src,st+texel*vec2(.0,1.)).rgb;
        vec3 s=texture2D(src,st-texel*vec2(.0,1.)).rgb;
        vec3 e=texture2D(src,st+texel*vec2(1.,.0)).rgb;
        vec3 w=texture2D(src,st-texel*vec2(1.,.0)).rgb;
        // Restrained detail enhancement and optical falloff shared across the aperture.
        vec3 details=x-(n+s+e+w)*.25;
        x+=clamp(details*.155,-.008,.024);
        if(glow>0.){
          vec2 dr=texel*8.;
          vec3 light=texture2D(halo,st).rgb*.24;
          light+=(texture2D(halo,st+dr).rgb+texture2D(halo,st-dr).rgb+
                  texture2D(halo,st+vec2(dr.x,-dr.y)).rgb+texture2D(halo,st+vec2(-dr.x,dr.y)).rgb)*.12;
          light+=(texture2D(halo,st+vec2(dr.x*2.,0.)).rgb+texture2D(halo,st-vec2(dr.x*2.,0.)).rgb+
                  texture2D(halo,st+vec2(0.,dr.y*2.)).rgb+texture2D(halo,st-vec2(0.,dr.y*2.)).rgb)*.07;
          x+=glow*max(vec3(0.),light-.014)*(1.-x);
        }
        if(lens.x>.01){
          float z=distanceAt(st);
          // A focus band broad enough to keep the eyes, nose, and locks
          // together. Reject foreground samples to prevent edge halos.
          float defocus=clamp((z-lens.y-.17)/max(.09,z),0.,1.);
          float amount=lens.x*defocus;
          if(amount>.032){
            vec2 aperture=vec2(.0,1.);
            vec3 sum=x;float total=1.;
            for(int i=0;i<16;i++){
              float r=sqrt((float(i)+.58)/16.);
              vec2 uv=st+aperture*texel*amount*r*clamp(.0128/texel.y,6.,19.);
              float sampleZ=distanceAt(uv);
              float a=smoothstep(lens.y+.035,lens.y+.23,sampleZ);
              vec3 c=texture2D(src,uv).rgb;
              float glowBias=max(c.r,max(c.g,c.b));
              float w=a*(.97+.81*glowBias*glowBias);
              sum+=c*w;total+=w;
              aperture=mat2(-.7373689,.6754903,-.6754903,-.7373689)*aperture;
            }
            x=mix(x,sum/total,smoothstep(.018,.145,amount));
          }
        }
        x=mist5(x);
        vec2 q=st-.5;
        x*=1.-(.82+.34*lens.x)*pow(dot(q,q),1.7);
        x=mix(x,x*x*(3.-2.*x),.083);
        gl_FragColor=vec4(max(x,vec3(0.)),1.);
        #include <colorspace_fragment>
      }`
  })
  private sz=new T.Vector2()
  private frustum=new T.Frustum()
  private windowClip=new T.Matrix4()
  private windowFrustum=new T.Frustum()
  private rejected:T.Object3D[]=[]
  private testWindow=(node:T.Object3D)=>{
    if((node as T.Mesh).isMesh&&node.frustumCulled&&node.children.length===0&&!this.windowFrustum.intersectsObject(node)){
      node.visible=false;this.rejected.push(node)
    }
  }
  private frame=0
  private touched=new Set<number>()
  private elapsed=0
  private avatarCorner=new T.Vector4()
  private thresholdCamera=new T.PerspectiveCamera()
  private ray=new T.Vector3()
  private hit=new T.Vector3()
  views=0
  tiles=true
  tileCount=0
  constructor(public gl:T.WebGLRenderer){
    gl.info.autoReset=false;gl.autoClear=true;gl.toneMapping=T.NoToneMapping
    this.finish.add(new T.Mesh(new T.PlaneGeometry(2,2),this.grade))
    this.spread.add(new T.Mesh(new T.PlaneGeometry(2,2),this.bright))
  }
  status(){return {views:this.views,targets:this.pool.length,pixels:this.pool.reduce((n,s)=>n+s.rt.width*s.rt.height,0),draws:this.gl.info.render.calls,triangles:this.gl.info.render.triangles,textures:this.gl.info.memory.textures,geometries:this.gl.info.memory.geometries}}
  private acquire(f:number,screen=false,smallWindow=false){
    const depth=screen&&this.quality>=2
    const W=Math.ceil(this.sz.x*f/8)*8,H=Math.ceil(this.sz.y*f/8)*8
    const w=smallWindow?Math.ceil(W*.5/8)*8:W,h=smallWindow?Math.ceil(H*.875/8)*8:H
    let slot=this.pool.find(s=>!s.busy&&s.rt.width===w&&s.rt.height===h&&Boolean(s.rt.depthTexture)===depth)
    if(!slot){
      const samples=f>=.96?(this.printing?2:[0,0,2,4][this.quality]):0
      const rt=new T.WebGLRenderTarget(w,h,{samples,colorSpace:T.SRGBColorSpace,resolveDepthBuffer:depth})
      if(depth)rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
      slot={rt,busy:true,last:this.frame}
      this.pool.push(slot)
    }
    slot.rt.viewport.set(0,0,W,H)
    slot.busy=true;slot.last=this.frame
    return slot
  }
  // Re-render the same pose for a photograph. Keep the interactive pool
  // intact and restore the original canvas before the next refresh.
  photograph(i:number,cam:T.PerspectiveCamera,t:number,save:(image:Blob|null)=>void){
    const gl=this.gl,view=gl.getSize(new T.Vector2()),ratio=gl.getPixelRatio()
    const edge=matchMedia('(pointer:coarse)').matches?[1280,1920,2240,2560][this.quality]:[1920,2560,3840,3840][this.quality]
    const scaled=Math.min(edge/Math.max(view.x,view.y),Math.sqrt(11059200/(view.x*view.y)),gl.capabilities.maxTextureSize/Math.max(view.x,view.y))
    if(scaled<=ratio){gl.domElement.toBlob(save,'image/png');return}
    const active=this.pool
    try{
      this.pool=[];this.printing=true
      gl.setDrawingBufferSize(Math.round(view.x*scaled),Math.round(view.y*scaled),1)
      this.draw(i,cam,t)
      gl.domElement.toBlob(save,'image/png')
    }finally{
      this.clear();this.pool=active;this.printing=false
      gl.setDrawingBufferSize(view.x,view.y,ratio)
      this.draw(i,cam,t)
    }
  }
  clear(){
    if(!this.printing)this.glass.clear()
    this.pool.forEach(s=>s.rt.dispose());this.pool.length=0
  }
  // Allocate the buffers that are otherwise first touched right at a threshold.
  warm(){
    this.gl.getDrawingBufferSize(this.sz)
    const slots=[1,1,.92,.32,.66,.66,[.25,.32,.42,.53][this.quality],[.35,.45,.55,.74][this.quality]]
      .map((scale,k)=>this.acquire(scale,k===0))
    if(this.tiles&&this.quality===3)slots.push(this.acquire(1,false,true),this.acquire(1,false,true))
    for(const slot of slots){this.gl.initRenderTarget(slot.rt);slot.busy=false}
    if(this.temporal&&this.quality>=2&&this.sz.x>800&&this.sz.y>460)this.glass.warm(this.gl,this.sz.x,this.sz.y)
    this.key.init(this.gl)
  }
  // Every aperture is convex. Once all four frustum corners pass through the
  // clear opening the source room contributes no pixels. Draw the same exit
  // view straight to the main buffer instead of resolving a redundant full pass.
  private covered(i:number,c:T.PerspectiveCamera){
    for(const d of doors[i]){
      const p=d.local(c.position)
      if(Math.abs(p.z)>1.02||!d.contains(p,.16))continue
      let inside=true
      for(let n=0;n<4;n++){
        const r=this.ray.set((n&1)?1:-1,(n&2)?1:-1,0).unproject(c).applyMatrix4(d.inv).sub(p)
        if(p.z*r.z>=0||Math.abs(r.z)<1e-7||!d.contains(this.hit.copy(p).addScaledVector(r,-p.z/r.z),.145)){
          inside=false;break
        }
      }
      if(inside)return d
    }
  }
  private insideWindow(model:T.Group,m:T.Matrix4,box:T.Box2){
    // Project the bounding prism into the parent aperture. A frustum alone
    // misses the large numbers of off-aperture draws in a recursive mirror.
    const v=this.avatarCorner,p=model.position
    // Test in homogeneous space. Even when the eye plane slices the
    // box, a common separating half-space is sufficient to exclude it.
    const x0=2*box.min.x-1.025,x1=2*box.max.x-.975
    const y0=2*box.min.y-1.025,y1=2*box.max.y-.975
    let outside=31
    for(let j=0;j<8;j++){
      v.set(p.x+((j&1)?1.4:-1.4),((j&2)?2.42:-.06),p.z+((j&4)?1.68:-1.68),1).applyMatrix4(m)
      outside&=(v.x<x0*v.w?1:0)|(v.x>x1*v.w?2:0)|(v.y<y0*v.w?4:0)|(v.y>y1*v.w?8:0)|(v.w<0?16:0)
      if(!outside)return true
    }
    return false
  }
  private view(i:number,cam:T.PerspectiveCamera,depth:number,out:T.WebGLRenderTarget|null,entry?:Door,reflected=false,area=full,history=0,extra=false,overscan=false){
    const world=worlds[i]!
    const s=world.scene
    const revisit=(history&(1<<i))!==0
    const save=(revisit||reflected)?doors[i].map(d=>({visible:d.group.visible,mask:d.mesh.visible,texture:d.mesh.material.uniforms.view.value,history:d.mesh.material.uniforms.history.value,reproject:d.mesh.material.uniforms.reproject.value.clone(),crop:d.mesh.material.uniforms.crop.value.clone()})):null
    history|=1<<i
    if(!this.touched.has(i)){
      if(!reflected)this.touched.add(i)
      world.update(this.elapsed,cam)
    }
    const slots:Slot[]=[]
    const floor=s.userData.reflector as T.Mesh<T.PlaneGeometry,T.ShaderMaterial>|undefined
    const near=entry?Math.abs(entry.local(cam.position).z):0
    let mir:Slot|undefined
    if(!reflected&&!revisit&&floor&&this.quality>0&&depth<=1&&near<4.5){
      const v=this.mirror
      v.copy(cam,false);v.position.y*=-1;v.updateProjectionMatrix()
      const normal=new v3(0,1,0)
      const dir=cam.getWorldDirection(new v3()).reflect(normal)
      v.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(normal).negate()
      v.lookAt(v.position.clone().add(dir));v.updateMatrixWorld();clip(v,normal,new v3())
      const floorUV=full.clone()
      const forward=v.getWorldDirection(new T.Vector3())
      const pitch=Math.asin(T.MathUtils.clamp(forward.y,-1,1))
      floorUV.min.y=T.MathUtils.clamp(.5-Math.tan(pitch)/(2*Math.tan(v.fov*Math.PI/360))-.065,0,.99)
      // Limit the reflected image to the footprint seen through the
      // parent portal. The wet road has a wider dispersion than marble.
      if(area!==full){
        const x=i===10?.054:.023,y=i===10?.13:.049
        floorUV.min.x=Math.max(0,area.min.x-x)
        floorUV.max.x=Math.min(1,area.max.x+x)
        floorUV.min.y=Math.max(floorUV.min.y,1-area.max.y-y)
        floorUV.max.y=Math.min(1,1-area.min.y+y)
      }
      if(!floorUV.isEmpty()){
        mir=this.acquire([.25,.32,.42,.53][this.quality])
        floor.visible=false
        this.view(i,v,0,mir.rt,undefined,true,floorUV)
        floor.visible=true;floor.material.uniforms.reflectTex.value=mir.rt.texture
        floor.material.uniforms.mirror.value=1-T.MathUtils.smoothstep(near,2.55,4.5)
      }
    }
    const candidates:Door[]=[]
    const proj=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(proj)
    for(const d of doors[i]){
      d.group.visible=d!==entry
      d.mesh.visible=d!==entry&&this.frustum.intersectsBox(d.bounds)&&!looksAway(cam,d,area)
      if(d===entry){d.group.visible=true;continue}
      if(!d.mesh.visible)continue
      d.mesh.material.uniforms.view.value=null
      d.mesh.material.uniforms.history.value=0
      if(!worlds[d.other.i])continue
      if(depth>0&&entry){
        // Objects on the virtual camera side of the exit are outside the aperture.
        const a=entry.local(cam.position),b=entry.local(d.pos)
        if(a.z*b.z>0&&Math.abs(b.z)>2.2){d.group.visible=false;continue}
      }
      candidates.push(d)
    }
    const limit=reflected?1:[1,2,2,3][this.quality]+Number(extra)
    for(const d of candidates){
      const distance=cam.position.distanceTo(d.pos)
      const dz=Math.abs(d.local(cam.position).z)
      const region=aperture(proj,d,area)
      const w=region.max.x-region.min.x,h=region.max.y-region.min.y,coverage=w*h
      const tiny=depth>0&&coverage<(this.quality===3?.002:.0038)
      if(region.isEmpty()){d.mesh.visible=false;continue}
      if(depth>=limit || revisit || tiny || (depth>0&&distance>35) || dz<.000001){
        d.group.visible=false;continue
      }
      const close=extra||(!depth&&dz<1.92)
      // Resolve full multisampling for the main opening, and keep distant
      // side windows at a lower sample count. Never reduce a near crossing.
      const miniature=dz>3.7&&coverage<.077
      const ratio=reflected?.32:depth===0?
        (miniature?Math.min(.66,[.5,.66,.66,.66][this.quality]):dz<2.7?1:[.5,.72,1,1][this.quality]):
        (coverage<.013?.32:depth===1?(extra?.92:[.35,.45,.55,.74][this.quality]):.32)
      // Keep the full destination projection and sample spacing. Translate
      // the raster origin by whole pixels into a smaller, reusable multisample
      // target. Leave screen-printed halftone scenes at their native origin.
      const tile=this.tiles&&this.quality===3&&i===0&&cam.position.z>4.8&&
        !reflected&&!depth&&ratio===1&&
        dz>3.4&&w<.486&&h<.86&&this.sz.x>511&&this.sz.y>511
      const remote=this.temporal&&!this.printing&&this.quality>=2&&(depth>0||reflected)&&dz>3.3&&!tile
      if(remote&&this.glass.read(d,cam,reflected,ratio,this.elapsed,this.frame,region))continue
      const slot=this.acquire(ratio,false,tile);slots.push(slot)
      const crop=d.mesh.material.uniforms.crop.value as T.Vector4
      if(tile){
        const rt=slot.rt,v=rt.viewport
        const ox=Math.max(0,Math.min(v.z-rt.width,Math.floor(region.min.x*v.z)-3))
        const oy=Math.max(0,Math.min(v.w-rt.height,Math.floor(region.min.y*v.w)-3))
        v.x=-ox;v.y=-oy
        crop.set(v.z/rt.width,v.w/rt.height,-ox/rt.width,-oy/rt.height)
        this.tileCount++
      }else crop.set(1,1,0,0)
      const c=through(cam,d,reflected?this.mirrorCam:this.cams[depth])
      this.view(d.other.i,c,depth+1,slot.rt,d.other,reflected,region,history,close,remote)
      if(remote)this.glass.write(this.gl,slot.rt,d,cam,proj,reflected,ratio,this.elapsed,this.frame)
      d.mesh.material.uniforms.view.value=slot.rt.texture
    }
    if(out){
      const a=area.min,b=area.max,{x,y,z:w,w:h}=out.viewport
      out.scissorTest=true
      const pad=overscan?Math.ceil(.012*Math.min(h,w)):0
      out.scissor.set(x+Math.floor(a.x*w)-pad,y+Math.floor(a.y*h)-pad,Math.ceil((b.x-a.x)*w)+1+2*pad,Math.ceil((b.y-a.y)*h)+1+2*pad)
    }
    const figure=world.portrait
    if(figure&&(depth>0||reflected))figure.visible=this.insideWindow(figure,proj,area)
    // Use a conservative sub-frustum for static sectors outside the
    // aperture. The real camera and all oblique depth terms stay unchanged.
    const restricted=area!==full&&(area.max.x-area.min.x)*(area.max.y-area.min.y)<.92
    const auto=s.matrixWorldAutoUpdate
    if(restricted){
      const x=area.min.x-.017,y=area.min.y-.017
      const dx=area.max.x+.017-x,dy=area.max.y+.017-y
      cam.userData.apertureProjection=this.windowClip.set(
       1/dx,0,0,(1-2*x-dx)/dx,0,1/dy,0,(1-2*y-dy)/dy,0,0,1,0,0,0,0,1
      ).multiply(cam.projectionMatrix)
      // Mirror WebGLRenderer's sphere culling using the smaller sub-frustum.
      // Keep the actual projection (and screen UVs) for all shaders.
      this.windowFrustum.setFromProjectionMatrix(proj.multiplyMatrices(this.windowClip,cam.matrixWorldInverse))
      if(auto){s.updateMatrixWorld();s.matrixWorldAutoUpdate=false}
      s.traverseVisible(this.testWindow)
    }
    this.gl.setRenderTarget(out);this.gl.render(s,cam);this.views++
    if(restricted){
      delete cam.userData.apertureProjection
      for(const o of this.rejected)o.visible=true
      this.rejected.length=0
      s.matrixWorldAutoUpdate=auto
    }
    if(figure)figure.visible=true
    if(mir&&floor){
      floor.material.uniforms.mirror.value=0
      floor.material.uniforms.reflectTex.value=null
      mir.busy=false
    }
    if(save)doors[i].forEach((d,k)=>{
      d.group.visible=save[k].visible;d.mesh.visible=save[k].mask;d.mesh.material.uniforms.view.value=save[k].texture
      d.mesh.material.uniforms.crop.value.copy(save[k].crop)
      d.mesh.material.uniforms.history.value=save[k].history
      d.mesh.material.uniforms.reproject.value.copy(save[k].reproject)
    })
    slots.forEach(s=>s.busy=false)
  }
  draw(i:number,cam:T.PerspectiveCamera,t:number){
    this.frame++;this.gl.info.reset();this.views=0;this.tileCount=0;this.touched.clear();this.elapsed=t
    this.gl.getDrawingBufferSize(this.sz);cam.updateMatrixWorld()
    worlds[i]!.update(t,cam);this.touched.add(i)
    const screen=this.acquire(1,true)
    const crossing=this.covered(i,cam)
    let threshold=12
    for(const door of doors[i]){
      const point=door.local(cam.position)
      threshold=Math.min(threshold,Math.hypot(point.z,Math.max(0,Math.abs(point.x)-1.52)))
    }
    this.key.update(this.gl,worlds[i]!,i,cam,t,this.quality,threshold)
    if(crossing){
      const virtual=through(cam,crossing,this.thresholdCamera)
      this.view(crossing.other.i,virtual,0,screen.rt,crossing.other)
    }else this.view(i,cam,0,screen.rt)
    if(this.quality>=2){
      const small=this.acquire(.19)
      small.rt.scissorTest=false
      this.bright.uniforms.src.value=screen.rt.texture
      this.bright.uniforms.delta.value.set(2.7/screen.rt.width,2.7/screen.rt.height)
      this.gl.setRenderTarget(small.rt)
      this.gl.render(this.spread,this.screen)
      this.grade.uniforms.halo.value=small.rt.texture
      this.grade.uniforms.glow.value=.174
      small.busy=false
    }else{
      this.grade.uniforms.glow.value=0
      this.grade.uniforms.halo.value=null
    }
    exposeAir(i,cam,t,this.quality,crossing?0:threshold)
    this.grade.uniforms.depthMap.value=screen.rt.depthTexture
    const iris=!crossing&&this.quality>=2&&this.cinema?this.aperture:0
    this.grade.uniforms.lens.value.set(iris,this.focusDistance,cam.near,cam.far)
    this.grade.uniforms.src.value=screen.rt.texture
    this.grade.uniforms.texel.value.set(1/screen.rt.width,1/screen.rt.height)
    this.gl.setRenderTarget(null)
    this.gl.render(this.finish,this.screen)
    screen.busy=false
    if(this.frame%300===0)this.pool=this.pool.filter(s=>{
      if(s.last+1800<this.frame){s.rt.dispose();return false}
      return true
    })
  }
}

export {doors}

