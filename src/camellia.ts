import * as T from 'three'
import {Batch} from './batch'
import {score} from './repertoire'
import {names} from './door'
import type {BodyPose} from './rig'

const {sin,cos,PI,pow}=Math,TWO_PI=2*PI
const palette=[
 0xb92335,0x305ace,0xe27b93,0xb4542f,0xaf1a45,0x28574f,
 0xed7b54,0x416984,0xf49c23,0xe7396f,0x805fc8,0xf7e5c0
]
export class Album {
 order:number[]=[0]
 private known=1
 private started=-1
 born=Array(12).fill(-20) as number[]
 get complete(){return this.known===4095}
 get revealed(){return this.started>=0}
 unfold(t:number){
  return this.started<0?0:T.MathUtils.smootherstep(t-this.started,0,3.6)
 }
 has(i:number){return (this.known&(1<<i))!==0}
 visit(i:number,t:number,cinematic=false){
  const added=!this.has(i)
  if(added){
   this.known|=1<<i
   this.born[this.order.length]=t
   this.order.push(i)
  }
  const unveil=this.complete&&i===0&&!this.revealed
  if(unveil)this.started=t+(cinematic?4.56:0)
  return {added,unveil}
 }
 text(i:number){return names[i][0]+' · '+score(i).title}
 color(i:number){return '#'+palette[i].toString(16).padStart(6,'0')}
}
export const album=new Album()
type Sampler=(time:number,pose:BodyPose)=>void
const xform=new T.Object3D()

