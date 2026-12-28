import * as T from 'three'
import {inkFlight,tide} from './flights'
import {reprise} from './camellia'
import {fitSolarDisc} from './tailor4Sun'
import {Batch} from './batch'
import {Dancer,score} from './repertoire'
import {NIB,type BodyPose} from './rig'

const {sin,cos,min,max,PI,pow,sqrt,abs,exp}=Math,TAU=PI*2
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const smooth=T.MathUtils.smoothstep
const stamp=new T.Object3D()
const local=V()
const mBasic=(color:number)=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
function glow(color:number,size:number,scale=.71){
 const cv=document.createElement('canvas');cv.width=cv.height=128
 const ctx=cv.getContext('2d')!,g=ctx.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#ffffff');g.addColorStop(.11,'#ffffffba');g.addColorStop(.36,'#ffffff46');g.addColorStop(1,'#ffffff00')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const mat=new T.SpriteMaterial({map:new T.CanvasTexture(cv),color,opacity:scale,depthWrite:false,transparent:true,blending:T.AdditiveBlending})
 const obj=new T.Sprite(mat);obj.scale.setScalar(size);obj.renderOrder=4;return obj
}
type Animate=(t:number,p:BodyPose)=>void

function starShape(points:number,out:number,inset:number,elongate=1){
 const shape=new T.Shape()
 for(let n=0;n<=points*2;n++){
  const a=n*PI/points,k=n%2?inset:out
  const x=k*sin(a),y=k*cos(a)*elongate
  if(!n)shape.moveTo(x,y);else shape.lineTo(x,y)
 }
 shape.closePath()
 return new T.ShapeGeometry(shape)
}

function stars(parent:T.Group):Animate{
 const tips=[
  [1.16,1.81,-.26],[.85,2.05,-.37],[.688,2.39,-.58],[.325,2.245,-.46],
  [-.17,2.34,-.64],[-.348,2.087,-.48],[-.96,1.94,-.66],[-1.35,2.26,-.79]
 ]
 const count=tips.length
 const flare=new T.InstancedMesh(starShape(4,1,.168,1.48),mBasic(0xffefb6),count)
 const host=new T.Group()
 const halos=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mBasic(0xffc462),count)
 const lines=new T.BufferGeometry(),data=new Float32Array((count+1)*3)
 lines.setAttribute('position',new T.BufferAttribute(data,3))
 const line=new T.Line(lines,new T.LineBasicMaterial({color:0xffeb90,opacity:.76,transparent:true,depthWrite:false}))
 line.frustumCulled=flare.frustumCulled=halos.frustumCulled=false
 const light=glow(0xffbf35,.49)
 host.name='星宿 · 一笔点亮';host.add(halos,flare,line,light);parent.add(host)
 const knot=V()
 return (t,p)=>{
   const tip=local.copy(NIB).applyMatrix4(p.skin[8])
   light.position.copy(tip)
   const span=smooth(p.phase,.14,.52)*(1-smooth(p.phase,.82,.99))
   light.material.opacity=.26+.52*span
   knot.copy(tip);knot.toArray(data,0)
   for(let j=0;j<count;j++){
     const a=tips[j]
     const amount=smooth(span*count-j,-.37,.84)
     const u=t*.86+j
     knot.lerp(local.set(a[0]+.027*cos(u),a[1]+.026*sin(u),a[2]),amount)
     knot.toArray(data,(j+1)*3)
     stamp.position.copy(knot)
     stamp.rotation.set(.057*sin(u),.19*cos(u),.24*sin(u))
     const k=amount*(.049+.021*sin(u*3))
     stamp.scale.setScalar(k);stamp.updateMatrix();flare.setMatrixAt(j,stamp.matrix)
     stamp.scale.setScalar(.28*k);stamp.updateMatrix();halos.setMatrixAt(j,stamp.matrix)
   }
   lines.attributes.position.needsUpdate=true
   line.material.opacity=.13+span*.72
   flare.instanceMatrix.needsUpdate=halos.instanceMatrix.needsUpdate=true
 }
}

