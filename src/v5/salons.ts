import * as T from 'three'
import {springWater} from './spring'
import {Workshop,Inlay,PI,TAU,cos,sin,pt,add,polar,color,mix,oval,V,type P,type Ink} from './workshop'

// A segmented fanlight casts a rose on the floor. The leading, matt glass
// and hot caustics live in world space, including when seen in another door.
function rose(g:Ink,x:number,z:number,angle:number,sx:number,sz:number,alpha:number,glass:string[]){
 g.save();g.translate(x,z);g.rotate(angle);g.scale(sx,sz);g.globalAlpha=alpha
 const grad=g.createRadialGradient(0,0,.04,0,0,1.04)
 grad.addColorStop(0,'#fff1a7f7');grad.addColorStop(.5,'#ffd5a342');grad.addColorStop(1,'#fff4c200')
 g.fillStyle=grad;g.fillRect(-1,-1,2,2)
 for(let j=0;j<12;j++){
   g.save();g.rotate(j*TAU/12)
   const a=g.createLinearGradient(0,.09,0,.79)
   a.addColorStop(0,'#fff6caa4');a.addColorStop(.36,glass[(j+4)%glass.length]);a.addColorStop(1,glass[j%glass.length])
   g.fillStyle=a;g.strokeStyle='#47282846';g.lineWidth=.014
   g.beginPath();g.moveTo(-.015,.118);g.bezierCurveTo(-.096,.39,-.252,.59,0,.808)
   g.bezierCurveTo(.252,.59,.096,.39,.015,.118);g.closePath();g.fill();g.stroke()
   g.strokeStyle='#ffedaf';g.lineWidth=.008;g.stroke()
   g.beginPath();g.arc(0,.547,.064,0,TAU);g.fillStyle=glass[(j+1)%glass.length];g.fill();g.stroke()
   g.beginPath();g.arc(0,.835,.047,0,TAU);g.fillStyle='#fff9d7';g.fill()
   g.rotate(PI/12)
   g.beginPath();g.arc(0,.705,.089,0,TAU);g.fillStyle=glass[(j+2)%glass.length];g.fill();g.stroke()
   g.restore()
 }
 for(const r of [.12,.18,.89,.91]){g.strokeStyle='#ffdfa8';g.lineWidth=r===.89?.019:.008;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()}
 g.restore()
}