// Petals curl around a shared seed. The outer ring inherits the route order
// of the twelve pigments, so a side door changes the final painting.
export function flower(order:number[],paper=false){
 const ringCounts=[12,12,10,8,6]
 const groups=ringCounts.reduce((n,v)=>n+v,0)
 const g=new T.PlaneGeometry(1,1,16,19)
 const pos=g.attributes.position
 for(let i=0;i<pos.count;i++){
   const u=pos.getX(i)*2,v=pos.getY(i)+.5
   const span=.428*pow(sin(v*PI*.898),.68)*(1-.082*cos(v*5))
   const ripple=(.026*sin(14*u+v*4)+.018*cos(20*u-v*6))*v*v*v
   pos.setXYZ(i,u*span,v+.061*sin(4*v)-.114*u*u*v+.018*cos(2*u*PI)*v,
    .23*sin(v*4.15)+.117*v*v+.16*pow(Math.abs(u),2.5)*v+ripple)
 }
 g.computeVertexNormals()
 const m=new T.ShaderMaterial({
   uniforms:{paper:{value:paper?1:0}},
   vertexShader:`
    varying vec2 st; varying vec3 pigment,nn,view;
    void main(){
      mat4 basis=modelViewMatrix*instanceMatrix;
      st=uv;vec4 v=basis*vec4(position,1.);
      nn=normalize(mat3(basis)*normal);view=-v.xyz;pigment=instanceColor;
      gl_Position=projectionMatrix*v;
    }`,
   fragmentShader:`
    varying vec2 st;varying vec3 pigment,nn,view;uniform float paper;
    void main(){
      vec3 n=normalize(nn)*(gl_FrontFacing?1.:-1.);
      vec3 L=normalize(mat3(viewMatrix)*vec3(.43,.75,.49));
      float light=clamp(.53+.44*dot(n,L)+.17*dot(n,normalize(view)),.12,1.12);
      float u=st.x-.5,v=st.y;
      float q=(u+.17*u*sin(v*3.2))*103.+.21*sin(12.*u+v*9.);
      float lines=pow(.5+.5*cos(q),13.)*(1.-smoothstep(.51,2.,fwidth(q)));
      float fleck=fract(52.982*fract(dot(floor(st*1110.),vec2(.06711,.005837))));
      float edge=smoothstep(.883,1.,v);
      float gilding=smoothstep(.986-fleck*.018,.997,v)+smoothstep(.478,.5,abs(u))*.43;
      vec3 blush=mix(vec3(.22,.009,.023),vec3(1.,.095,.109),smoothstep(.075,.97,v));
      vec3 c=mix(blush,pigment,.57+.43*v)*(.36+.97*light);
      c*=.77+.23*v+.057*lines+.08*(fleck-.5);
      c+=vec3(.36,.18,.092)*edge*.52+vec3(1.,.61,.24)*gilding*.78;
      if(paper>.5)c=mix(vec3(.065,.072,.086),vec3(.99,.92,.84),clamp(light+.14*v,.0,1.))+.12*blush;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,side:T.DoubleSide
 })
 const petals=new T.InstancedMesh(g,m,groups);petals.frustumCulled=false
 petals.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const center=new T.Group(),b=new Batch()
 const gold=new T.MeshBasicMaterial({color:0xffc553}),sun=new T.MeshBasicMaterial({color:0xfff4b4})
 for(let j=0;j<63;j++){
  const a=j*2.39996,d=.122*Math.sqrt(j/63)
  const x=d*cos(a),y=d*sin(a),z=.57+.041*cos(6*a)
  b.put(new T.CylinderGeometry(.0037,.002,.157,4),gold,x,y,z-.078,PI/2,0,0)
  b.bead(j%3===0?sun:gold,x,y,z,.012)
 }
 b.flush(center)
 const group=new T.Group();group.name='第十三幅画 · 十二色山茶'
 group.add(center,petals)
 const tint=new T.Color(),red=new T.Color(0xf32a38)
 let previous=-1
 function update(t:number,opened:number){
  const recolor=previous!==order.length
  let id=0
  for(let ring=0;ring<ringCounts.length;ring++){
    const n=ringCounts[ring]
    for(let j=0;j<n;j++){
      const a=2*PI*j/n+ring*2.4
      const grown=T.MathUtils.smoothstep(opened,ring*.067,.72+.065*ring)
      const radius=(.028+.154*grown)*(1-.076*ring)
      xform.position.set(-radius*sin(a),radius*cos(a),ring*.057)
      xform.rotation.set(0,0,a)
      xform.rotateX(1.375-(1.29-.285*ring)*grown+.09*sin(j*5.1+ring)+.027*sin(.95*t+a))
      const size=(.882-ring*.104)*(.951+.078*sin(6.7*j+ring))
      xform.scale.set(size*(.99+.018*ring),size,size);xform.updateMatrix()
      petals.setMatrixAt(id,xform.matrix)
      if(recolor){
        const room=order[(j+ring*4)%12]
        tint.setHex(room===undefined?0x583741:palette[room]).lerp(red,.031+.197*ring)
        petals.setColorAt(id,tint)
      }
      id++
    }
  }
  previous=order.length
  center.scale.setScalar(.12+.88*T.MathUtils.smoothstep(opened,.41,1))
  if(recolor&&petals.instanceColor)petals.instanceColor.needsUpdate=true
  petals.instanceMatrix.needsUpdate=true
 }
 update(.0,.1)
 return {group,update}
}

function cartouche(size:number,pad:number){
 const c=document.createElement('canvas');c.width=1280;c.height=1024
 const g=c.getContext('2d')!
 let seed=17199
 const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const a=g.createRadialGradient(660,429,30,640,500,791)
 a.addColorStop(0,'#354750');a.addColorStop(.61,'#183139');a.addColorStop(1,'#081a24')
 g.fillStyle=a;g.fillRect(0,0,c.width,c.height)
 for(let k=0;k<19500;k++){
   g.fillStyle=k%2?'#fff6d31c':'#01091047'
   g.fillRect(rng()*1280,rng()*1024,rng()*7+1,.35+rng())
 }
 g.strokeStyle='#e0c18a'
 g.lineWidth=3;g.strokeRect(pad,pad,c.width-2*pad,c.height-2*pad)
 g.lineWidth=1;g.strokeRect(pad+9,pad+9,c.width-2*pad-18,c.height-2*pad-18)
 const circle=(x:number,y:number,r:number)=>{g.beginPath();g.arc(x,y,r,0,TWO_PI);g.stroke()}
 g.lineWidth=1.7
 for(const r of [339,343,366,385])circle(640,460,r)
 for(let j=0;j<144;j++){
   g.save();g.translate(640,460);g.rotate(j*PI/72)
   g.beginPath();g.moveTo(0,350);g.lineTo(0,j%6?357:380);g.stroke()
   if(j%12===0){
    g.fillStyle='#ffeaaf'
    g.beginPath();g.moveTo(0,395);g.lineTo(-6,374);g.lineTo(0,360);g.lineTo(6,374);g.closePath();g.fill()
   }
   g.restore()
 }
 // Gold botanical etching on the margins.
 for(const sign of [-1,1]){
   g.save();g.translate(640,512);g.scale(sign,1)
   for(let j=0;j<2;j++){
    g.save();g.translate(0,j===0?-52:18);g.scale(1,j===0?1:-1)
    g.beginPath();g.moveTo(462,70);g.bezierCurveTo(606,-117,413,-268,261,-376);g.stroke()
    for(let k=0;k<13;k++){
      g.save();const s=k/13
      g.translate(504+21*sin(s*5.8)-176*s*s,18-336*s)
      g.rotate(-1.49-.81*s+(k%2?1:-1)*.89)
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(28,-24,67,0);g.quadraticCurveTo(32,21,0,0);g.stroke()
      g.beginPath();g.moveTo(0,0);g.lineTo(56,0);g.stroke();g.restore()
    }
    g.restore()
   }
   g.restore()
 }
 g.textAlign='center';g.fillStyle='#f1d69a'
 g.font='italic 48px Georgia';g.fillText('Camellia',640,925)
 g.font='23px Georgia';g.fillText('P  O  R  T  A  L    /    X I I I',640,966)
 const tex=new T.CanvasTexture(c);tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
 return new T.Mesh(new T.PlaneGeometry(size,size*.8),new T.MeshBasicMaterial({map:tex}))
}

export const artworkPoint=new T.Vector3(3.262,1.49,-.917)
export function commission(scene:T.Scene){
 const group=new T.Group()
 group.position.copy(artworkPoint);group.rotation.y=-.56
 const plate=cartouche(1.019,28)
 plate.position.set(0,-.055,-.059)
 group.add(plate)
 const rose=flower(album.order)
 group.add(rose.group);rose.group.position.z=-.056
 const bead=new T.SphereGeometry(.012,9,7)
 const pins=new T.InstancedMesh(bead,new T.MeshBasicMaterial(),12)
 const paint=new T.Color()
 pins.frustumCulled=false
 const base=new T.Group()
 base.position.copy(artworkPoint);base.rotation.y=-.56
 base.add(pins)
 scene.add(group,base)
 scene.userData.commission=group
 let last=-1
 return (t:number)=>{
   if(last===t)return
   last=t
   const growth=album.unfold(t)
   group.visible=album.revealed
   for(let k=0;k<12;k++){
     const i=album.order[k]
     const born=i===undefined?0:T.MathUtils.smoothstep(t-album.born[k],.02,.54)
     let a=TWO_PI*k/12
     const fromX=(k-5.5)*.058
     const u=T.MathUtils.smootherstep(growth,0,.48)
     xform.position.set(T.MathUtils.lerp(fromX,.291*sin(a),u),T.MathUtils.lerp(-.481,.291*cos(a),u),-.015)
     xform.scale.setScalar(.58+.58*born)
     xform.rotation.set(0,0,0);xform.updateMatrix()
     pins.setMatrixAt(k,xform.matrix)
     paint.setHex(i===undefined?0x876837:palette[i]).multiplyScalar(i===undefined?.62:1.55)
     pins.setColorAt(k,paint)
   }
   pins.instanceMatrix.needsUpdate=true;pins.instanceColor!.needsUpdate=true
   if(group.visible){
     rose.update(t,growth)
     rose.group.scale.setScalar(.029+.236*T.MathUtils.smoothstep(growth,.02,.82))
     rose.group.rotation.z=(1-growth)*.92+.029*sin(t*.71)
   }
 }
}

export function reprise(parent:T.Group):Sampler{
 const belle=flower(Array.from({length:12},(_,i)=>i),true)
 const out=new T.Group();out.add(belle.group)
 parent.add(out)
 return (t,pose)=>{
   const s=pose.phase
   const v=T.MathUtils.smoothstep(s,.55,.81)*(1.-T.MathUtils.smoothstep(s,.946,1))
   belle.group.position.lerpVectors(pose.p.leftHand,pose.p.rightHand,.5)
   belle.group.position.x+=.21*v
   belle.group.position.z+=.21
   belle.group.position.y+=.06+.13*v
   belle.group.rotation.set(-.3+.2*sin(t*1.23),.28*cos(.62*t),-s*TWO_PI)
   belle.group.scale.setScalar(.013+.144*v)
   belle.update(t,v)
 }
}
