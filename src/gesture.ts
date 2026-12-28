import * as T from 'three'
import {Dancer,score} from './repertoire'
import {NIB,hasBrush,type BodyPose} from './rig'

export const paints=[
 [0xffc56e,0xfaf7d6,0xff5d33],[0xf9b323,0xfff3a7,0x7fe8ff],[0xe47b99,0xffe3da,0xabedd3],
 [0xffc26b,0xfff5ba,0xa84e22],[0xc71c29,0xffbb52,0xfff7be],[0x182124,0x35413d,0xbc221c],
 [0xfb4732,0xffedb1,0x345382],[0xec9f48,0xf9e1a1,0x258c9c],[0xf68924,0xffed99,0xff7435],
 [0xff3f80,0xffdc0f,0x2b89fc],[0x0dd5fd,0xaffffd,0xff228c],[0xc73335,0xf8ad80,0x3e89a4]
]
const {sin,cos,PI}=Math
type Trace='brush'|'left'|'right'|'feet'
type ActorUpdate=(time:number,pose:BodyPose)=>void
const seed=(x:number)=>{let s=x;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const look=new T.Object3D()
// Curves are generated from the recorded wrist / tip positions, so a doorway
// sees the very same stroke even if its world hasn't been rendered recently.
class Path{
 positions:T.Vector3[]=[]
 power:number[]=[]
 count:number
 constructor(room:number,mode:Trace){
  const tape=score(room),sampler=new Dancer(room)
  this.count=tape.count*2
  for(let n=0;n<this.count;n++){
   const p=sampler.sample(tape.duration*n/this.count)
   this.positions.push(mode==='brush'?NIB.clone().applyMatrix4(p.skin[8]):
    mode==='feet'?p.p.leftAnkle.clone():mode==='left'?p.p.leftHand.clone():p.p.rightHand.clone())
   this.power.push(p.active)
  }
  for(let i=0;i<this.count;i++){
    const speed=this.positions[i].distanceTo(this.positions[(i+this.count-1)%this.count])*60
    this.power[i]*=.14+.86*T.MathUtils.smoothstep(speed,.04,.64)
  }
 }
 point(phase:number,dst:T.Vector3){
  const x=((phase+20)%1)*this.count,j=Math.floor(x),k=(j+1)%this.count,u=x-j
  dst.copy(this.positions[j]).lerp(this.positions[k],u)
  return this.power[j]+(this.power[k]-this.power[j])*u
 }
}
type Ribbon={source:Trace,life:number,radius:number,sag:number,age?:number,variant?:number}
function stroke(group:T.Group,i:number,cfg:Ribbon){
 const ink=i===5,paint=i===2||i===0
 const track=new Path(i,cfg.source)
 const span=cfg.life/score(i).duration,NS=84
 const a=new Float32Array((NS+1)*6),b=new Float32Array((NS+1)*6),v=new Float32Array((NS+1)*2)
 const uv=new Float32Array((NS+1)*4),ix:number[]=[]
 for(let j=0;j<=NS;j++){
   uv.set([j/NS,0,j/NS,1],j*4)
   const k=j*2
   if(j)ix.push(k-2,k-1,k,k,k-1,k+1)
 }
 const g=new T.BufferGeometry()
 const att=(name:string,arr:Float32Array,size:number)=>{
   const f=new T.BufferAttribute(arr,size);f.setUsage(T.DynamicDrawUsage);g.setAttribute(name,f);return f
 }
 const update=[att('position',a,3),att('along',b,3),att('strength',v,1)]
 g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix)
 const colors=paints[i],variant=cfg.variant??0
 const mat=new T.ShaderMaterial({
  uniforms:{light:{value:new T.Color(colors[1])},ground:{value:new T.Color(colors[variant])},width:{value:cfg.radius},clock:{value:0},kind:{value:i}},
  transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
  blending:ink||paint||i===4?T.NormalBlending:T.AdditiveBlending,
  vertexShader:`
   attribute vec3 along;
   attribute float strength;
   uniform float clock,width;
   uniform int kind;
   varying vec2 st;
   varying float power;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    vec3 tangent=mat3(modelViewMatrix)*along;
    vec3 crossView=normalize(cross(tangent,eye.xyz)+vec3(.000000001));
    float age=uv.x;
    float w=width*mix(.16,1.,smoothstep(0.,.11,age))*(1.-age*.84)*(.39+.71*strength);
    if(kind==4)w*=.44+.62*abs(cos(clock*4.-age*7.));
    eye.xyz+=crossView*(uv.y*2.-1.)*w;
    st=uv;power=strength*smoothstep(.22,.62,-eye.z);
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
    varying vec2 st;
    varying float power;
    uniform vec3 light,ground;
    uniform int kind;
    uniform float clock;
    void main(){
      float x=st.x,y=abs(st.y-.5)*2.;
      float taper=1.-smoothstep(.43,1.,x);
      float line=1.-smoothstep(.035,.18,y);
      float ridge=.5+.5*cos(st.y*37.+.22*sin(clock*2.-7.*x)+x*3.);
      float fade=(1.-smoothstep(.46,1.,y));
      vec3 c=mix(ground,light,.39*ridge+.61*line);
      float alpha=fade*taper*power;
      if(kind==5||kind==2){
        float strand=sin(173.*st.y+1.4*cos(31.*x)+5.*x)+.7*cos(101.*st.y+3.*x);
        alpha*=.62+.38*smoothstep(-.8,.8,strand);
        alpha*=1.-smoothstep(.4,1.,y+.11*strand);
      }else if(kind==4){
        alpha=taper*(.72+.28*power)*(1.-smoothstep(.85,1.,y));
        c=mix(ground,light,.21*ridge+.74*smoothstep(.78,.94,y));
      }else{
        alpha*=.44+.46*line+.15*ridge;
      }
      gl_FragColor=vec4(c,alpha);
      #include <colorspace_fragment>
    }`
 })
 const mesh=new T.Mesh(g,mat)
 mesh.name='Paint · '+cfg.source;mesh.frustumCulled=false;mesh.renderOrder=6;group.add(mesh)
 const p=V()
 return (time:number,pose:BodyPose)=>{
   const tau=time*1.7+(cfg.age??0)
   mat.uniforms.clock.value=time
   for(let j=0;j<=NS;j++){
     const t=j/NS,local=pose.phase-span*t
     const power=track.point(local,p)
     p.y+=cfg.sag*t*t+.044*t*sin(5*t+tau)
     p.x+=t*t*.11*cos(6*t+tau)
     p.z+=.037*t*sin(10*t+tau*1.15)
     p.toArray(a,j*6);p.toArray(a,j*6+3)
     v[j*2]=v[j*2+1]=power
   }
   for(let j=0;j<=NS;j++){
     const lo=Math.max(0,j-1)*6,hi=Math.min(NS,j+1)*6
     p.set(a[lo]-a[hi],a[lo+1]-a[hi+1],a[lo+2]-a[hi+2])
     if(p.lengthSq()<1e-9)p.set(.0003,.001,.0001)
     p.toArray(b,j*6);p.toArray(b,j*6+3)
   }
   for(const attr of update)attr.needsUpdate=true
 }
}
function sparks(group:T.Group,i:number,mode:Trace,life:number){
 const path=new Path(i,mode),N=i===4?72:46
 const rand=seed(505+39*i)
 const samples=Array.from({length:N},()=>[rand(),rand()*2*PI,rand()*.35+.03,rand()*.0056+.0027])
 const palette=paints[i]
 // Silk and pigment in front of the lens should glint, never turn into
 // large flat polygons as the palm reaches the observer's near plane.
 const dust=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false})
 dust.onBeforeCompile=sh=>{
   sh.vertexShader='varying float flake;\n'+sh.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\nflake=smoothstep(.28,.76,-mvPosition.z)*(.42+.56*abs(dot(normal,normalize(vec3(.79,.76,.25)))));')
   sh.fragmentShader='varying float flake;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',
    'diffuseColor.a*=flake; outgoingLight*=.62+.54*flake;\n#include <opaque_fragment>')
 }
 const sparks=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),dust,N)
 sparks.name='Fragments • '+mode;sparks.frustumCulled=false
 sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 for(let j=0;j<N;j++)sparks.setColorAt(j,new T.Color(palette[j%3]))
 group.add(sparks)
 const p=V()
 return (time:number,pose:BodyPose)=>{
  for(let j=0;j<N;j++){
   const [birth,phi,w,r]=samples[j]
   const age=(time/life+birth)%1
   const power=path.point(pose.phase-age*life/score(i).duration,p)
   const k=Math.floor(time/life+birth)
   const v=phi+sin(k*21.19+j)*.97
   const lift=age*w
   look.position.set(p.x+cos(v)*lift,p.y+age*(i===5?-.02:.21)-age*age*.27,p.z+sin(v)*lift)
   look.rotation.set(phi,-v,.6*time+v)
   const sz=(1-age)*r*power*1.85
   look.scale.set(sz,sz*(1.1+2*w),sz);look.updateMatrix()
   sparks.setMatrixAt(j,look.matrix)
  }
  sparks.instanceMatrix.needsUpdate=true
 }
}

export function gestures(i:number,parent:T.Group){
 const group=new T.Group()
 group.name='Choreography · '+score(i).title
 parent.add(group)
 const ticks:ActorUpdate[]=[]
 if(hasBrush(i)){
  const [life,radius,sag]=i===5?[1.68,.069,-.12]:i===2?[1.34,.039,.19]:i===1?[1.8,.034,.20]:i===10?[1.53,.024,.035]:[.97,.024,.17]
  ticks.push(stroke(group,i,{source:'brush',life,radius,sag}),sparks(group,i,'brush',life+.13))
  if(i===10||i===1)ticks.push(stroke(group,i,{source:'brush',life:life*.85,radius:radius*.39,sag:-.19,age:2,variant:2}))
 }
 if(i===4){
  ticks.push(stroke(group,i,{source:'right',life:1.47,radius:.055,sag:-.52,age:.81}),
             stroke(group,i,{source:'left',life:1.18,radius:.037,sag:-.39,variant:1}),
             sparks(group,i,'left',1.46))
 }
 return (t:number,p:BodyPose)=>{for(const tick of ticks)tick(t,p)}
}
