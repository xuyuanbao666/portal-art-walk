import * as T from 'three'
import {portraitEnv} from '../visage'
export const {PI,sin,cos,sqrt,max,min,pow,abs,exp,atan2}=Math,TAU=2*PI
export type P=[number,number,number]
export type Hue=number|T.Color
export type Tick=(t:number,c:T.Camera)=>void
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const color=(c:Hue,gain=1)=>new T.Color(c).multiplyScalar(gain)
export const rng=(seed:number)=>(a=0,b=1)=>a+(b-a)*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
export const pt=(x:number,y:number,z:number):P=>[x,y,z]
export const add=(p:P,x:number,y:number,z:number):P=>[p[0]+x,p[1]+y,p[2]+z]
export const polar=(p:P,theta:number,r:number,dy=0)=>add(p,r*cos(theta),dy,r*sin(theta))
export const mix=(a:Hue,b:Hue,k:number)=>color(a).lerp(color(b),k)
const point=V(),normal=V(),up=V(0,1,0),horizontal=V()
const ball=new T.SphereGeometry(1,10,7),small=new T.SphereGeometry(1,6,4),box=new T.BoxGeometry(1,1,1)
const q=new T.Quaternion(),euler=new T.Euler(),scale=V(),matrix=new T.Matrix4(),normals=new T.Matrix3()
const stampColor=new T.Color()
const hoard=new Map<string,T.BufferGeometry>()
const ring=(s:number,r:number)=>{
 const key=s+' '+r
 if(!hoard.has(key))hoard.set(key,new T.TorusGeometry(1,r,6,s))
 return hoard.get(key)!
}
const cylinders=new Map<string,T.CylinderGeometry>()
const section=(k:number,n:number)=>{
 const key=k+' '+n
 if(!cylinders.has(key))cylinders.set(key,new T.CylinderGeometry(k,1,1,n))
 return cylinders.get(key)!
}
type Surface='matte'|'gold'|'flat'|'copper'|'ceramic'|'glass'|'wax'
const materials=new Map<string,T.Material>()
function material(type:Surface){
 if(!materials.has(type)){
   const opts={vertexColors:true,side:T.DoubleSide}
   const m=type==='flat'?new T.MeshBasicMaterial(opts):type==='glass'?new T.MeshBasicMaterial({...opts,transparent:true,opacity:.64,depthWrite:false,forceSinglePass:true}):
      type==='matte'?new T.MeshLambertMaterial(opts):new T.MeshStandardMaterial({...opts,
        roughness:type==='gold'?.277:type==='copper'?.398:type==='wax'?.56:.217,
        metalness:type==='gold'?.71:type==='copper'?.449:.038,
        envMap:portraitEnv(),envMapIntensity:type==='gold'?1.06:type==='wax'?.151:.495})
   m.name='Portal · '+type
   materials.set(type,m)
 }
 return materials.get(type)!
}
// Small objects sharing a surface are stamped into a single vertex stream.
// Faceted panels and smooth lathed work keep their own authored normals.
export class Inlay {
 private positions:number[]=[]
 private axes:number[]=[]
 private colours:number[]=[]
 private faces:number[]=[]
 get count(){return this.positions.length/3}
 put(g:T.BufferGeometry,p:P,c:Hue,size:P=[1,1,1],a:P|T.Quaternion=[0,0,0]){
   const offset=this.count
   matrix.compose(point.fromArray(p),Array.isArray(a)?q.setFromEuler(euler.set(...a,'YXZ')):a,scale.fromArray(size))
   normals.getNormalMatrix(matrix)
   const pos=g.attributes.position,n=g.attributes.normal
   stampColor.set(c)
   for(let j=0;j<pos.count;j++){
     point.fromBufferAttribute(pos,j).applyMatrix4(matrix)
     normal.fromBufferAttribute(n,j).applyMatrix3(normals).normalize()
     this.positions.push(point.x,point.y,point.z);this.axes.push(normal.x,normal.y,normal.z)
     this.colours.push(stampColor.r,stampColor.g,stampColor.b)
   }
   for(let k=0;k<(g.index?.count??pos.count);k++)this.faces.push(offset+(g.index?.getX(k)??k))
 }
 bead(p:P,r:number|P,c:Hue,rot:P=[0,0,0],low=false){
   this.put(low?small:ball,p,c,typeof r==='number'?[r,r,r]:r,rot)
 }
 box(p:P,size:P,c:Hue,rot:P=[0,0,0]){this.put(box,p,c,size,rot)}
 rod(a:P,b:P,r:number,c:Hue,n=8,r2=r){
   const d=normal.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
   const h=d.length()
   if(h<1e-6||r<=0)return
   const rot=q.setFromUnitVectors(up,d.normalize())
   this.put(section(r2/r,n),[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5],c,[r,h,r],rot)
 }
 disk(p:P,r:number,h:number,c:Hue,n=32,top=r){this.rod(add(p,0,-h*.5,0),add(p,0,h*.5,0),r,c,n,top)}
 hoop(p:P,r:number,w:number,c:Hue,rot:P=[PI/2,0,0],n=46){
   this.put(ring(n,Math.round(w/r*1000)/1000),p,c,[r,r,r],rot)
 }
 thread(nodes:P[],r:number,c:Hue,n=20,round=5){
   const curve=new T.CatmullRomCurve3(nodes.map(x=>V(...x)))
   const tube=new T.TubeGeometry(curve,n,r,round,false)
   this.put(tube,[0,0,0],c);tube.dispose()
 }
 surface(n:number,m:number,sample:(u:number,v:number)=>[P,Hue]){
   const begin=this.count,cols=n+1
   const points:T.Vector3[]=[]
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [p,c]=sample(i/n,j/m)
      stampColor.set(c)
      points.push(V(...p))
      this.positions.push(...p)
      this.colours.push(stampColor.r,stampColor.g,stampColor.b)
      if(i&&j){const k=begin+j*cols+i;this.faces.push(k-cols-1,k-cols,k,k-cols-1,k,k-1)}
   }
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const a=j*cols+i
     horizontal.subVectors(points[a+(i<n?1:0)],points[a-(i>0?1:0)])
     normal.subVectors(points[a+(j<m?cols:0)],points[a-(j>0?cols:0)])
     normal.crossVectors(horizontal,normal).normalize()
     this.axes.push(normal.x,normal.y,normal.z)
   }
 }
 mount(parent:T.Object3D,type:Surface,name:string){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(this.axes,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.colours,3))
   g.setIndex(this.faces);g.computeBoundingSphere()
   const obj=new T.Mesh(g,material(type))
   obj.name=name;parent.add(obj)
   return obj
 }
}
export type Ink=CanvasRenderingContext2D
export function oval(g:Ink,x:number,z:number,w:number,h:number,angle:number,colour:string,opacity=1,soft=.1){
 g.save();g.translate(x,z);g.rotate(angle);g.scale(w,h)
 g.globalAlpha*=opacity
 const p=g.createRadialGradient(0,0,0,0,0,1)
 p.addColorStop(0,colour+'ff');p.addColorStop(soft,colour+'c8');p.addColorStop(1,colour+'00')
 g.fillStyle=p;g.fillRect(-1,-1,2,2);g.restore()
}
// Scene-specific bounced light, penumbrae and jewel colours on walkable floors.
export class LightPrint {
 map=document.createElement('canvas')
 paper:Ink
 constructor(public half=8,public deep=10){
   this.map.width=1024;this.map.height=1024
   const g=this.paper=this.map.getContext('2d')!
   g.translate(512,512);g.scale(512/half,512/deep)
 }
 mount(parent:T.Object3D,drift=0,brightness=1,y=.015){
   const tex=new T.CanvasTexture(this.map)
   tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
   const mat=new T.ShaderMaterial({
     uniforms:{sheet:{value:tex},clock:{value:0},flutter:{value:drift},exposure:{value:brightness}},
     transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
     vertexShader:`varying vec2 st; void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
     fragmentShader:`
       varying vec2 st;
       uniform float clock,flutter,exposure;
       uniform sampler2D sheet;
       void main(){
         vec2 swirl=sin(st.yx*19.25+clock*vec2(1.03,.847))+cos(st*31.-.64*clock);
         vec2 p=st+.0016*flutter*swirl;
         vec4 ink=texture2D(sheet,p);
         vec2 cut=smoothstep(vec2(.0),vec2(.065),.5-abs(st-.5));
         ink.a*=cut.x*cut.y;
         if(ink.a<.004)discard;
         gl_FragColor=vec4(ink.rgb*exposure,ink.a);
         #include <colorspace_fragment>
       }`
   })
   const panel=new T.Mesh(new T.PlaneGeometry(this.half*2,this.deep*2).rotateX(-PI/2),mat)
   panel.name='Borrowed light · floor';panel.position.y=y;panel.renderOrder=0;parent.add(panel)
   return (t:number)=>{mat.uniforms.clock.value=t}
 }
}
export function halo(parent:T.Object3D,centres:[P,number,Hue,number][],power=.8){
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1) as unknown as T.InstancedBufferGeometry)
 const rows=centres.length
 g.instanceCount=rows
 g.setAttribute('lamp',new T.InstancedBufferAttribute(new Float32Array(centres.flatMap(([p,r])=>[...p,r])),4))
 g.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(centres.flatMap(([,_,c,n])=>[...color(c).toArray(),n])),4))
 const m=new T.ShaderMaterial({
  uniforms:{clock:{value:0},strength:{value:power}},
  blending:T.AdditiveBlending,depthWrite:false,transparent:true,
  vertexShader:`attribute vec4 lamp,tint; varying vec2 shape;varying vec4 hue;
   uniform float clock;
   void main(){
    vec4 p=modelViewMatrix*vec4(lamp.xyz,1.);
    shape=uv*2.-1.;hue=tint;
    hue.a*=smoothstep(.04,.51,-p.z)*(.92+.08*cos(clock*1.37+lamp.x*5.521));
    p.xy+=position.xy*lamp.w;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying vec2 shape;varying vec4 hue; uniform float strength;
   void main(){
    float r=dot(shape,shape);
    float opacity=(.20*exp(-5.*r)+.64*exp(-37.*r)+.83*exp(-170.*r))*(1.-smoothstep(.47,1.,r));
    gl_FragColor=vec4(hue.rgb,opacity*hue.a*strength);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(g,m);mesh.name='Light · aureoles';mesh.frustumCulled=false;mesh.renderOrder=4
 parent.add(mesh)
 return (t:number)=>m.uniforms.clock.value=t
}
export class Workshop{
 group=new T.Group()
 paints=new Inlay()
 metal=new Inlay()
 lights=new Inlay()
 floor:LightPrint
 ticks:Tick[]=[]
 lamps:[P,number,Hue,number][]=[]
 random:ReturnType<typeof rng>
 constructor(public i:number,public scene:T.Scene,half:number,deep:number){
  this.random=rng(0x500701+101*i)
  this.floor=new LightPrint(half,deep)
  this.group.name='Fifth edition · '+i
  scene.add(this.group);scene.userData.workshop=this.group
 }
 block(x:number,z:number,w:number,h=w){
  const list=this.scene.userData.blocks??(this.scene.userData.blocks=[])
  list.push([x,z,w,h])
 }
 finish(title:string,d=0,brightness=1,y=.013){
    this.group.name=title
    if(this.paints.count)this.paints.mount(this.group,'matte','Ceramics')
    if(this.metal.count)this.metal.mount(this.group,'gold','Gilt details')
    if(this.lights.count)this.lights.mount(this.group,'flat','Luminous pigment')
    if(this.lamps.length)this.ticks.push(halo(this.group,this.lamps))
    this.ticks.push(this.floor.mount(this.group,d,brightness,y))
    const animate=(t:number,c:T.Camera)=>{for(const f of this.ticks)f(t,c)}
    return animate
 }
}
