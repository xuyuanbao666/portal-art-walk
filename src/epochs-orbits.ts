import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {SetDesign} from './epochs'

const {PI,sin,cos}=Math,tau=PI*2
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export function horology(d:SetDesign){
  const blocks:number[][]=d.s.userData.blocks
  d.s.userData.walkBounds=[-5.7,5.7,-11.86,11.86]
  const ebony=0x242535,gold=0xd7893e,trim=0xffcf6a,teal=0x004554
  const thinRing=new T.TorusGeometry(1,.01,4,61)
  const gear=new T.TorusGeometry(1,.093,6,40)
  const orb=new T.SphereGeometry(1,18,12)
  const crystal=new T.MeshPhongMaterial({shininess:88,color:0xd4d9d9,specular:0xd6bb93,transparent:true,opacity:.24,depthWrite:false})
  // A set of interlocking watch movements suspended beyond the shallow lakes
  for(let side of [-1,1]){
    for(let j=0;j<3;j++){
      const x=side*(8.7+1.51*j),y=2.7+.64*j,z=side*(2.5-5.1*j)
      const r=j===1?1.68:.86+.14*j
      d.soft(0x291327,x,.027,z,7,6,true)
      d.finish()
      const moving=new T.Group()
      for(let f of [-1,1]){
        d.add(gear,gold,0,0,.1*f,r,r,r,0,0,0,d.brass)
        d.add(gear,ebony,0,0,.092*f,.8*r,.8*r,.87*r)
        d.add(thinRing,trim,0,0,.12*f,.65*r,.65*r,r,0,0,0,d.flat)
      }
      for(let k=0;k<40;k++){
        let a=tau*k/40
        d.box(gold,1.111*r*cos(a),1.111*r*sin(a),0,.171*r,.094*r,.27,d.brass,0,0,a)
        if(k%5===0)d.box(ebony,.49*r*cos(a),.49*r*sin(a),0,.87*r,.069*r,.16,d.brass,0,0,a)
        else d.add(d.dotG,trim,.836*r*cos(a),.836*r*sin(a),.17,.046,.046,.046,0,0,0,d.flat)
      }
      d.ball(teal,0,0,0,.225*r,.225*r,.173*r)
      d.add(gear,trim,0,0,.11,.26*r,.26*r,.52*r,0,0,0,d.brass)
      d.finish(moving);moving.position.set(x,y,z)
      moving.rotation.y=-side*1.14
      d.s.add(moving)
      d.animate.push(t=>{
        moving.rotation.z=(j===1?-1:1)*.153*t/r
        moving.position.y=y+.112*sin(t*.76)
      })
    }
  }
  const glass=new T.LatheGeometry([[.031,0],[.091,.21],[.39,.57],[.65,.97],[.72,1.33],[.67,1.46]].map(([a,b])=>new T.Vector2(a,b)),48)
  const pile=new T.ConeGeometry(.654,.496,32)
  const grains=new T.CylinderGeometry(.617,.042,.757,32)
  for(let side of [-1,1]){
    let x=side*-4.39,z=side*3.04
    blocks.push([x,z,.9,.9])
    d.cyl(ebony,x,.067,z,.87,.14)
    for(let h of [.19,.31,3.26,3.39]){
      d.cyl(h<.3||h>3.34?ebony:gold,x,h,z,.938,.118,d.brass)
    }
    for(let k=0;k<4;k++){
      const a=tau*k/4+.71,xx=x+.794*cos(a),zz=z+.794*sin(a)
      d.cyl(gold,xx,1.72,zz,.045,3.43,d.brass)
      for(let h of [.396,.59,3.01,3.2,3.47]){
        d.ball(gold,xx,h,zz,.095,.109,.095,d.brass)
      }
    }
    d.add(glass,0xffcfb2,x,1.78,z,1,1,1,0,0,0,crystal)
    d.add(glass,0x84d6fa,x,1.78,z,1,1,1,PI,0,0,crystal)
    d.add(pile,0xf9b759,x,.62,z)
    d.add(grains,0xf9b759,x,2.29,z)
    d.soft(0xf5701b,x,1.76,z,1.26,1.27)
    d.soft(0x1c1925,x,.009,z,5,3,true)
    d.soft(0x3f2021,x+1.63,.014,z+.59,6.8,1.9,true,-.32)
    const g=new T.BufferGeometry(),p=new Float32Array(360)
    for(let j=0;j<120;j++)p.set([.041*(d.rnd()-.5),d.rnd(),.036*(d.rnd()-.5)],j*3)
    g.setAttribute('position',new T.BufferAttribute(p,3))
    const m=new T.PointsMaterial({size:.021,color:0xffc651})
    m.onBeforeCompile=s=>{
      s.uniforms.time=d.time
      s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        transformed.y=1.96-1.18*pow(fract(position.y+.95*time),1.7);
      `)
    }
    let points=new T.Points(g,m);points.frustumCulled=false;points.position.set(x,0,z);d.s.add(points)
  }
  // Astronomical calendar. The suspended orbit completes a revolution in two minutes.
  d.finish()
  for(let side of [-1,1]){
    const armillary=new T.Group()
    for(let k=0;k<4;k++){
      let a=PI*.25*k
      d.add(thinRing,gold,0,0,0,2.94,2.94,2.94,a,0,.22,d.brass)
      d.add(orb,d.pick([teal,0xce3b20,gold,0xbca98d]),sin(a)*2.94,0,cos(a)*2.94,.26,.26,.26)
    }
    d.add(orb,0xd87739,0,0,0,.715,.715,.715,0,0,0,d.brass)
    d.finish(armillary)
    armillary.position.set(5.4*side,4.69,-15.9*side)
    d.s.add(armillary)
    d.animate.push(t=>{armillary.rotation.set(.15*sin(.265*t),.05236*t,t*.061)})
  }
  for(let k=0;k<1650;k++){
    const side=k%2===0?1:-1,z=d.rnd()*22-11,x=side*(3.19+.17*sin(z)+.16*d.rnd())
    let w=.017+Math.pow(d.rnd(),4)*.19
    d.add(d.icoG,d.pick([0xe89c4c,0xc86a38,0xeeca87,0x934921,0xbca688]),x,.018,z,w,.36*w,.81*w,.1,d.rnd()*4,.2)
  }
}

function draft(d:SetDesign,kind:number){
 const colors=['#154671','#257d83','#bb3933','#bf602c','#1f2428']
 return new T.MeshBasicMaterial({side:T.DoubleSide,map:d.paint(768,968,b=>{
   b.fillStyle='#fcf6eb';b.fillRect(0,0,768,968)
   b.strokeStyle='#484039';b.lineWidth=2
   for(let a of [16,33,62])b.strokeRect(a,a,768-2*a,968-2*a)
   b.save()
   b.translate(384,453)
   b.beginPath();b.rect(-310,-380,620,735);b.clip()
   for(let j=0;j<45;j++){
      let a=tau*j/45;b.rotate(a)
      b.fillStyle=colors[kind]+'22'
      b.fillRect(-14,17,d.rnd()*156,67+d.rnd()*266)
      b.rotate(-a)
   }
   b.lineWidth=1.5
   for(let k=0;k<5;k++){
     b.beginPath();b.arc(0,0,112+k*46,0,tau);b.stroke()
   }
   for(let j=0;j<14;j++){
      const x=d.rnd()*540-280,y=d.rnd()*550-273
      b.strokeStyle='#484039';b.beginPath()
      b.moveTo(x-220,y+44);b.lineTo(x+106,y-19);b.lineTo(x+240,y+44);b.stroke()
   }
   b.strokeStyle='#252736';b.lineWidth=3
   for(let k=0;k<7;k++){
     const x=k*117-356
     b.beginPath();b.arc(x+58.5,30,58.5,PI,2*PI);b.lineTo(x+117,338);b.stroke()
     b.strokeRect(x-12,18,24,9);b.strokeRect(x-9,27,18,309)
     for(let y=28;y<326;y+=15){b.beginPath();b.moveTo(x,y);b.lineTo(x+8,y-8);b.stroke()}
   }
   b.save()
   b.rotate((kind-2)*.19);b.fillStyle=colors[kind];b.globalAlpha=.86
   b.beginPath();b.arc(82,-94,122,0,tau);b.fill()
   b.restore();b.restore()
   b.fillStyle='#3c3840';b.font='italic 39px Georgia';b.fillText(['Nocturne','Jardin','Venezia','Eclissi','Estampe'][kind],69,883)
   b.font='bold 19px Georgia';b.fillText('PL. 0'+(kind+1),601,877)
   for(let j=0;j<2800;j++){b.fillStyle='#60411d25';b.fillRect(d.rnd()*768,d.rnd()*968,2+d.rnd()*10,1)}
 })})
}

export function epilogue(d:SetDesign){
 const blocks:number[][]=d.s.userData.blocks=[]
 d.s.userData.walkBounds=[-8.98,8.98,-11.6,11.6]
 const pencil=0x393741,stone=0xe6dcca,gold=0xcaa56b,white=0xfffcf1
 const colours=[0x19387e,0xdb4d3a,0xeaa332,0x128682,0x25212b]
 const art=colours.map((_,i)=>draft(d,i))
 d.atlas(art,3)
 for(let side of [-1,1]){
   // The front stage is built to scale, surrounded by incomplete elevations.
   for(let i=-3;i<=3;i++){
     const z=4.23*i
     blocks.push([5.9*side,z,.446,.47])
     for(let r of [.14,.55,2.51,3.01]){
       d.add(d.torG,pencil,side*5.9,r,z,.475,.475,.476,PI/2,0,0,d.flat)
     }
   }
   for(let k=-2;k<=2;k++){
      const z=k*4.23+.34,x=side*9.74,j=(k+2+(side>0?2:0))%5
      d.local(v(x,0,z),-side*PI/2,()=>{
         d.add(d.planeG,white,0,2.32,0,2.98,3.78,1,0,0,0,art[j])
         for(let x of [-1.52,1.52])d.box(pencil,x,2.56,.03,.023,4.39,.032)
         for(let y of [.38,4.26])d.box(pencil,0,y,.02,3.33,.028,.051)
         for(let x of [-1.32,1.32])d.box(pencil,x,6,0,.011,3.5,.013)
         d.soft(0x362623,0,.009,0,6,4,true)
      })
   }
   for(let j=0;j<48;j++){
      const x=(d.rnd()-.5)*74,z=-side*(19+d.rnd()*22)
      d.local(v(x,0,z),.3*cos(j),()=>{
        let h=1.7+d.rnd()*12,w=1.1+d.rnd()*4
        d.box(white,0,h*.5,0,w,h,w)
        for(let k of [-1,1]){
           d.box(pencil,k*.5*w,h*.5,w*side*.505,.036,h+.63,.038)
           d.box(pencil,0,h,w*side*.505,w+.41,.036,.042)
           d.box(pencil,k*.5*w,h,-w*side*.502,.04,.05,w)
        }
        for(let b=1;b<h;b+=.83){
           d.box(pencil,0,b,w*side*.51,w*.8,.029,.012)
           if(j%5===0)d.box(colours[j%5],.22*w,b+.21,w*side*.521,.28,.37,.03)
        }
      })
   }
   for(let j=0;j<36;j++){
      const z=d.rnd()*48-24,y=1+d.rnd()*9,x=side*(13+d.rnd()*14)
      d.box(stone,x,y*.5,z,1,y,1)
      d.box(pencil,x-.518*side,y*.5,z,.018,y+.34,.033)
      for(let h=1;h<y;h+=.33)d.box(pencil,x-.518*side,h,z,.029,.012,1.32)
   }
   for(let i of [-1,1]){
     const x=i*4.48,z=side*8.48
     blocks.push([x,z,.81,.62])
     d.local(v(x,0,z),side>0?PI+.4*i:-.4*i,()=>{
       d.box(stone,0,.5,0,1.51,1,.98)
       d.box(pencil,0,1.02,0,1.538,.037,1.02)
       d.box(white,0,1.05,0,1.53,.049,1.02)
       d.soft(0x38313b,0,.009,0,4,3,true)
       for(let j=0;j<6;j++){
         let a=j*PI/6
         d.add(d.torG,j%3?gold:pencil,0,1.91,0,.52,.683,.683,a,.17,a,d.flat)
       }
       d.ball(colours[side===i?1:0],0,1.91,0,.239,.239,.239)
     })
   }
 }
 // Continuous hand-built ribbons with variable thickness and splatter filaments.
 for(let side of [-1,1]){
   const root=new T.Group()
   const strips:T.BufferGeometry[]=[]
   d.finish()
   for(let k=0;k<6;k++){
      const strip=new T.PlaneGeometry(1,1,148,2)
      const pos=strip.getAttribute('position')
      for(let j=0;j<pos.count;j++){
         const t=pos.getX(j)+.5,w=pos.getY(j),r=PI*t
         const x=side*(6.28-2.42*sin(2*r)+.124*k)
         const y=5.84+2.71*cos(2*r+.29*k)+w*(.64-.089*k)*sin(r)
         const z=-12.3+24.6*t+.36*sin(4*r)
         pos.setXYZ(j,x,y,z)
         if(j<140&&j%3===0){
           d.add(d.icoG,colours[k%5],x+d.rnd()-.5,y+.7*d.rnd(),z,.021,.048,.159,.48,.1,.71,d.flat)
         }
      }
      const brush=new T.Color(colours[k%5]),rgb=new Float32Array(pos.count*3)
      for(let a=0;a<pos.count;a++) brush.toArray(rgb,a*3)
      strip.setAttribute('color',new T.BufferAttribute(rgb,3))
      strips.push(strip)
   }
   const m=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:.84,depthWrite:false})
   m.forceSinglePass=true
   root.add(new T.Mesh(mergeGeometries(strips),m))
   d.finish(root);d.s.add(root)
   d.animate.push(t=>{root.position.y=.21*sin(.45*t+side);root.rotation.y=.093*sin(.34*t)})
 }
}
