import * as T from 'three'
import {Inlay,Workshop,PI,TAU,cos,sin,add,pt,color,mix,oval,V,type P} from './workshop'
import {album} from '../camellia'
const pencil=0x302c37,paper=0xf8f0de,indigo=0x30486b,gold=0xe6b364,red=0xb73935

// A real miniature fold-out volume in the sketch room. Each marker uses
// the same discovery order as the large camellia in the opening gallery.
export function popBook(s:Workshop){
 const body=new T.Group(),book=new Inlay(),thread=new Inlay(),model=new Inlay(),lines=new Inlay()
 const p=pt(-1.93,0,-3.718)
 body.name='Le livre · 掌心的美术馆'
 s.group.add(body);body.position.fromArray(p);body.rotation.y=.21
 s.block(p[0],p[2],1.32,.869)
 // Thin brass museum stand.
 for(const x of [-.934,.934])for(const z of [-.434,.434]){
    thread.rod([x,0,z],[x*.7,.731,z*.72],.024,pencil)
    thread.rod([x*.702,.733,z*.72],[x,1.019,z],.026,pencil)
    thread.bead([x*.704,.736,z*.72],.046,gold)
    thread.disk([x,.034,z],.077,.054,gold)
 }
 thread.rod([-.705,.731,0],[.705,.731,0],.022,pencil)
 book.box([0,1.04,0],[2.35,.069,1.43],indigo)
 book.box([0,1.068,0],[2.29,.038,1.397],0xddaa6f)
 // The paper curves up into a shallow central gutter.
 for(const side of [-1,1]){
   const page=(u:number,v:number,j:number):P=>{
    const raise=.075*sin(u*PI)**.712
    return pt(side*(.008+1.12*u),1.098+.007*j+raise+.047*(1-v)+.02*sin(4.9*u)*v*v,(v-.5)*1.334)
   }
   for(let k=0;k<7;k++){
     book.surface(20,5,(u,v)=>[page(u,v,k),mix(0xead8bc,paper,k/7)])
     const c=k===6?pencil:0xa18970
     thread.thread(Array.from({length:14},(_,i)=>page(i/13,1,k)),.0029,c,22,3)
     thread.thread([page(1,0,k),page(1,.5,k),page(1,1,k)],.00247,c,9,3)
   }
   for(let k=0;k<10;k++){
     const u=.14+k*.077
     thread.rod(add(page(u,.761,6),0,.004,0),add(page(u,.854+s.random(.041,.094),6),0,.004,0),.0024,0xb79571,4)
   }
 }
 // Cut and score the cathedral, a bridge, clockwork and a mill.
 const city=new T.Group();body.add(city);city.position.y=1.21
 for(const side of [-1,1]){
   const x=.56*side
   model.box([x,.144,.036],[.577,.268,.421],paper)
   for(const dir of [-1,1])lines.box([x+.295*dir,.129,.261],[.012,.269,.017],indigo)
   for(let j=0;j<4;j++){
    const x0=x+(j-1.5)*.141
    lines.box([x0,.097,.252],[.088,.165,.019],pencil)
    model.bead([x0,.172,.252],[.045,.046,.015],indigo,[0,0,0],true)
    model.box([x0,.118,.274],[.062,.081,.021],side<0?gold:0xf8ded2)
   }
   model.box([x,.287,.036],[.665,.042,.488],side<0?indigo:red)
 }
 for(let k=0;k<4;k++){
    const angle=k*PI/2
    const z=.116*cos(angle),x=.55+.116*sin(angle)
    lines.rod([x,.315,z],[x,.481,z],.01,pencil)
 }
 model.disk([.556,.412,.014],.238,.235,paper,8,.208)
 model.surface(32,12,(u,v)=>{
    const a=u*TAU,w=.237*cos(v*PI*.489)
    return [pt(.556+w*cos(a),.544+.282*sin(v*PI*.484),.014+w*sin(a)),Math.floor(u*32)%4===0?paper:red]
 })
 model.disk([.556,.86,.014],.033,.101,paper,8)
 lines.bead([.556,.94,.014],.029,gold)
 for(const k of [-1,0,1])lines.hoop([.556,.451+.077*k,.014],.228,.011,k?indigo:paper,[PI/2,0,0],8)
 model.disk([-.56,.531,0],.18,.452,paper,6,.114)
 lines.disk([-.56,.775,0],.185,.142,indigo,6,.004)
 const vane=new T.Group(),lattice=new Inlay()
 city.add(vane);vane.position.set(-.56,.689,.221)
 for(let k=0;k<4;k++){
   const a=k*PI/2
   const p=(x:number,y:number)=>pt(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),0)
   lattice.rod(p(0,0),p(0,.287),.011,pencil,5)
   for(let i=0;i<6;i++)lattice.rod(p(-.068,.112+i*.033),p(0,.112+i*.033),.011,i%3?gold:red,4)
 }
 lattice.bead([0,0,.009],.04,pencil)
 lattice.mount(vane,'flat','Turning sails')
 const tower=pt(0,.25,-.302)
 for(let k=0;k<6;k++){
   const rad=.231-.019*k
   model.box(add(tower,0,k*.153,0),[rad,.16,rad],paper)
   model.disk(add(tower,0,.094+k*.153,0),rad,.058,indigo,6,rad*.59)
   lines.box(add(tower,0,.02+k*.153,rad*.519),[.051,.075,.004],pencil)
 }
 lines.rod([0,.96,-.302],[0,1.259,-.302],.017,gold,5,.004)
 for(let k=-7;k<=7;k++){
   const x=.036*k
   model.box([x,.093-.97*x*x,.288],[.038,.031,.154],indigo)
   lines.rod([x,.093-.97*x*x,.372],[x,.192-.97*x*x,.372],.0042,pencil,4)
 }
 lines.thread(Array.from({length:12},(_,k)=>{const x=(k-5.5)*.045;return pt(x,.192-.97*x*x,.372)}),.008,red,24)
 const covers=book.mount(body,'matte','Volume · vellum')
 thread.mount(body,'copper','Volume · binding')
 model.mount(city,'matte','Paper · architecture');lines.mount(city,'flat','Paper · inked details')
 const tags=new T.InstancedMesh(new T.BoxGeometry(.069,.011,.183),new T.MeshBasicMaterial(),12)
 const marker=new T.Object3D(),paint=new T.Color()
 body.add(tags)
 tags.name='十二道书签'
 for(let k=0;k<12;k++){
   marker.position.set((k-5.5)*.177,1.084,.739+(k%3)*.033)
   marker.rotation.x=.235;marker.updateMatrix()
   tags.setMatrixAt(k,marker.matrix)
 }
 let have=-1
 s.ticks.push((t,camera)=>{
   vane.rotation.z=t*.865
   const d=Math.hypot(camera.position.x-p[0],camera.position.z-p[2])
   const unfold=1-T.MathUtils.smootherstep(d,1.62,8.05)
   city.scale.y=.575+.41*unfold+.015*sin(.91*t)
   if(have===album.order.length)return
   have=album.order.length
   for(let k=0;k<12;k++){
     paint.set(k<have?album.color(album.order[k]):'#b6a994')
     tags.setColorAt(k,paint)
   }
   tags.instanceColor!.needsUpdate=true
 })
 const g=s.floor.paper
 oval(g,p[0],p[2],2.24,1.31,-.132,'#171524',.47,.276)
 // A perspective construction, left in red pencil on the gallery floor.
 g.strokeStyle='#42394862';g.lineWidth=.013
 for(let j=0;j<16;j++){
   const x=-4.91+j*.653
   g.beginPath();g.moveTo(x,2.93);g.lineTo(p[0],p[2]);g.stroke()
 }
 const hues=['#dda03c','#526b92','#b33941']
 for(let k=0;k<52;k++){
   const a=s.random(0,TAU),r=s.random(1.21,2.23)
   oval(g,p[0]+sin(a)*r,p[2]+cos(a)*r,.036,.21,a,hues[k%3],.52,.58)
 }
 return s.finish('XII · 尚未合上的书',0,1.,.012)
}
