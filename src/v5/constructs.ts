import * as T from 'three'
import {Workshop,Inlay,PI,TAU,cos,sin,sqrt,max,min,pow,abs,exp,atan2,pt,add,polar,color,mix,oval,V,type P} from './workshop'
const black=0x1e1a24,ochre=0xc98a36,brass=0xf8cb63,umber=0x6f341f
const blue=0x276880,ivory=0xffedc2,vermilion=0xd04125
function polygon(shape:Inlay,points:[number,number][],hue:number,front:number,depth=.023){
 const form=new T.Shape(points.map(p=>new T.Vector2(p[0],p[1])))
 const geo=new T.ExtrudeGeometry(form,{depth,bevelEnabled:false})
 shape.put(geo,pt(0,0,front),hue)
 geo.dispose()
}
export function facets5(s:Workshop){
 const g=s.floor.paper,r=s.random
 const keys=[0xc78541,0xecd098,0x275369,0x283c44,0xd8542a,0x3c7f86,0xfce8bc,0x291b1f]
 // Hanging still-life. Counterweights and pierced paper fragments revolve
 // about three different hinges. The rods, shadows and silhouettes share
 // the same dimensions as the folded shapes.
 const frame=pt(-2.39,4.19,-3.81)
 for(const [k,x,y,z] of [[0,.018,.0,.22],[1,-1.59,-.50,2.28],[2,1.27,-.32,-2.14]]){
   const objects=new Inlay(),hinges=new Inlay(),centre=add(frame,x,y,z)
   const a=k===1?.88:k===0?1.67:1.14
   const suspension=add(centre,0,5.68,0)
   s.metal.rod(centre,suspension,.007,ochre,6)
   hinges.rod([-a,0,0],[a,.048,0],.019,black,8)
   hinges.bead([0,0,0],.104,brass)
   for(const side of [-1,1]){
     const end=pt(a*side,.024+.024*side,0)
     hinges.bead(end,.043,brass)
     const h=.12+r(.086,.39)
     const drop=add(end,0,-h,0),c=keys[(k+(side+1)*2)%8]
     hinges.rod(end,drop,.0081,black)
     objects.put(new T.OctahedronGeometry(1),add(drop,0,-.335,0),c,[.46,.36,.14],[.28,side*.83,k*.459])
     for(let i=0;i<4;i++){
        const pt1=add(drop,.384*sin(i*PI*.5),-.326,.162*cos(i*PI*.5))
        hinges.rod(drop,pt1,.007,black,5)
        hinges.rod(add(drop,0,-.674,0),pt1,.007,black,5)
     }
     hinges.hoop(add(drop,0,-.335,0),.364,.009,brass,[.14,side*.52,.44],32)
   }
   const group=new T.Group();s.group.add(group);group.position.fromArray(centre)
   objects.mount(group,'matte','Collage · folded counterweights')
   hinges.mount(group,'copper','Collage · brass pin joints')
   s.ticks.push(t=>group.rotation.set(.1*sin(.9*t+k),.84*k+t*(k===1?.34:k===2?-.26:.158),.094*cos(t*.737+2*k)))
 }
 // A working oak metronome on an inlaid riser.
 const p=pt(3.275,0,-.086)
 s.block(p[0],p[2],.503,.52)
 const body=new Inlay(),arm=new Inlay()
 body.box([0,.157,0],[.936,.316,.885],0x253b41)
 body.box([0,.35,0],[1.022,.09,.927],0x633328)
 body.box([0,.412,0],[.969,.043,.917],ochre)
 for(let j=0;j<13;j++){
   const c=j%5===0?vermilion:j%2===0?blue:ivory
   body.box([-.433+.071*j,.156,.447],[.044,.24,.013],c)
 }
 const big=.446
 polygon(body,[[-big,.449],[big,.449],[.132,1.89],[-.132,1.89]],umber,-.246,.432)
 polygon(body,[[-.365,.535],[.365,.535],[.09,1.849],[-.09,1.849]],black,.198,.042)
 polygon(body,[[-.288,.57],[.288,.57],[.081,1.82],[-.081,1.82]],0xd29a53,.246,.023)
 for(let i=0;i<=16;i++){
   const x=(i%4===0?.122:.082)*(1-i*.02)
   body.box([0,.658+i*.066,.274],[x*2,.008,.014],black)
 }
 body.box([0,1.938,0],[.337,.116,.48],ochre)
 body.hoop([0,.681,.286],.124,.016,brass,[0,0,0])
 body.bead([0,.681,.32],.083,vermilion)
 arm.rod([0,0,0],[0,1.12,0],.022,black)
 arm.rod([0,.712,0],[0,.852,0],.087,brass,6,.124)
 arm.bead([0,1.129,0],.039,ivory)
 const plinth=new T.Group();s.group.add(plinth)
 plinth.position.fromArray(p);plinth.rotation.y=-.738
 body.mount(plinth,'matte','Tempo · body and scale')
 const pendulum=arm.mount(plinth,'gold','Tempo · pendulum')
 pendulum.position.set(0,.681,.351)
 s.ticks.push(t=>{pendulum.rotation.z=.471*sin(t*3.77)})
 oval(g,p[0],p[2],1.46,.879,.4,'#181824',.7)
 const palette=['#06717f','#ea532b','#fff5ad','#161f2a']
 for(let i=0;i<65;i++){
  const x=r(-4.53,4.51),z=r(-8.2,8.2),w=r(.113,1.36)
  g.globalAlpha=r(.086,.243)
  g.fillStyle=palette[i%4];g.beginPath()
  g.moveTo(x,z);g.lineTo(x+1.32*w,z+w*.45);g.lineTo(x+w*.33,z-w*.41)
  g.closePath();g.fill()
 }
 g.globalAlpha=1
 return s.finish('VIII · 节拍与平衡',0,.84,.012)
}