// Ringed, ribbed petal patches: each corolla unfolds independently from the
// artist's centre of pressure, not a camera-facing picture of a flower.
function petal(pointed:boolean){
 const geo=new T.PlaneGeometry(1,1,12,15)
 const pos=geo.attributes.position,colors:number[]=[]
 const root=new T.Color(pointed?0xc34678:0x861c38),cream=new T.Color(pointed?0xffeddb:0xffad87)
 for(let k=0;k<pos.count;k++){
  const u=pos.getX(k)*2,v=pos.getY(k)+.5
  const wide=pointed?.303*pow(max(0,sin(PI*v)),.75):.42*pow(max(0,sin(PI*v*.88)),.67)
  const x=u*wide,y=v-.105*u*u*v,z=.18*sin(v*3.7)-.126*abs(u)**1.6*sin(PI*v)+.012*sin(u*22)*v*v
  pos.setXYZ(k,x,y,z)
  colors.push(...root.clone().lerp(cream,.17+.76*v).multiplyScalar(.94+.06*cos(20*u+v)).toArray())
 }
 geo.computeVertexNormals();geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));return geo
}

function waterlilies(parent:T.Group):Animate{
 const count=5,N=18
 const blossom=new T.InstancedMesh(petal(true),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),N*count)
 const cores=new T.InstancedMesh(new T.IcosahedronGeometry(.19,1),mBasic(0xffbd58),count)
 blossom.name='从一根笔触长出的睡莲'
 // At portrait distance a released petal can pass directly across the
 // lens. Fade at the camera, while leaving its world path intact.
 for(const m of [blossom.material,cores.material]){
   m.transparent=true;m.depthWrite=false;m.forceSinglePass=true
   m.customProgramCacheKey=()=> 'lotus-proximity-5'
   m.onBeforeCompile=shader=>{
     shader.vertexShader='varying float petalDepth;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\npetalDepth=-mvPosition.z;')
     shader.fragmentShader='varying float petalDepth;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a*=smoothstep(.15,.575,petalDepth);\n#include <opaque_fragment>')
   }
 }
 const origin=V()
 blossom.frustumCulled=cores.frustumCulled=false
 parent.add(blossom,cores)
 const light=glow(0xffd993,.28)
 parent.add(light)
 const track=score(2),sampler=new Dancer(2)
 const releases=Array.from({length:count},(_,k)=>NIB.clone().applyMatrix4(sampler.sample(track.duration*(.12+k*.135)).skin[8]))
 return (t,p)=>{
   light.position.copy(local.copy(NIB).applyMatrix4(p.skin[8]))
   for(let k=0;k<count;k++){
    const phase=(p.phase+1-.12-k*.135)%1
    const opening=smooth(phase,.008,.188),growth=smooth(phase,0,.098)*(1-smooth(phase,.51,.72))
    origin.copy(releases[k])
    const ease=smooth(phase,0,.77)
    origin.x+=ease*(k%2?1.23:-1.5)
    origin.y+=.107*sin(phase*8.)+ease*(k%2?.517:-.643)
    origin.z+=ease*.56
    const scale=growth*(.076+.038*sin(2.81*k+.3)**2)
    for(let j=0;j<N;j++){
      const ring=Math.floor(j/6),a=j*TAU/6+ring*2.62+t*.26+k
      const openingAngle=(.31+.46*ring)*opening
      stamp.position.copy(origin)
      stamp.rotation.set(.83,0,0)
      stamp.rotateZ(a);stamp.rotateX(.955-openingAngle)
      stamp.scale.setScalar(scale*(.63+.21*ring));stamp.updateMatrix()
      blossom.setMatrixAt(k*N+j,stamp.matrix)
    }
    stamp.position.copy(origin);stamp.rotation.set(0,0,0);stamp.scale.setScalar(scale);stamp.updateMatrix()
    cores.setMatrixAt(k,stamp.matrix)
   }
   blossom.instanceMatrix.needsUpdate=cores.instanceMatrix.needsUpdate=true
 }
}