function sketchbook(space:Workshop){
 const {paints:wood,metal,lights,random:r}=space
 const b=pt(-3.504,0,-.43)
 space.block(b[0],b[2],.655,.408)
 const p=(x:number,y:number,z:number)=>add(b,x,y,z)
 const walnut=0x603627,brass=0xecbe6d,ink=0x1c3031
 for(const x of [-.53,.53])for(const z of [-.31,.31]){
   wood.rod(p(x,.064,z),p(x,.81,z),.028,walnut,10,.057)
   metal.bead(p(x,.055,z),[.049,.047,.049],brass)
   for(const y of [.1,.21,.68,.73])metal.disk(p(x,y,z),.049,.021,brass,12)
 }
 wood.box(p(0,.74,0),[1.12,.15,.661],walnut)
 wood.box(p(0,.82,0),[1.31,.058,.826],0x814c33)
 metal.box(p(0,.798,0),[1.315,.01,.83],brass)
 wood.box(p(0,.85,0),[1.18,.005,.736],ink)
 for(const sign of [-1,1]){
  wood.box(p(sign*.273,.733,.34),[.512,.11,.029],0x9a5c36)
  metal.bead(p(sign*.273,.736,.366),[.032,.028,.024],brass)
  for(const k of [-1,1])metal.box(p(sign*.273,.733+.04*k,.356),[.472,.003,.004],brass)
  metal.box(p(.577*sign,.854,0),[.004,.003,.717],brass)
 }
 const page=new Inlay()
 for(const side of [-1,1]){
   for(let k=0;k<4;k++){
     page.surface(14,3,(u,v)=>{
       const x=u*.319*side,y=.878+.009*k+.028*sin(PI*u)-.012*u+.008*v*v
       return [p(x+.096,y,-.026+(v-.5)*.447),mix(0xf5e2b7,0xa68252,.133*(3-k)+.14*cos(u*6.31))]
     })
   }
   wood.box(p(.096+.159*side,.861,-.026),[.331,.022,.468],0x681f19)
 }
 // Inked celestial study and a perspective construction directly on the bowed paper.
 const onPage=(x:number,z:number)=>p(.096+x,.909+.028*sin(PI*Math.abs(x)/.319)-.012*Math.abs(x)/.319+.008*(.5+z/.447)**2,z-.026)
 for(const rad of [.036,.071,.082,.094,.114]){
    wood.thread(Array.from({length:26},(_,k)=>onPage(.162+rad*cos(TAU*k/25),rad*sin(TAU*k/25))),.00157,0x53352a,30,3)
 }
 for(let k=0;k<32;k++){
   const a=k*TAU/32
   wood.rod(onPage(.162+.085*cos(a),.085*sin(a)),onPage(.162+.1*cos(a),.1*sin(a)),.00125,0x63342c,3)
   if(k%4===0)wood.thread([onPage(-.274,-.168+.34*k/32),onPage(-.145,.01),onPage(-.035,-.168+.34*k/32)],.00135,0x724e3a,9,3)
   if(k<9)wood.rod(onPage(-.24+k*.019,-.14),onPage(-.24+k*.019,.13),.001,0x61452e,3)
 }
 for(let j=0;j<4;j++){
  const y=.887+j*.071,c=[ink,0x5c2924,0x3a505c,0x884222][j],w=.282+r(0,.057)
  const u=-.399+r(-.02,.02),v=-.085+r(-.02,.02)
  wood.box(p(u,y,v),[w,.061,.39],0xebce9c)
  for(const s of [-1,1])wood.box(p(u,y+.032*s,v),[w+.009,.008,.407],c)
  wood.box(p(u,y,v+.196),[w,.06,.019],c)
  for(const s of [-1,1])for(const l of [.118,.132])metal.box(p(u+s*l,y,v+.207),[.005,.057,.004],brass)
 }
 const pot=p(-.39,1.16,-.057)
 metal.disk(pot,.069,.037,brass)
 wood.disk(add(pot,0,.046,0),.062,.091,0x173139,16,.043)
 metal.hoop(add(pot,0,.094,0),.036,.009,brass)
 for(const s of [-1,1]){
   const c=add(pot,.205*s,.481,s*.174),base=add(pot,0,.035,0)
   metal.rod(base,c,.0025,brass)
   for(let j=0;j<25;j++){
      const t=.26+j*.029
      const width=.044*pow2(sin(PI*(t-.225)/.76))**.42
      for(const side of [-1,1]){
       const o=p(pot[0]-b[0]+.205*s*t,1.209+.435*t,s*t*.174-.057)
       page.rod(o,add(o,width*side,.021+r(.003,.027),-.005),.006,side>0?0xeee3c4:0xb7b7ae,4,.0015)
      }
   }
 }
 page.mount(space.group,'matte','Study · brass and rag paper')
 const g=space.floor.paper
 oval(g,b[0],b[2],1.34,.91,.12,'#211121',.62)
 for(let j=0;j<32;j++){
   const o=p(r(-.71,.64),.012,r(.46,.95))
   lights.bead(o,[.013,.003,.006],r()>.43?brass:0xa55531,[0,r(0,PI),0],true)
 }
}
const pow2=(k:number)=>k*k

export function atrium5(space:Workshop){
 const g=space.floor.paper
 const spectrum=['#f9ce74','#ffedd9','#adccfd','#a4e2d7','#f2d7a5','#deb3da']
 rose(g,.523,1.258,-.614,1.26,2.48,.217,spectrum)
 rose(g,-.548,-7.945,-.599,1.744,2.016,.178,spectrum)
 const {metal,lights,group}=space
 sketchbook(space)
 const r=space.random
 const stone=[0xffefcd,0xffddaa,0xc7b1f3,0x82becc,0xffbb7d,0xfff9c2]
 for(let i=0;i<7;i++){
   const u=.12+i*.219
   for(let k=0;k<6;k++)oval(g,-1.6+u+k*.073,-1.08+u*1.31,.036,.528*i*.36,-.555,spectrum[k],.26)
 }
 // Cut crystal pendants form a physically separate lower fringe to the large orrery.
 const pieces=new Inlay()
 for(let j=0;j<78;j++){
   const a=j*TAU/78,h=r(.19,.77)+.249*cos(a*4)
   const start=pt(3.048*cos(a),5.251,-3.35+3.048*sin(a))
   const end=add(start,0,-h,0)
   metal.rod(start,end,.0034,0xd8a368,5)
   metal.bead(end,.022,0xc8974f,[0,0,0],true)
   pieces.put(new T.OctahedronGeometry(.046,0),add(end,0,-.086,0),stone[j%6],[.79,1.99,.79],[.07,r(0,PI),0])
   if(j%4===0)space.lamps.push([add(end,0,-.076,0),.316,stone[j%6],.68])
 }
 const mobile=pieces.mount(group,'ceramic','Prism · suspension')
 space.ticks.push(t=>{mobile.position.y=.00235*sin(1.15*t)})
 for(const dir of [-1,1])for(let j=-2;j<3;j++){
   const x=dir*6.4,z=4*j+2
   for(const off of [-.85,.85]){
     metal.box([x,.383,z+off],[.118,.031,.047],0xf2bf71)
   }
   oval(g,dir*5.37,z-1.18,.31,2.98,-.78,'#4b3742',.153,.27)
 }
 return space.finish('I · 光谱与星图',.028,1.19,.018)
}

