import * as T from 'three'
import type {SetDesign} from './epochs'
import {vellum} from './epochs-depth'
const {PI,sin,cos}=Math,tau=PI*2
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// The reverse of the cubist street is a cut-paper still life. Paper, wood,
// copper, glass and the printed shapes each sit on a different depth plane.
export function stillLife(d:SetDesign){
 const dark=0x191821,brown=0x79381c,amber=0xb87b3a,cream=0xffdfa4,teal=0x20646f
 const cut=new T.MeshBasicMaterial({side:T.DoubleSide})
 vellum(d,cut)
 const disc=new T.CircleGeometry(1,42)
 const half=new T.CircleGeometry(1,26,0,PI)
 const tri=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,.16,0,.28,1,0],3))
 const collage=new T.MeshBasicMaterial({map:d.paint(832,832,b=>{
   b.fillStyle='#e5ca91';b.fillRect(0,0,832,832)
   const palette=['#bf7225','#dfae5c','#493432','#233d47','#85826f','#842f24','#467581']
   for(let j=0;j<28;j++){
      const x=d.rnd()*832,y=d.rnd()*832,w=d.rnd()*308+50
      b.save();b.translate(x,y);b.rotate(.9*sin(y))
      b.fillStyle=d.pick(palette);b.fillRect(-w/2,-w/2,w,382)
      b.fillStyle=d.rnd()<.5?'#fee6b537':'#2e21275a'
      for(let k=0;k<27;k++)b.fillRect(-w/2+7*k,-w/2,2.51,w*1.51)
      b.restore()
   }
   b.save();b.fillStyle='#f6d994';b.rotate(-.11);b.fillRect(-60,117,482,120)
   b.fillStyle='#181824';b.font='bold 93px Georgia';b.fillText('PARIS',68,209)
   b.restore()
   b.strokeStyle='#312726';b.lineWidth=4
   for(let j=0;j<16;j++){b.beginPath();b.moveTo(d.rnd()*832,d.rnd()*832);b.lineTo(d.rnd()*832,d.rnd()*832);b.stroke()}
   for(let i=0;i<18000;i++){b.fillStyle=d.rnd()<.5?'#feefce44':'#3619123f';b.fillRect(d.rnd()*832,d.rnd()*832,1+d.rnd()*23,1+d.rnd()*2)}
 })})
 d.local(v(0,0,10.97),PI,()=>{
    d.add(d.planeG,0xffffff,-.65,3.51,-.41,8.91,7.23,1,0,.04,.09,collage)
    d.add(tri,0xe0ae49,2.92,-.52,-.26,7.81,7,1,0,0,.24,cut)
    d.add(disc,0xbd4027,2.54,4,-.12,2.218,2.21,1,0,0,0,cut)
    d.add(half,0xedb343,2.32,4.48,-.096,2.22,2.14,1,0,0,.49,cut)
    // Oak table, projected back and front planes at incongruous angles.
    d.box(dark,.05,1.44,.19,9.85,.68,.82,undefined,0,-.013,.036)
    d.add(disc,cream,.03,1.83,.78,4.69,.796,1,0,.006,.052,cut)
    d.add(half,amber,.11,1.91,.813,4.49,.66,1,0,0,.052,cut)
    for(let s of [-1,1]){
      d.box(brown,s*2.96,.61,.56,.61,1.64,.44,undefined,0,0,.41*s)
      d.box(dark,s*2.67,.71,.57,.11,1.68,.44,undefined,0,0,.41*s)
      d.soft(dark,s*2.98,.016,.51,4,4,true)
    }
    // Long-necked bottle, round carafe and a split lemon.
    d.local(v(-1.48,1.74,.88),0,()=>{
      d.box(dark,0,1.23,0,1.11,2.34,.35)
      d.box(teal,-.13,1.31,.19,.62,2.35,.072)
      d.add(half,dark,0,2.31,.18,.55,.5,1,0,0,0,cut)
      d.box(dark,0,3.22,.1,.418,1.62,.29)
      d.box(teal,-.07,3.24,.27,.16,1.47,.09)
      d.box(cream,0,3.93,.14,.54,.267,.41)
      d.box(cream,0,1.33,.265,1.18,.794,.067)
      d.add(disc,0x813127,0,1.33,.33,.271,.271,1,0,0,0,cut)
      d.add(tri,amber,.073,.29,.31,.91,.864,1,0,0,-.23,cut)
    },0,.205)
    d.local(v(.89,1.82,.74),0,()=>{
      d.add(d.torG,dark,1.21,1.27,0,.97,.83,5,0,0,-.12,d.flat)
      d.add(disc,dark,0,1,.11,1.28,1.14,1,0,0,0,cut)
      d.add(disc,cream,0,1,.17,1.187,1.055,1,0,0,0,cut)
      d.add(half,teal,-.25,1,.19,1.16,1,1,0,0,PI*.46,cut)
      d.add(tri,0xd88314,.42,.33,.212,1.49,2,1,0,0,.2,cut)
      d.box(cream,0,2,.15,1.28,.86,.25)
      d.box(dark,-.46,2,.28,.24,.86,.25)
      d.add(disc,dark,0,2.42,.3,1.08,.39,1,0,0,.08,cut)
      d.add(disc,0xab7846,0,2.43,.38,.94,.28,1,0,0,.08,cut)
      for(let j=-3;j<3;j++)d.box(dark,.18*j,1.21,.34,.036,.62,.024,undefined,0,0,-.44)
    },0,-.17)
    for(let j=0;j<3;j++){
      let x=.65+j*.89,y=1.86+.073*j
      d.add(disc,dark,x,y,1.25+.07*j,.57,.51,1,0,0,.1,cut)
      d.add(disc,j===1?0xcc4821:0xe9ae13,x,y,1.29+.07*j,.51,.456,1,0,0,.1,cut)
      d.add(half,cream,x+.11,y+.17,1.33+.07*j,.15,.071,1,0,0,-.75,cut)
      d.box(dark,x+.05,y+.48,1.31+.07*j,.059,.32,.056,undefined,0,0,-.44)
    }
    for(let j=0;j<7;j++)d.box(dark,-3.82+.146*j,3.17,.59,.036,3.47,.049,undefined,0,0,-.27)
  })
}