export function regatta5(s:Workshop){
 const skiff=new T.Group(),wood=new Inlay(),metal=new Inlay(),sails=new Inlay(),rope=new Inlay()
 const p=pt(-4.788,.085,-2.896),sienna=0x85442d,navy=0x103d50
 s.group.add(skiff);skiff.position.fromArray(p);skiff.rotation.y=.683
 s.block(p[0],p[2],1.038,1.287)
 function hull(u:number,v:number,side:number):P{
   const x=(2*u-1)
   const r=pow(max(0,sin(PI*u)),.685)
   return [side*r*(.12+.323*sqrt(v)),.369*v+.225*x*x-.16,1.514*x]
 }
 for(const side of [-1,1]){
   wood.surface(37,9,(u,v)=>[hull(u,v,side),mix(navy,sienna,v**1.43)])
   for(let i=1;i<=6;i++)metal.thread(Array.from({length:23},(_,k)=>hull(k/22,i/6,side)),i===6?.032:.008,i>4?brass:0x854c25,27,5)
   for(let j=1;j<8;j++){
     const l=hull(j/8,.64,side)
     metal.hoop(l,.061,.012,brass,[0,PI/2,0],17)
     wood.bead(l,[.013,.047,.047],0x051f2b)
   }
 }
 wood.surface(22,5,(u,v)=>{
    const [x,y,z]=hull(u,.965,1)
    return [pt((2*v-1)*x,y,z),mix(0x85412d,0xdea562,u)]
 })
 for(let j=-4;j<=4;j++)wood.box([0,.23+.18*(j/4)**2,.294*j],[.95-.024*j*j,.042,.112],0xd99b62)
 const mast=pt(0,2.57,.311)
 metal.rod([0,.12,.311],mast,.039,umber,10,.023)
 metal.bead(mast,.065,brass)
 for(const dy of [1.05,2.211])metal.rod([-.774,dy,.311],[.774,dy,.311],.025,brass)
 for(const side of [-1,1]){
    rope.thread([hull(.24,1,side),[.51*side,1.14,-.21],mast],.009,0x513327)
    rope.thread([hull(.96,1,side),[.083*side,1.17,.73],mast],.008,0x513327)
    rope.rod([side*.71,2.226,.32],mast,.009,0x724430)
 }
 const veil=(u:number,v:number):P=>[
   (2*u-1)*(.732-.128*sin(PI*v)),1.044+v*1.172,.311+.378*sin(PI*v)*(.769+.31*sin(PI*u))+.021*sin(27*u+4*v)*sin(v*PI)]
 sails.surface(54,36,(u,v)=>{
    const x=u-.5,y=v-.49,h=sqrt(x*x+y*y)
    const ring=abs(h-.337)<.014||abs(h-.283)<.011
    const ray=h<.255&&h>.15&&cos(atan2(y,x)*12.)>.59
    const c=h<.145?navy:ray||ring?0xaa512c:abs((u*12)%1)<.067?0xd5a96d:0xffe2aa
    return [veil(u,v),color(c,.979+.091*sin(17*u+8*v))]
 })
 for(const k of [0,1])rope.thread(Array.from({length:18},(_,j)=>veil(k,j/17)),.016,navy,23,5)
 for(const x of [-.43,-.13,.13,.43])metal.thread(Array.from({length:18},(_,j)=>add(veil(.5+.15*x,j/17),0,0,.005)),.0022,brass)
 const pennant=new Inlay()
 pennant.surface(14,3,(u,v)=>[pt(-u*.769,2.481+.08*sin(u*4)-.173*(1-u)*v,.31+.094*sin(u*9)),v<.1?brass:vermilion])
 const flag=pennant.mount(skiff,'matte','The evening pennant')
 wood.mount(skiff,'matte','Brass dhow · walnut planks')
 rope.mount(skiff,'matte','Brass dhow · stays')
 metal.mount(skiff,'gold','Brass dhow · rails')
 sails.mount(skiff,'matte','Brass dhow · the eclipsed sun')
 const g=s.floor.paper
 oval(g,p[0],p[2],.96,2.24,.713,'#211d2e',.74)
 for(let i=0;i<9;i++){
   g.beginPath();g.ellipse(p[0],p[2],.53+.166*i,1.49+.196*i,-.677,0,TAU)
   g.strokeStyle='#fff6ce';g.globalAlpha=.35/(1+.221*i);g.lineWidth=.018;g.stroke()
 }
 g.globalAlpha=1
 // Raking shadows of the great escapement become a second sundial.
 for(let k=0;k<48;k++){
    const a=TAU*k/48
    const v=(k%4?.686:1.09)
    g.beginPath();g.moveTo(.57+2.32*cos(a),-3.25+1.47*sin(a))
    g.lineTo(.57+(2.32+.38*v)*cos(a),-3.25+(1.47+.31*v)*sin(a))
    g.lineWidth=k%4?.033:.07;g.strokeStyle='#481e3048';g.stroke()
 }
 for(let k=0;k<260;k++){
    const x=s.random(-3.46,3.46),z=s.random(-8.7,8.7)
    oval(g,x,z,s.random(.037,.243),.012,s.random(-.29,.14),k%4?'#f8d888':'#78311e',s.random(.21,.52))
 }
 s.ticks.push(t=>{
   skiff.position.y=p[1]+.044*sin(t*.98)+.016*sin(t*1.79)
   skiff.rotation.set(.047*sin(t*1.68),.685+.034*sin(t*.47),.086*sin(t*.924),'YXZ')
   flag.rotation.y=.07*sin(2.4*t)
 })
 return s.finish('IX · 黄昏的帆',.08,1.01,.018)
}