export function florence5(space:Workshop){
 const {metal,group,random:r,floor}=space
 const stone=new Inlay(),shade=new Inlay(),water=new Inlay()
 const p=pt(-1.69,0,-4.26)
 const gold=0xc2934f,cream=0xeac9ab,sand=0xd5a584,edge=0xb27b5b
 space.block(p[0],p[2],1.098,1.098)
 for(const [y,rad,hue,h,n] of [[.057,1.21,sand,.116,16],[.153,1.119,cream,.085,16],[.238,1.012,edge,.102,40],[.394,.966,sand,.235,40],[.504,1.059,cream,.123,48],[.585,1.08,cream,.047,52]]){
   stone.disk(add(p,0,y,0),rad,h,hue,n)
 }
 // Interior water sits above a thin rim so the basin reads from all elevations.

 stone.hoop(add(p,0,.624,0),1.039,.063,cream)
 metal.hoop(add(p,0,.543,0),1.079,.011,gold)
 for(let k=0;k<40;k++){
  const a=k*TAU/40
  stone.bead(polar(p,a,.976,.374),[.034,.132,.074],k%2?sand:cream,[0,-a,0],true)
  if(k%5===0)metal.bead(polar(p,a,1.02,.374),.055,gold)
 }
 for(const [y,h,w,cap,c] of [[.907,.618,.238,.121,sand],[1.265,.147,.219,.604,cream],[1.371,.088,.639,.639,sand],[1.585,.426,.154,.054,edge]]){
   stone.disk(add(p,0,y,0),w,h,c,40,cap)
 }
 for(const y of [.693,.83,1.199,1.358,1.458,1.676]){
   const rad=y===1.358?.628:y<.9?.24:.147
   metal.hoop(add(p,0,y,0),rad,.022,gold)
 }

 stone.hoop(add(p,0,1.417,0),.628,.035,cream)
 metal.bead(add(p,0,1.855,0),.124,gold)
 const arcs:[P,number,number,number][]=[]
 for(let j=0;j<16;j++){
   const a=j*TAU/16
   const tip=polar(p,a,.623,1.43)
   const stream=(u:number)=>add(tip,.254*u*cos(a),.173*u-.987*u*u,.254*u*sin(a))
   water.thread(Array.from({length:10},(_,n)=>stream(n/9)),j%2?.008:.016,0xade7ed,16,4)
   arcs.push([tip,a,.254,1])

   stone.bead(polar(p,a,.438,1.312),[.176,.059,.038],cream,[.08,-a,.36],true)
   if(j%2===0){
     const z=polar(p,a,.052,1.84)
     const spray=(u:number)=>add(z,.391*u*cos(a),1.19*u-1.61*u*u,.391*u*sin(a))
     water.thread(Array.from({length:16},(_,n)=>spray(n/15)),.009,0xe8feff,21,5)
     arcs.push([z,a,.391,2])
   }
 }
 const droplets=new T.InstancedMesh(new T.IcosahedronGeometry(.012,0),new T.MeshBasicMaterial({color:0xe3feff,transparent:true,opacity:.86}),arcs.length*7)
 const obj=new T.Object3D()
 droplets.frustumCulled=false;droplets.name='Fountain · falling beads';group.add(droplets)
 space.ticks.push(t=>{
  for(const [k,[f,a,d,tier]] of arcs.entries())for(let i=0;i<7;i++){
    const u=(t*(tier===2?1.57:2.35)+.381966*k+i/7)%1,offset=.019*sin(k*98.+i*15.79)
    obj.position.set(f[0]+d*u*cos(a)+offset,.0,f[2]+d*u*sin(a)-offset)
    obj.position.y=f[1]+(tier>1?1.19*u-1.61*u*u:.173*u-.987*u*u)+.021*cos(37*u+i)
    obj.scale.set(.62,.94+u*1.36,.62);obj.updateMatrix();droplets.setMatrixAt(k*7+i,obj.matrix)
  }
  droplets.instanceMatrix.needsUpdate=true
 })
 stone.mount(group,'matte','Fontana · travertine')
 springWater(space,p,water.mount(group,'ceramic','Water · glints and ceramic inlay'))
 const g=floor.paper
 oval(g,p[0],p[2],1.69,1.87,0,'#241b22',.81,.63)
 oval(g,p[0]-.64,p[2]+.32,.343,1.73,.97,'#493835',.48)
 for(const side of [-1,1])for(let i=-3;i<=3;i++){
   const z=3.48*i
   oval(g,side*4.4,z+.51,.58,3.69,1.138,'#382b3a',.296,.64)
   oval(g,side*4.7,z+.31,.13,4.1,1.138,'#362f48',.197,.72)
 }
 // Diamond and tricolour stonework surrounding the font.
 for(let i=0;i<36;i++){
   const a=TAU*i/36
   shade.box(polar(p,a,1.526,.013),[.088,.008,.088],i%3===0?0x2a5256:i%3===1?0xffefd6:0x9e4124,[0,-a+PI*.25,0])
 }
 for(const radius of [1.431,1.641])shade.hoop(add(p,0,.012,0),radius,.013,0x57372b)
 shade.mount(group,'ceramic','Marble · opus sectile')
 return space.finish('IV · 折光的泉',.012,.98,.017)
}