function compass(parent:T.Group):Animate{
 const arc=new T.Group(),b=new Batch()
 const ochre=mBasic(0xffdd8a),ivory=mBasic(0xfff0bb)
 for(const mat of [ochre,ivory]){
   mat.transparent=true;mat.depthWrite=false;mat.blending=T.AdditiveBlending
 }
 const line=(x:number,y:number,X:number,Y:number,r:number,m:T.Material)=>{
   b.box(m,(x+X)*.5,(y+Y)*.5,0,Math.hypot(X-x,Y-y),r,.005,Math.atan2(Y-y,X-x))
 }
 for(const radius of [.949,.986,.61,.12]){
   b.put(new T.TorusGeometry(radius,.003,4,96),ivory)
 }
 for(let q=0;q<4;q++){
  const k=q*PI/2+PI/4
  const z=jitter(q)
  line(.97*cos(k),.97*sin(k),.97*cos(k+PI/2),.97*sin(k+PI/2),.007,ochre)
  line(.97*cos(k),.97*sin(k),.97*cos(k+PI),.97*sin(k+PI),.002,ochre)
  b.bead(ivory,.98*cos(k),.98*sin(k),.004,.019+z*.003)
 }
 for(let j=0;j<64;j++){
   const a=j*PI/32,k=j%4?.91:.866
   line(k*cos(a),k*sin(a),.935*cos(a),.935*sin(a),j%4?.005:.011,ivory)
 }
 b.flush(arc);arc.position.set(0,1.13,-1.3);arc.name='比例 · 金线透视图'
 parent.add(arc)
 const mark=new T.Mesh(new T.RingGeometry(.977,1,66),ochre)
 mark.rotation.x=-PI/2;parent.add(mark)
 return(t,p)=>{
   const spin=p.phase*2*PI
   arc.rotation.z=.144*sin(spin*2)
   const bloom=sin(2*spin-.54)**2
   arc.scale.setScalar(.92+.17*bloom)
   ochre.opacity=.46+.35*bloom;ivory.opacity=.3+.36*bloom
   const f=p.leftContact>p.rightContact?p.p.leftAnkle:p.p.rightAnkle
   mark.position.set(f.x,.027,f.z)
   mark.scale.setScalar(.108+.116*(.5+.5*cos(t*4.2)))
 }
}
function jitter(n:number){return Math.sin(n*123.71+.43)*.5+.5}

function prismatic(parent:T.Group):Animate{
 const N=18
 const shard=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({roughness:.47,metalness:.22,flatShading:true}),N)
 const wires=new T.InstancedMesh(new T.OctahedronGeometry(1.026),new T.MeshBasicMaterial({wireframe:true,color:0x261b20}),N)
 const palette=[0xf4d597,0xb5462b,0x406777,0xd8a36d,0x251922,0x617679]
 for(let j=0;j<N;j++)shard.setColorAt(j,new T.Color(palette[j%6]))
 shard.frustumCulled=wires.frustumCulled=false
 shard.name='分裂的棱镜';parent.add(shard,wires)
 return(t,p)=>{
  for(let k=0;k<N;k++){
   const j=k>>1,hand=(k&1)?p.p.leftHand:p.p.rightHand
   const height=smooth(hand.y,.96,1.2)
   const phase=t*.72+k*2.4
   const c=sin(phase),d=cos(phase)
   const amount=.16+.39*(1-height)
   stamp.position.copy(hand).add(local.set(c*amount,.218+.294*sin(j*3.1+phase)*height,d*amount+.048))
   const push=(k&1)?1:-1
   stamp.position.x+=push*(1-height)*.21
   stamp.rotation.set(phase*.42,t*.45+j,phase)
   stamp.scale.set(.036+.036*height,.089+.024*c,.015+.03*height)
   stamp.updateMatrix();shard.setMatrixAt(k,stamp.matrix);wires.setMatrixAt(k,stamp.matrix)
  }
  shard.instanceMatrix.needsUpdate=wires.instanceMatrix.needsUpdate=true
 }
}

function sundial(parent:T.Group):Animate{
 const planet=new T.Group()
 const body=new T.SphereGeometry(.144,64,36),rgb:number[]=[]
 const blush=new T.Color(0xff4d29),light=new T.Color(0xffea87)
 for(let i=0;i<body.attributes.position.count;i++){
  rgb.push(...blush.clone().lerp(light,smooth(body.attributes.position.getY(i),-.155,.16)).toArray())
 }
 body.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 const globe=new T.Mesh(body,new T.MeshBasicMaterial({vertexColors:true}))
 const halo=glow(0xfba658,1.04,.62);planet.add(globe,halo)
 const b=new Batch(),day=mBasic(0xfdf0b4),eclipse=mBasic(0x694830)
 b.put(new T.TorusGeometry(.198,.0023,6,84),day)
 b.put(new T.TorusGeometry(.244,.0021,6,84),eclipse)
 for(let k=0;k<40;k++){
  const a=k*PI*.05
  b.box(k%2===0?eclipse:day,.222*sin(a),.222*cos(a),0,.0036,k%5===0?.044:.021,.003,-a)
 }
 const rail=new T.Group()
 b.flush(rail);planet.add(rail)
 const pupil=new T.Mesh(new T.SphereGeometry(.024,24,12),eclipse);planet.add(pupil)
 parent.add(planet);planet.name='日蚀 · 一双手托住的太阳'
 return (t,p)=>{
   planet.position.lerpVectors(p.p.leftHand,p.p.rightHand,.5)
   planet.scale.setScalar(fitSolarDisc(p.phase,planet.position))
   const lift=smooth(planet.position.y,.65,1.93)
   rail.rotation.set(lift*.73+.185,.43*sin(.43*t),lift*PI*1.8+.09*t)
   pupil.position.set(.20*cos(t*.93),.196*sin(t*.93),.071*sin(t*1.3))
   halo.material.opacity=.47+.51*lift
 }
}

