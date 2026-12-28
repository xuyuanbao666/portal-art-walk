import * as T from 'three'
import {finishRoots} from './v5/rootLight'
const L=23
const UP=new T.Vector3(0,1,0)
const suns=[[-.65,.91,.77],[-.81,.61,.71],[.68,1,.55],[-.98,1.18,.45],[-.74,.76,.68],
 [.74,1,.81],[-.61,.89,.85],[.675,1,.68],[-1.16,.66,.57],[.43,.83,.95],[-.86,.79,.65],[-.55,1,.79]]
const softness=[.81,.67,.79,.87,.8,.48,.58,.54,.85,.61,.72,.51]
const biasMatrix=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
const code=`
 uniform sampler2D performanceDepth;
 uniform float shadeStrength;
 varying vec3 shadowPoint;
 float contactMask(){
   if(shadeStrength<.001)return 0.;
   vec3 p=shadowPoint;
   if(p.x<=.001||p.y<=.001||p.x>=.999||p.y>=.999)return 0.;
   float slope=min(.00094,.35*fwidth(p.z));
   float z=p.z-.00031-slope;
   vec2 delta=vec2(1./1280.);
   float n=0.;
   // Fixed area filter in light space. Keep the centre stable when a
   // cast shadow passes over the eyelids or narrow embroidered lines.
   for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
    vec2 d=vec2(float(i),float(j));
    d=mat2(.936,.348,-.348,.936)*d*1.36;
    float occluder=textureLod(performanceDepth,p.xy+delta*d,0.).x;
    n+=smoothstep(.00007,.00131,z-occluder);
   }
   return n*shadeStrength/9.;
 }
`

class Shadow {
 strength={value:0}
 depth={value:null as T.DepthTexture|null}
 clip={value:new T.Matrix4()}
 writing={value:0}
 groom:T.Mesh[]=[]
 constructor(public i:number){}
 bind(mesh:T.Mesh,ground=false){
  if(!mesh.isMesh||!mesh.material||Array.isArray(mesh.material))return
  const m=mesh.material
  if(m instanceof T.ShaderMaterial)finishRoots(m)
  if(m.transparent&&!ground)return
  const label=m.name
  const hair=label==='Sable'||label==='SableSilk'
  const fine=label==='SableSilk'
  if(fine)return
  if(!ground)mesh.layers.enable(L)
  const previous=m.onBeforeCompile.bind(m)
  const key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'|contact|'+(hair?'hair':ground?'floor':'skin')
  m.onBeforeCompile=(sh,gl)=>{
   previous(sh,gl)
   sh.uniforms.performanceDepth=this.depth
   sh.uniforms.shadeStrength=this.strength
   sh.uniforms.toPlane=this.clip
   sh.uniforms.mattePass=this.writing
   const pos='shadowPoint=(toPlane*modelMatrix*vec4('+(hair?'point':'transformed')+',1.)).xyz;'
   sh.vertexShader='varying vec3 shadowPoint; uniform mat4 toPlane;\n'+sh.vertexShader
   if(ground)sh.vertexShader=sh.vertexShader.replace('void main(){','void main(){shadowPoint=(toPlane*modelMatrix*vec4(position,1.)).xyz;')
   else if(hair)sh.vertexShader=sh.vertexShader.replace('gl_Position=projectionMatrix*view;',pos+'gl_Position=projectionMatrix*view;')
   else sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',pos+'\n#include <project_vertex>')
   sh.fragmentShader=code+'\nuniform float mattePass;\n'+sh.fragmentShader
   if(!ground)sh.fragmentShader=sh.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/,m=>m+' if(mattePass>.5){gl_FragColor=vec4(1.);return;} ')
   if(ground){
     sh.fragmentShader=sh.fragmentShader.replace('gl_FragColor=vec4(pen,opacity);',
       'float gateShade=contactMask();opacity=max(opacity*(1.-.52*shadeStrength),gateShade*.46); gl_FragColor=vec4(pen,opacity);')
   }else if(hair){
     sh.fragmentShader=sh.fragmentShader.replace('gl_FragColor=vec4(c,1.);','gl_FragColor=vec4(c*(1.-.25*contactMask()),1.);')
   }else{
     const gain=label==='Camellia_Skin'?'.32':label==='Iris'||label==='Sclera'?'.16':'.42'
     sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=1.-'+gain+'*contactMask();\n#include <opaque_fragment>')
   }
  }
 }
}
const slots=new Map<number,Shadow>()
export function lightRig(i:number,actor:T.Group,scene:T.Scene){
 const rig=new Shadow(i)
 actor.traverse(o=>{const m=o as T.Mesh
  if(!m.isMesh)return
  if(o.name==='Ink · contact and cast')rig.bind(m,true)
  else {
   let parent=o.parent
   while(parent&&parent!==actor){
     if(parent.name.startsWith('手势装置')||parent.name.startsWith('Choreography'))return
     parent=parent.parent
   }
   rig.bind(m)
  }
 })
 // Keep the shader program and its light list the same in the depth pass.
 scene.traverse(o=>{if((o as T.Light).isLight)o.layers.enable(L)})
 slots.set(i,rig)
}
export class StageLight{
 private camera=new T.OrthographicCamera(-1.49,1.49,1.49,-1.49,.17,6.35)
 private map=new T.WebGLRenderTarget(1280,1280,{depthTexture:new T.DepthTexture(1280,1280,T.UnsignedIntType)})
 private last?:Shadow
 private center=new T.Vector3()
 private head=new T.Vector3()
 private sphere=new T.Sphere()
 private matrix=new T.Matrix4()
 private frustum=new T.Frustum()
 private active=-1
 private tick=-99
 enabled=true
 renders=0
 init(gl:T.WebGLRenderer){gl.initRenderTarget(this.map)}
 update(gl:T.WebGLRenderer,world:{portrait?:T.Group,scene:T.Scene},i:number,cam:T.PerspectiveCamera,t:number,q:number,doorDistance:number){
  if(this.last){this.last.depth.value=null;this.last.strength.value=0}
  const rig=slots.get(i)
  if(!world.portrait||!rig||!this.enabled||q<2)return
  const actor=world.portrait
  this.head.copy(actor.userData.pose.p.chest).applyMatrix4(actor.matrixWorld)
  const range=cam.position.distanceTo(this.head)
  const frustum=this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  this.sphere.set(this.head,1.37)
  const amount=(1-T.MathUtils.smoothstep(range,4.75,6.25))*T.MathUtils.smoothstep(doorDistance,.48,1.45)*softness[i]
  if(amount<.002||!frustum.intersectsSphere(this.sphere))return
  if(this.active!==i||t<this.tick||t-this.tick>1/(q===3?69:45)){
   const camera=this.camera
   this.center.copy(actor.position);this.center.y=1.003
   camera.position.fromArray(suns[i]).applyAxisAngle(UP,actor.rotation.y).normalize().multiplyScalar(3.11).add(this.center)
   camera.layers.set(L);camera.lookAt(this.center);camera.updateMatrixWorld()
   rig.clip.value.copy(biasMatrix).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
   rig.writing.value=1
   const sky=world.scene.background
   world.scene.background=null
   gl.setRenderTarget(this.map);gl.render(world.scene,camera);this.renders++
   world.scene.background=sky
   rig.writing.value=0
   this.active=i;this.tick=t
  }
  rig.depth.value=this.map.depthTexture
  rig.strength.value=amount;this.last=rig
 }
}
