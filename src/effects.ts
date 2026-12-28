import * as T from 'three'
import {Door,forward} from './door'
import {Batch} from './batch'
import {Dancer,score} from './repertoire'
import {NIB} from './rig'
import {positionOfPainter} from './travel'
const {cos,sin,PI}=Math
// A shared path is evaluated once in entry space and once in exit space.
// Per-fragment clipping enables half-painted wings at the threshold.
function wing(upper:boolean){
  const s=new T.Shape();s.moveTo(0,0)
  if(upper){
    s.bezierCurveTo(.19,.29,.81,1.18,1.08,1.04)
    s.bezierCurveTo(1.17,.93,1.03,.29,.9,.19)
    s.bezierCurveTo(.76,.08,.45,.054,0,0)
  }else{
    s.bezierCurveTo(.36,.1,.99,.29,.91,-.05)
    s.bezierCurveTo(.87,-.33,.56,-.76,.29,-.63)
    s.bezierCurveTo(.1,-.59,0,-.37,0,0)
  }
  return new T.ShapeGeometry(s,22).rotateX(-PI*.5)
}
const upper=wing(true),lower=wing(false)
function flutter(s:T.Scene,painted:boolean){
  const g=new T.Group();s.add(g)
  g.name='Butterfly · first stroke'
  s.userData.butterfly=g
  const hinge=[new T.Group(),new T.Group()]
  const m=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{z0:{value:painted?5:-3.35},signZ:{value:painted?-1:1}},
    vertexShader:`
     varying vec3 p;varying vec3 local;
     void main(){
       local=position;p=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
    fragmentShader:`
     varying vec3 p;varying vec3 local;
     uniform float z0,signZ;
     void main(){
       if((p.z-z0)*signZ<0.)discard;
       vec2 q=vec2(local.x,-local.z);
       float a=atan(q.y,q.x);
       float r=length(q);
       float vein=smoothstep(.02,.10,abs(sin(13.*a-.65*r)));
       float edge=.78+.55*max(0.,a)-.04*sin(26.*a);
       float mask=smoothstep(.15,.38,r)*(1.-smoothstep(edge-.03,edge+.064,r));
       vec3 c=mix(vec3(.044,.009,.019),mix(vec3(.77,.006,.009),vec3(1.,.205,.013),mask),mask*vein);
       if(signZ<0.)c=mix(vec3(.07,.006,.06),vec3(1.,.35,.025),floor(3.6*mask*vein)/3.);
       c+=vec3(1.,.83,.49)*(1.-smoothstep(.016,.055,length(vec2((r-edge)*1.2,sin(13.*a)*.1))));
       if(local.y!=0. && r<.28)c=vec3(.046,.018,.008);
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`
  })
  for(const [i,h] of hinge.entries()){
    h.scale.x=i?1:-1;h.add(new T.Mesh(upper,m),new T.Mesh(lower,m));g.add(h)
  }
  const body=new Batch()
  body.put(new T.SphereGeometry(.067,12,10).scale(1,1,5),m)
  for(const k of [-1,1])body.put(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0,0,-.18),new T.Vector3(k*.13,.09,-.45),new T.Vector3(k*.22,.1,-.48)]),9,.011,5,false),m)
  body.flush(g)
  const painter=new Dancer(0),track=score(0)
  const origin=new T.Vector3(),pos=new T.Vector3()
  const [x,z]=positionOfPainter(0)
  const start=new T.Matrix4().makeRotationY(.55).setPosition(x,0,z)
  const landing=new T.Vector3(-.44,1.36,-5.92)
  const midA=new T.Vector3(-.55,2.15,-1.79),midB=new T.Vector3(.93,1.99,-4.65)
  // The flight starts and ends at the exact animated tip. Both sides
  // of the portal evaluate the same 3-D trajectory in atrium coordinates.
  return (t:number)=>{
    const seconds=t+track.start*track.duration
    const f=(seconds/track.duration+10)%1
    const phase=(f-.15)*2*PI,travel=.5-.5*cos(phase)
    const pose=painter.sample(seconds)
    origin.copy(NIB).applyMatrix4(pose.skin[8]).applyMatrix4(start)
    const a=1-travel
    pos.copy(origin).multiplyScalar(a*a*a)
      .addScaledVector(midA,3*a*a*travel).addScaledVector(midB,3*a*travel*travel)
      .addScaledVector(landing,travel**3)
    pos.x+=.58*sin(phase*3.)*travel
    pos.y+=.28*cos(phase*4)*travel+.071*sin(phase*12)*Math.min(1,travel*9)
    if(painted)pos.applyMatrix4(forward[0].to)
    g.position.copy(pos)
    g.rotation.set(.37+sin(phase*3)*.27,.53*cos(phase*2.)+PI*(.5-.5*Math.tanh(6*sin(phase))),.25*sin(phase*6.))
    g.scale.setScalar(.051+.061*T.MathUtils.smoothstep(travel,.01,.41))
    for(const h of hinge)h.rotation.z=h.scale.x*(.33+.77*sin(31*t+2.2*sin(8*t)))
  }
}
function drift(s:T.Scene,d:Door,ink:boolean){
  const count=ink?22:58,arr=new Float32Array(count*3)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(arr,3))
  const cv=document.createElement('canvas');cv.width=cv.height=64
  const ctx=cv.getContext('2d')!,gradient=ctx.createRadialGradient(32,32,0,32,32,32)
  gradient.addColorStop(0,'#fff');gradient.addColorStop(.28,ink?'#ffffffba':'#ffffff66');gradient.addColorStop(1,'#ffffff00')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
  const pts=new T.Points(geo,new T.PointsMaterial({
    map:new T.CanvasTexture(cv),size:ink?1.98:.075,color:ink?0xd1dfdc:0xffbc38,
    transparent:true,blending:ink?T.NormalBlending:T.AdditiveBlending,depthWrite:false,opacity:ink?.123:.91
  }))
  pts.frustumCulled=false;d.group.add(pts)
  const glow=new T.PointLight(ink?0xadecf8:0x5f91ff,ink?1.3:2.3,3.7)
  glow.position.set(0,1.3,.42).applyMatrix4(d.matrix);s.add(glow)
  return(t:number)=>{
    for(let j=0;j<count;j++){
      const a=(j*.618+t*.18)%1
      arr[j*3]=1.27*sin(j*19.+a*.91)
      arr[j*3+1]=ink?.11+.11*sin(j+t*1.4):3.57*((j*.211+t*.057)%1)
      arr[j*3+2]=a*(ink?2.33:1.87)
    }
    geo.attributes.position.needsUpdate=true
  }
}
export function effects(i:number,s:T.Scene,doors:Door[]){
  const tick:((t:number)=>void)[]=[]
  if(i<2)tick.push(flutter(s,i===1))
  if(i===0)for(const d of doors)if([1,5].includes(d.other.i))tick.push(drift(s,d,d.other.i===5))
  if(i===4)tick.push(drift(s,forward[i],true))
  return (t:number)=>tick.forEach(f=>f(t))
}

