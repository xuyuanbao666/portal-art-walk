import * as T from 'three'
import type {BodyPose} from './rig'
import {Dancer,score} from './repertoire'
import {NIB} from './rig'
const {sin,cos,PI,max,abs}=Math
const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
type Point=[number,number,number]
class Fold {
 xyz:number[]=[]
 colors:number[]=[]
 tri(tint:number,a:Point,b:Point,c:Point){
  const rgb=new T.Color(tint)
  for(const pt of [a,b,c]){this.xyz.push(...pt);this.colors.push(...rgb.toArray())}
 }
 final(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
  g.computeVertexNormals()
  return g
 }
}
// The crease down the middle and the black tips distinguish a red-crowned
// crane viewed at distance from the ground-level ink stroke.
function inkBird(){
 const bird=new Fold(),wing=new Fold()
 const a:Point=[-.57,.07,0],b:Point=[.2,.08,0],c:Point=[-.095,-.113,0]
 for(const side of [-1,1]){
  const l:Point=[0,.01,side*.102]
  bird.tri(0x152020,a,b,l);bird.tri(0x303939,b,c,l);bird.tri(0x192629,l,c,a)
  bird.tri(0x35403e,a,l,[-.82,.081,side*.067])
  bird.tri(0x152121,a,c,[-1,-.037,side*.037])
  bird.tri(0x151d1f,l,[.665,.154,side*.026],[.705,.12,side*.04])
  bird.tri(0x182121,b,l,[.667,.157,side*.024])
  bird.tri(0xb12321,[.59,.161,0],[.706,.117,side*.052],[.767,.159,0])
  bird.tri(0x172527,[.666,.156,0],[.706,.118,side*.047],[1.05,.097,0])
 }
 const root:Point=[.12,.04,0],base:Point=[-.26,0,0]
 const ridge:Point=[.119,.14,.59]
 wing.tri(0xf4e7cb,root,base,ridge)
 wing.tri(0x9a9d89,root,ridge,[.23,.143,.42])
 for(let j=0;j<8;j++){
   const f=j/8
   const p:Point=[.238-.39*f,.151-.09*f,.47-.13*f]
   const t:Point=[.17-.66*f,.28-.045*sin(f*2),1.093-.58*f]
   const q:Point=[p[0]-.13,p[1],p[2]-.07]
   wing.tri(j%2?0xede7d9:0xc0beb0,p,q,base)
   wing.tri(j%2?0x2b3533:0x142020,p,t,q)
 }
 return {body:bird.final(),wing:wing.final()}
}
export function inkFlight(parent:T.Group){
 const model=inkBird(),m=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),n=5
 const birds=new T.InstancedMesh(model.body,m,n),wings=new T.InstancedMesh(model.wing,m,n*2)
 const frame=new T.Object3D(),pin=new T.Object3D()
 const pose=score(5),sampler=new Dancer(5)
 const starts=Array.from({length:n},(_,i)=>{
  const time=pose.duration*(.247+.076*i)
  return NIB.clone().applyMatrix4(sampler.sample(time).skin[8])
 })
 birds.frustumCulled=wings.frustumCulled=false
 birds.name='墨中生鹤'
 parent.add(birds,wings)
 return (t:number,p:BodyPose)=>{
   for(let j=0;j<n;j++){
    const u=(p.phase-.247-.076*j+1)%1
    const amp=smooth(u,0,.052)*(1-smooth(u,.48,.73))
    const cond=j%2?-1:1
    const r=smooth(u,.0,.77)
    const scale=amp*(.132+.033*cos(j))
    frame.position.copy(starts[j])
    frame.position.x+=cond*(1.47*sin(r*4.17)+.42*r)
    frame.position.z-=5*r
    frame.position.y+=r*(1.24+.817*cos(j*4))+sin(r*PI)*.49
    frame.rotation.set(.16*cos(t+j),Math.atan2(5,cond*(1.47*4.17*cos(r*4.17)+.42)),.28*sin(3*r+j)+.18)
    frame.scale.setScalar(scale);frame.updateMatrix()
    birds.setMatrixAt(j,frame.matrix)
    for(let side=0;side<2;side++){
     const k=side===0?1:-1
     pin.position.set(0,0,0)
     pin.rotation.set(-k*(.64*cos(u*pose.duration*8+j*.27)+.12),0,0)
     pin.scale.set(1,1,k)
     pin.updateMatrix()
     pin.matrix.premultiply(frame.matrix);wings.setMatrixAt(2*j+side,pin.matrix)
    }
   }
   birds.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true
 }
}
function koi(){
 const fish=new Fold()
 const bands=[[-.56,.041],[-.42,.083],[-.21,.147],[.03,.19],[.24,.174],[.38,.136],[.49,.055],[.511,.002]]
 const point=(i:number,j:number):Point=>{
  const [x,r]=bands[i],u=j*PI/7
  return [x,r*sin(u),r*.79*cos(u)]
 }
 for(let i=0;i<bands.length-1;i++)for(let j=0;j<14;j++){
   const f=sin(j*1.61+7*i)+cos(i*4.15+j*2.7)
   const color=i===0||f<-.65?0x17343f:f<.34?0xffeed4:i===3?0xeb9b53:0xe94d32
   const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1)
   fish.tri(color,a,b,c);fish.tri(color,a,c,d)
 }
 for(const side of [-1,1]){
   const x=side*.113
   fish.tri(0x1a1c24,[.321,.057,x],[.369,.057,x],[.356,.092,x])
   fish.tri(0xffffff,[.326,.059,x+.001*side],[.342,.06,x+.001*side],[.339,.078,x+.001*side])
   fish.tri(0xe84923,[.247,.06,x],[.041,-.051,side*.13],[-.16,-.23,side*.246])
   fish.tri(0xffb975,[.247,.06,x],[.194,.1,x],[-.16,-.23,side*.246])
   fish.tri(0xcd4d2a,[-.56,.032,0],[-.89,side*.245,.025],[-.747,.004,.02])
   fish.tri(0xf1a350,[-.56,-.032,0],[-.86,side*.17,.018],[-.747,.004,.02])
 }
 fish.tri(0x203446,[-.35,.04,0],[.03,.266,.006],[.18,.125,0])
 return fish.final()
}
export function tide(parent:T.Group){
 const n=4,mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 const fish=new T.InstancedMesh(koi(),mat,n);fish.frustumCulled=false
 const clock={value:0}
 mat.onBeforeCompile=sh=>{
  sh.uniforms.time=clock
  sh.vertexShader='uniform float time;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   transformed.z+=.124*sin(position.x*5.+time*7.7+float(gl_InstanceID)*1.35)*(.39-position.x);
  `)
 }
 const paper=new T.Group()
 paper.add(fish);parent.add(paper);paper.name='洄游 · 浪花'
 const dot=new T.InstancedMesh(new T.IcosahedronGeometry(.016,0),new T.MeshBasicMaterial({color:0xfff7df}),72)
 dot.frustumCulled=false;paper.add(dot)
 const mover=new T.Object3D()
 return (t:number,p:BodyPose)=>{
   clock.value=t
   for(let j=0;j<n;j++){
    const side=j%2?1:-1
    const z=(p.phase*2+.12-.132*(j>>1)+.026*side+1)%1
    const s=smooth(z,.0,.92)
    const hand=side>0?p.p.leftHand:p.p.rightHand
    const amp=smooth(z,0,.18)*(1-smooth(z,.78,.94))
    const a=s*PI,outrigger=-1.13+.66*sin(a)+1.76*s
    mover.position.set(outrigger*side, .065+(1.39+.22*(j>>1))*sin(a),.86*cos(a)+.69+.057*j)
    mover.position.lerp(hand,.2*amp)
    mover.rotation.set(.16*sin(t+3*j),side===1?.42:PI-.27,Math.atan2(4.12*cos(a),2.8))
    mover.scale.setScalar((.19+.056*(j>>1))*amp);mover.updateMatrix()
    fish.setMatrixAt(j,mover.matrix)
    const landing=mover.position.x,source=mover.position.z
    for(let k=0;k<18;k++){
     const phase=(t*1.77+.271*k)%1
     mover.position.set(landing+side*phase*.33*cos(5*k),.034+.325*max(0,sin(PI*phase)),source+.127*sin(k*7+phase))
     mover.scale.setScalar((.5+abs(cos(k*61)))*(1-phase)*(1-smooth(abs(sin(a)),.03,.56))*amp)
     mover.updateMatrix();dot.setMatrixAt(j*18+k,mover.matrix)
    }
   }
   fish.instanceMatrix.needsUpdate=dot.instanceMatrix.needsUpdate=true
 }
}
