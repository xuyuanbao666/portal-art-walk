import * as T from 'three'
import type {SetDesign} from './epochs'

const {PI,sin,cos}=Math
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const ink=0x091124,steel=0x233047,blue=0x22d9ff,pink=0xff0071,yellow=0xffad34
const front=["金魚食堂","深夜商店","白鳥茶寮","銀河拉麵","海風酒場","萬象電器","桃源咖啡"]
const latin=["KINGYO","24   /   7","HAKU","GINGA","UMI","ELECTRIC","PEACH"]
const color=['#ff666a','#16f8fc','#f1e9ad','#ffb34d','#5fc5ff','#e568fd','#ff688c']
function lettering(d:SetDesign){
 return front.map((title,i)=>new T.MeshBasicMaterial({
   map:d.paint(896,144,b=>{
    b.fillStyle='#100e24';b.fillRect(0,0,896,144)
    b.strokeStyle=color[i];b.lineWidth=4;b.strokeRect(5,5,886,134)
    b.shadowColor=color[i];b.shadowBlur=7;b.fillStyle=color[i]
    b.textBaseline='middle';b.textAlign='center';b.font='bold 90px SimHei'
    b.fillText(title,443,74)
    b.font='bold 34px Arial';b.fillText(latin[i],137,72)
    b.font='bold 30px Arial';b.fillText('OPEN',766,55);b.fillText('18 — 04',766,92)
    b.shadowBlur=0;b.fillStyle='#05072155'
    for(let j=0;j<144;j+=4)b.fillRect(0,j,896,1)
   })
 }))
}
export function shops(d:SetDesign){
 const blocks:number[][]=d.s.userData.blocks=[]
 d.s.userData.walkBounds=[-4.77,4.77,-12.95,12.95]
  const sign=lettering(d)
 const bottleG=new T.CylinderGeometry(1,1,1,8,1,true)
 const ceramic=new T.MeshPhongMaterial({shininess:25,specular:0x818181})
 const bottle=(tint:number,x:number,y:number,z:number,r:number,h:number)=>{
   d.add(bottleG,tint,x,y,z,r,h,r,0,0,0,ceramic)
 }
 d.atlas(sign,2)
 const machine=new T.MeshBasicMaterial({map:d.paint(512,1024,b=>{
   b.fillStyle='#202244';b.fillRect(0,0,512,1024)
   b.textAlign='center';b.fillStyle='#ee482f';b.fillRect(18,14,476,108)
   b.fillStyle='#f2f2ed';b.font='bold italic 65px Arial';b.fillText('S O D A',256,90)
   for(let row=0;row<4;row++){
     let y=142+row*163
     let g=b.createLinearGradient(0,y,0,y+118)
     g.addColorStop(0,'#a5ffff');g.addColorStop(1,'#5467a2')
     b.fillStyle=g;b.fillRect(20,y,470,115)
     for(let k=0;k<8;k++){
       let x=27+k*58
       b.fillStyle=d.pick(color);b.fillRect(x,y+23,48,89)
       b.fillStyle='#dedede';b.fillRect(x,y+20,48,5)
       b.fillRect(x,y+108,48,5)
       b.fillStyle='#17031d70';b.fillRect(x+40,y+27,7,81)
       b.fillStyle='#ffffffb8';b.fillRect(x+6,y+29,6,76)
       b.fillStyle='#222441';b.font='bold 25px Arial';b.fillText(String.fromCharCode(65+row),x+26,y+72)
       b.fillStyle=k===3?'#f83951':'#bdfcff';b.fillRect(x+3,y+128,42,12)
     }
   }
   b.fillStyle='#061522';b.fillRect(38,824,429,145)
   b.fillStyle='#ff7654';b.font='bold 29px Arial';b.fillText('PUSH     ▼',256,899)
 }),side:T.DoubleSide})
 const timetable=new T.MeshBasicMaterial({map:d.paint(384,640,b=>{
    b.fillStyle='#161725';b.fillRect(0,0,384,640)
    b.fillStyle='#c9473f';b.fillRect(15,15,354,93)
    b.fillStyle='#faf2c5';b.textAlign='center';b.font='bold 46px SimHei';b.fillText('本日推薦',192,80)
    for(let i=0;i<5;i++){
      let y=150+i*96
      b.fillStyle=i===0?'#ffc364':'#dad3c3'
      b.font='bold 32px SimHei';b.fillText(['招牌拉麵','鹽烤秋刀魚','抹茶物語','溫泉玉子','冷泡煎茶'][i],126,y)
      b.fillText(['38','56','24','08','18'][i],319,y)
      b.fillStyle='#bee8e8';b.fillRect(22,y+20,336,2)
      b.fillStyle='#b16d62';b.font='italic 19px Georgia';b.fillText(['Ramen','Grilled saury','Matcha','Soft-boiled egg','Cold brew'][i],98,y+45)
    }
 })})
 const shutter=new T.MeshBasicMaterial({map:d.paint(400,600,b=>{
   b.fillStyle='#141b31';b.fillRect(0,0,400,600)
   for(let i=0;i<34;i++){
     b.fillStyle='#292e42';b.fillRect(0,i*18,400,14)
     b.fillStyle='#494863';b.fillRect(0,i*18,400,2)
   }
   b.strokeStyle='#ffd996ae';b.lineWidth=13;b.beginPath();b.arc(188,308,122,0,PI*2);b.stroke()
   b.font='bold 150px SimHei';b.textAlign='center';b.fillStyle='#ffd996b7';b.fillText('休',189,354)
 })})
 // Street canopies, restaurant interiors and service corridors; each counter
 // has real depth, including the bottle necks, porcelain rims and lamp ribs.
 for(let side of [-1,1]){
   for(let z of [-11.5,11.5])blocks.push([side*4.19,z,.35,.61])
   for(let j=-3;j<=3;j++){
     const id=side===1?j+3:(4-j)%7,z=j*5,c=side<0?blue:pink
     d.local(v(side*6.65,0,z),-side*PI/2,()=>{
       d.add(d.planeG,0xffffff,0,3.42,1.23,4.71,.767,1,0,0,0,sign[id])
       d.box(ink,0,3.42,1.11,4.85,.84,.19)
       d.soft(new T.Color(color[id]),0,3.33,1.33,5.17,1.7)
       d.box(0x171026,0,1.46,.58,4.27,2.46,.16)
       d.box(0x291324,0,1.93,.684,4,1.71,.049,d.flat)
       if(id===5||id===1){
         d.add(d.planeG,0xffffff,-.73,1.63,.843,2.22,1.84,1,0,0,0,shutter)
       }
       for(let shelf=0;shelf<3;shelf++){
        let y=1.12+.48*shelf
        d.box(0x564355,0,y,.849,4.15,.063,.326)
        d.box(yellow,0,y-.016,.998,4.11,.016,.013,d.flat)
        for(let k=-8;k<=8;k++){
          if((id===1||id===5)&&k<2)continue
          const x=.214*k,tint=d.pick([0xde7839,0x47ad88,0x668a9b,0xb73f4d,0x6f5878]),h=.17+d.rnd()*.11
          bottle(tint,x,y+.035+h*.5,.86,.065,h)
          bottle(tint,x,y+.09+h,.86,.031,.117)
          bottle(0xe9d4b2,x,y+.11+h*.33,.86,.068,.085)
          bottle(d.pick([ink,blue,pink]),x,y+.15+h,.86,.034,.036)
          d.box(0xd37551,x,y+.11+h*.33,.931,.036,.066,.011,d.flat)
        }
       }
       for(let k of [-1,1]){
          d.box(0x52243a,k*1.88,1.83,1.05,.083,1.69,.18)
          d.box(0x4c2423,k*.9,1.86,1.057,.05,1.63,.08)
          d.box(ink,k*1.82,2.75,1.14,.068,.068,1.14)
       }
       d.box(0x803831,0,.91,1.23,4.21,.137,.61)
       for(let k=-16;k<=16;k++)d.box(k%2?0x5e3443:0x573238,.123*k,.49,1.05,.105,.755,.064)
       if(id===1||id===5||id===2){
         d.box(0x222e55,-1.16,.95,1.51,.92,1.91,.54)
         d.add(d.planeG,0xffffff,-1.16,.95,1.794,.88,1.85,1,0,0,0,machine)
         d.soft(c,-1.16,1.16,1.81,1.66,2.87)
       }else{
         for(let k of [-1,1]) {
           const x=.61*k
           d.add(d.dotG,0xffcca7,x,1.07,1.39,.183,.101,.183)
           d.add(d.torG,0xffefe3,x,1.13,1.39,.166,.166,.351,PI/2,0,0,d.flat)
           for(let q of [-1,1])d.beam(0xa96941,v(x+.11,1.08,1.39),v(x+.26+.029*q,1.36,1.41),.012)
         }
       }
       d.add(d.planeG,0xffffff,1.34,1.54,1.467,.532,.855,1,0,-.12,0,timetable)
       d.box(ink,1.34,1.54,1.43,.578,.923,.06,undefined,0,-.12)
       for(let k=-1;k<=1;k++){
         let x=k*1.48
         d.cyl(ink,x,2.76,1.5,.015,.36)
         for(let yy=-4;yy<=4;yy++){
            const y=yy*.051
            d.cyl(0xda5a2b,x,2.39+y,1.5,.164*Math.sqrt(1.-(y/.285)**2),.012,d.flat)
         }
       }
       for(let x of [-2,2]){
         for(let h of [.3,1.52,2.07,2.81])d.box(0x52384b,x, h,.89,.35,.074,.37)
         d.ball(c,x,.38,1.7,.066,.066,.066,d.flat)
         d.soft(c,x,.48,1.72,.76,.76)
       }
       d.box(ink,-1.29,4.71,.63,1.5,.92,1.01)
       d.box(0x30425b,-1.29,4.71,1.16,1.46,.88,.11)
       for(let a=0;a<10;a++)d.box(ink,-1.29,4.37+.079*a,1.236,1.33,.031,.06)
       for(let k=0;k<5;k++)d.box(steel,.08+k*.31,4.71,.07,.096,1.44,.63)
     })
   }
 }
 // Curb and recessed utility hatches
 for(let side of [-1,1]){
   for(let k=-10;k<=10;k++){
     let x=side*4.17,z=k*1.31
     d.box(steel,x,.066,z,.163,.124,1.26)
     d.box(side<0?blue:pink,x,.142,z,.054,.023,.63,d.flat)
   }
   for(let k=-4;k<=4;k++){
      let x=side*3.74,z=k*3.03
      d.cyl(ink,x,.007,z,.294,.014)
      for(let j=0;j<8;j++)d.box(steel,x,.018,z-.191+j*.051,.37,.008,.029)
   }
 }
}