export function smile(d:SetDesign){
 const lips=new T.MeshBasicMaterial({map:d.paint(1024,512,b=>{
    b.fillStyle='#fbdd17';b.fillRect(0,0,1024,512)
    for(let y=0;y<512;y+=16)for(let x=0;x<1024;x+=16){b.fillStyle='#ec790e';b.beginPath();b.arc(x+(y%32===0?0:8),y,4.4,0,tau);b.fill()}
    b.lineWidth=18;b.lineJoin='round';b.strokeStyle='#180f32';b.fillStyle='#e80d41'
    b.beginPath();b.moveTo(80,182)
    b.quadraticCurveTo(323,18,508,97);b.quadraticCurveTo(695,26,938,147)
    b.bezierCurveTo(726,553,252,583,80,182);b.closePath();b.fill();b.stroke()
    b.fillStyle='#220f2c';b.beginPath();b.moveTo(108,188);b.quadraticCurveTo(488,256,903,159)
    b.quadraticCurveTo(527,579,108,188);b.fill();b.stroke()
    b.save();b.clip();b.fillStyle='#fff9d4';b.beginPath();b.moveTo(88,126);b.lineTo(947,111)
    b.quadraticCurveTo(447,388,88,148);b.fill()
    b.fillStyle='#ff1945';b.beginPath();b.ellipse(441,376,190,84,.12,0,tau);b.fill()
    b.restore()
    b.strokeStyle='#ffd3ce';b.lineWidth=16
    b.beginPath();b.moveTo(168,156);b.quadraticCurveTo(302,95,411,117);b.stroke()
    b.beginPath();b.moveTo(589,411);b.quadraticCurveTo(701,373,759,331);b.stroke()
    b.strokeStyle='#21102f';b.lineWidth=9
    for(let j=0;j<5;j++){
      let a=j*1.74,x=j%2===0?122:889,y=j%2===0?348:90
      b.beginPath();b.moveTo(x+42*cos(a),y+42*sin(a));b.lineTo(x+96*cos(a),y+96*sin(a));b.stroke()
    }
 })})
 d.local(v(-1,0,12.9),PI,()=>{
    d.add(d.planeG,0xffffff,0,3,.192,7.51,3.77,1,0,0,0,lips)
 })
}

// Original speech-bubble clouds. An outer ink pass and an inset color pass
// keep the outline stable, unlike screen-space bloom on an emissive sign.
export function bubbles(d:SetDesign){
 const cloud=new T.Shape()
 cloud.moveTo(-2.32,0)
 cloud.bezierCurveTo(-2.66,.49,-2.19,.95,-1.65,.74)
 cloud.bezierCurveTo(-1.32,1.56,-.57,1.44,-.3,1.29)
 cloud.bezierCurveTo(.22,2.05,1.15,1.64,1.21,1.16)
 cloud.bezierCurveTo(2.03,1.44,2.56,.42,2.23,.02)
 cloud.bezierCurveTo(2.01,-.61,1.18,-.67,.95,-.33)
 cloud.bezierCurveTo(.57,-.82,-.3,-.75,-.47,-.4)
 cloud.lineTo(-1.63,-1.17);cloud.lineTo(-1.17,-.38)
 cloud.bezierCurveTo(-1.58,-.74,-2.39,-.49,-2.32,0)
 const geom=new T.ShapeGeometry(cloud,10)
 const punctuation=new T.CircleGeometry(.173,14)
 const black=new T.MeshBasicMaterial({color:0x151430,side:T.DoubleSide})
 const white=new T.MeshBasicMaterial({color:0xfff5de,side:T.DoubleSide})
 for(let side of [-1,1]){
   const group=new T.Group()
   const edge=new T.Mesh(geom,black),body=new T.Mesh(geom,white)
   edge.scale.set(1.07,1.085,1);body.position.z=.06
   group.add(edge,body)
   for(let k of [-1,0,1]){
     const dot=new T.Mesh(punctuation,black);dot.position.set(.86*k,.51,.093);group.add(dot)
   }
   group.position.set(side*4.1,8.63,side*-16.85)
   group.rotation.y=side===1?0:PI
   d.s.add(group)
   d.animate.push(t=>{group.position.x=side*4.1+1.38*sin(.39*t+side);group.rotation.z=.059*cos(.62*t)})
 }
}