function bursts(parent:T.Group):Animate{
 const flat=starShape(12,.207,.117)
 const bursts=new T.InstancedMesh(flat,new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),6)
 const shine=[0x141421,0xff1683,0xfff017]
 for(let j=0;j<6;j++)bursts.setColorAt(j,new T.Color(shine[j%3]))
 bursts.frustumCulled=false;parent.add(bursts)
 const dots=new T.InstancedMesh(new T.CircleGeometry(.026,14),mBasic(0x101022),22)
 dots.frustumCulled=false;parent.add(dots)
 return (t,p)=>{
  for(let k=0;k<2;k++){
    const hand=k?p.p.leftHand:p.p.rightHand
    const u=smooth(hand.y,1.04,1.72)
    const impact=smooth(abs(hand.x),.17,.58)*.45+u*.68
    const x=hand.x+(k?1:-1)*(.21-.06*u)
    const y=hand.y+.17
    for(let j=0;j<3;j++){
     stamp.position.set(x,y,hand.z-.064+.012*j)
     stamp.scale.setScalar((1+.061*cos(t*16))*(1-j*.077)*impact)
     stamp.rotation.set(0,(k?1:-1)*-.16,.5*k+t*.37);stamp.updateMatrix()
     bursts.setMatrixAt(k*3+j,stamp.matrix)
    }
    for(let j=0;j<11;j++){
      const a=t*.34+j*TAU/11
      const r=impact*(.29+.018*sin(j*2.7+t*7))
      stamp.position.set(x+r*cos(a),y+r*sin(a),hand.z+.047*sin(a*3))
      stamp.scale.setScalar(impact*(.47+.3*cos(7*j+t)))
      stamp.updateMatrix();dots.setMatrixAt(k*11+j,stamp.matrix)
    }
  }
  bursts.instanceMatrix.needsUpdate=dots.instanceMatrix.needsUpdate=true
 }
}

function hologram(parent:T.Group):Animate{
 const group=new T.Group()
 const rings=new Batch()
 const hot=mBasic(0xff278a),blue=mBasic(0x48f8ff)
 for(const m of [hot,blue]){m.transparent=true;m.depthWrite=false;m.opacity=.84;m.blending=T.AdditiveBlending}
 for(let j=0;j<4;j++)rings.put(new T.TorusGeometry(.111+j*.012,.002,5,54,1.23*PI),j%2?hot:blue,0,0,0,0,0,j*4.5)
 for(let j=0;j<38;j++){
  const a=TAU*j/38
  rings.box(j%2?blue:hot,.178*sin(a),.178*cos(a),0,.004,j%5?.016:.029,.005,-a)
 }
 const gem=new T.Mesh(new T.IcosahedronGeometry(.089,1),new T.MeshBasicMaterial({color:0x58eaff,wireframe:true,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 rings.flush(group);group.add(gem,glow(0x64d8ff,.57,.63));group.name='悬浮的光标';parent.add(group)
 return (t,p)=>{
   const watch=smooth(p.phase,.49,.619)*(1-smooth(p.phase,.88,.96))
   group.position.copy(NIB).applyMatrix4(p.skin[8])
   group.rotation.set(.174*cos(t),.33*sin(t*.624),t*1.57)
   group.scale.setScalar(.25+watch*.75)
   gem.rotation.set(.48*t,.83*t,.52*t)
 }
}

export function chamberArt(i:number,parent:T.Group):Animate{
 const a=new T.Group();a.name='手势装置 · '+score(i).title
 parent.add(a)
 const fn=i===1?stars:i===2?waterlilies:i===3?compass:i===5?inkFlight:i===6?tide:i===11?reprise:i===7?prismatic:i===8?sundial:i===9?bursts:i===10?hologram:null
 return fn?fn(a):()=>{}
}