export function theatre5(space:Workshop){
 const {metal,paints,lights,random:r,floor}=space
 const g=floor.paper,gold=0xedbb6b,bronze=0x99603f
 const panes=['#ffe7a8','#cf392c','#2457b7','#fdb349','#9f1946','#2c98a9']
 rose(g,-.146,-.43,-.83,1.35,3.04,.27,panes)
 rose(g,1.22,-6.86,-.79,1.15,2.65,.245,panes)
 const points:P[]=[]
 for(const side of [-1,1])for(const z of [-5.7,.03,5.7]){
  const p=pt(side*(side<0?3.86:4.41),0,z)
  if(z===-5.7&&side>0)continue
  space.block(p[0],p[2],.303)
  oval(g,p[0],p[2],.72,.73,0,'#120603',.75)
  oval(g,p[0]-.32*side,p[2],1.43,1.28,.41,'#f57619',.29)
  for(const [y,a,h,c] of [[.046,.268,.094,bronze],[.126,.23,.081,gold],[.181,.188,.063,bronze],[.249,.115,.082,gold],[.873,.043,1.31,bronze],[1.251,.068,.22,gold]])metal.disk(add(p,0,y,0),a,h,c,13)
  for(const y of [.333,.413,.941,1.022,1.317,1.418])metal.bead(add(p,0,y,0),[.088,.049,.088],gold,[0,0,0],true)
  for(let j=0;j<=5;j++){
    const a=j*TAU/5
    const q=j===5?add(p,0,1.796,0):polar(p,a,.369,1.513)
    if(j<5){
      metal.thread([add(p,0,1.246,0),polar(p,a,.121,1.389),polar(p,a,.305,1.34),polar(p,a,.368,1.409),q],.018,gold,14,5)
      for(let k=0;k<4;k++){
       const v=k*.25
       metal.bead(polar(p,a,.159+.15*v,1.382-.037*v),.024,gold,[0,0,0],true)
      }
      lights.bead(add(q,0,-.208,0),[.014,.044,.014],0xeac880,[0,0,0],true)
    }
    metal.disk(q,.061,.054,gold,11,.084)
    metal.hoop(add(q,0,.034,0),.087,.008,bronze,[PI/2,0,0],18)
    const size=r(.119,.282)
    paints.rod(q,add(q,0,size,0),.032,0xffe2a7,11)
    for(let k=0;k<3;k++)paints.bead(add(q,.032*cos(k*2.1),size-.045,.032*sin(k*2.1)),[.006,r(.022,.083),.006],0xeed9b6,[0,0,0],true)
    const wick=add(q,0,size+.024,0)
    points.push(wick);space.lamps.push([add(wick,0,.019,0),.72,0xff9a36,.61])
  }
 }
 const flame=new T.InstancedMesh(new T.SphereGeometry(1,7,7),new T.MeshBasicMaterial({color:0xffe5a1}),points.length)
 flame.frustumCulled=false;space.group.add(flame)
 const spark=new T.Object3D()
 space.ticks.push(t=>{
   for(const [j,p] of points.entries()){
    const ripple=.45*sin(t*9.4+j*15.82)+.31*sin(t*17.3+j*3.74)
    spark.position.fromArray(p);spark.rotation.z=.29*ripple
    spark.scale.set(.012+.002*ripple,.032+.017*ripple,.012)
    spark.updateMatrix();flame.setMatrixAt(j,spark.matrix)
   }
   flame.instanceMatrix.needsUpdate=true
 })
 return space.finish('V · 玫瑰窗下',.089,1.45,.019)
}
