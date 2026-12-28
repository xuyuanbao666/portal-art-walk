// Hand-drawn surface studies, applied to the geometry in the two Italian rooms.
import * as T from 'three'
import type {SetDesign} from './epochs'

const {cos,sin,PI}=Math,tau=2*PI
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
type Canvas=CanvasRenderingContext2D
function bloom(b:Canvas,x:number,y:number,r:number,petals:number,fg:string,inside:string){
 b.save();b.translate(x,y)
 for(let i=0;i<petals;i++){
   b.fillStyle=fg;b.beginPath();b.ellipse(0,.53*r,.9*PI*r*.51/petals,.48*r,0,0,tau);b.fill()
   b.rotate(tau/petals)
 }
 b.fillStyle=inside;b.beginPath();b.arc(0,0,.21*r,0,tau);b.fill();b.restore()
}
function brush(b:Canvas,d:SetDesign,n:number,w:number,h:number){
 b.save()
 for(let i=0;i<n;i++){
   b.fillStyle=d.rnd()>.5?'#ffecd524':'#37191d27'
   b.fillRect(d.rnd()*w,d.rnd()*h,1+d.rnd()*7,1.8)
 }
 b.restore()
}
const arch=(r:number,n=26)=>Array.from({length:n+1},(_,j)=>v(r*cos(j*PI/n),r*sin(j*PI/n)))
function view(d:SetDesign,hue:number){
 return new T.MeshBasicMaterial({map:d.paint(512,640,b=>{
    let g=b.createLinearGradient(0,0,0,360)
    g.addColorStop(0,'#20426c');g.addColorStop(.6,'#f3b888');g.addColorStop(1,'#ffe59f')
    b.fillStyle=g;b.fillRect(0,0,512,640)
    b.fillStyle='#fff6ca';b.beginPath();b.arc(340-hue*90,156,68,0,tau);b.fill()
    for(let j=0;j<4;j++){
      b.fillStyle=['#8a7b7b','#776158','#36474d','#1b373a'][j];b.beginPath()
      for(let k=0;k<=512;k++){
       let y=241+j*80+47*sin(k*.011+j*4.2+hue)+21*cos(.024*k+j)+d.rnd()*7
       b.lineTo(k,y)
      }
      b.lineTo(512,640);b.lineTo(0,640);b.fill()
    }
    for(let i=0;i<22;i++){
       let x=d.rnd()*480,y=306+d.rnd()*62
       b.fillStyle='#ac6541';b.fillRect(x,y,55,48)
       b.fillStyle='#f0c382';b.fillRect(x,y,12,48)
       b.fillStyle='#77392c';b.beginPath();b.moveTo(x-4,y);b.lineTo(x+26,y-22);b.lineTo(x+58,y);b.fill()
       for(let j=0;j<3;j++){ b.fillStyle='#241e1a';b.fillRect(x+6+j*16,y+8,6,18) }
    }
    for(let j=0;j<7;j++){
       let x=(j<3?61:391)+d.rnd()*61,y=367+d.rnd()*86
       b.fillStyle='#17252a';b.beginPath();b.ellipse(x,y,18,130+d.rnd()*105,.06*sin(j),0,tau);b.fill()
    }
    for(let k=0;k<430;k++){
       let x=d.rnd()*512,y=486+d.rnd()*160
       b.fillStyle=d.pick(['#db9537','#db5114','#bb985a','#4a7529']);b.fillRect(x,y,1+d.rnd()*6,3)
    }
    brush(b,d,12500,512,640)
 }),color:0xe7cebc})
}
export function duomo(d:SetDesign){
 const s=d.s,warm=0xd7ac6b,brass=0xc8893d,marble=0xffedcd,coal=0x272123,walnut=0x6a4129
 const blocks:number[][]=s.userData.blocks=[]
 s.userData.walkBounds=[-9.61,9.61,-14.7,14.1]
 const arches=new T.MeshLambertMaterial({map:d.paint(512,512,b=>{
   b.fillStyle='#214444';b.fillRect(0,0,512,512)
   for(let j=0;j<4;j++)for(let k=0;k<4;k++){
     let x=k*128,y=j*128
     b.strokeStyle='#f7edd6';b.lineWidth=9;b.strokeRect(x+4,y+4,120,120)
     b.lineWidth=2;b.strokeRect(x+13,y+13,102,102)
     bloom(b,x+64,y+64,48,8,'#e8bb73','#8f2f1b')
     bloom(b,x+64,y+64,28,6,'#782d21','#f3c351')
   }
   brush(b,d,10000,512,512)
 })})
 const portal=new T.MeshLambertMaterial({map:d.paint(256,512,b=>{
    b.fillStyle='#5f3122';b.fillRect(0,0,256,512)
    for(let j=0;j<530;j++){
      b.fillStyle=d.pick(['#240b0938','#ae795540','#4a130c3b'])
      b.fillRect(256*d.rnd(),512*d.rnd(),.6+d.rnd()*2,180*d.rnd())
    }
    for(let j=0;j<4;j++)for(let k=0;k<2;k++){
      let x=k*123+6,y=3+j*126
      b.strokeStyle='#2c1110';b.lineWidth=9;b.strokeRect(x+6,y+6,108,110)
      b.strokeStyle='#bc8353';b.lineWidth=4;b.strokeRect(x+15,y+15,90,92)
      b.strokeStyle='#6e431f';b.lineWidth=3;b.strokeRect(x+22,y+22,76,78)
      bloom(b,x+60,y+60,34,6,'#b67236','#ecbe63')
    }
 })})
 const endWindow=new T.MeshBasicMaterial({map:d.paint(512,512,b=>{
    b.fillStyle='#272427';b.fillRect(0,0,512,512)
    for(let k=0;k<5;k++)for(let j=0;j<5;j++){
      const x=52+j*102,y=52+k*102
      b.fillStyle='#294650';b.beginPath();b.arc(x,y,49,0,tau);b.fill()
      bloom(b,x,y,43,8,'#e0a35a','#eac27a')
      bloom(b,x,y,29,5,'#8e2931','#ffffcb')
    }
    brush(b,d,2000,512,512)
 })})
 const semi=new T.CircleGeometry(1,32,0,PI)
 const band=new T.TorusGeometry(1,.038,4,30,PI)
 const bannerTex=new T.MeshBasicMaterial({map:d.paint(512,128,b=>{
   b.fillStyle='#2a1712';b.fillRect(0,0,512,128)
   b.strokeStyle='#dba55f';b.lineWidth=2;b.strokeRect(7,8,498,112)
   b.fillStyle='#ecd393';b.font='bold 39px Georgia';b.textAlign='center';b.fillText('M · C C C C · X C',256,80)
 })})
 // Doors are set into an open vaulted loggia. The signs, fanlights, metalwork,
 // recessed shutters and sculpted capitals are deliberately full scale.
 for(let sign of [-1,1]){
   for(let z of [-8.7,-3.5,3.5,8.7])blocks.push([5.43*sign,z,.65,.65])
   for(let z of [-10.1,9.21])blocks.push([3.12*sign,z,2.4,.29])
   for(let j=-3;j<=3;j++){
     let z=4*j
     d.local(v(sign*6.25,0,z),-PI/2*sign,()=>{
       d.box(0xb79678,0,5.41,-2.38,4,.32,3.9)
       d.add(d.planeG,warm,0,5.236,-2.38,3.92,3.9,1,PI/2,0,0,arches)
       d.box(0x76523d,0,4.82,-4.11,4,.41,.09)
       for(let y of [.26,3.7,4.16,5.03,5.84,6.14,7.58]){
         const wall=y<5.1
         d.box(warm,0,y,wall?-4.18:.19,4,.092,.24)
         d.box(coal,0,y-.081,wall?-4.19:.18,4,.035,.14)
       }
       d.box(walnut,0,1.28,-4.09,2.08,2.56,.24)
       for(let k of [-1,1]){
         d.add(d.planeG,marble,k*.496,1.26,-3.947,.966,2.48,1,0,0,0,portal)
         d.add(d.torG,brass,.14*k,1.24,-3.91,.092,.115,.41,0,0,0,d.brass)
         d.ball(brass,.14*k,1.34,-3.92,.056,.056,.05,d.brass)
         d.cyl(marble,k*1.15,1.25,-4.01,.15,2.5)
         for(let h of [.14,.36,2.21,2.38,2.55])d.cyl(warm,k*1.15,h,-4.01,.19,.1)
         d.beam(walnut,v(1.64*k,3.18,-4.17),v(1.64*k,3.4,-3.44),.025)
         d.cyl(coal,k*1.64,3.22,-3.55,.025,.32)
         d.box(coal,k*1.64,2.84,-3.55,.31,.53,.31)
         d.box(0xffbf54,1.64*k,2.83,-3.548,.316,.42,.319,d.flat)
         d.soft(0xff9b44,k*1.64,2.84,-3.37,1.6,1.6)
         for(let a of [-1,1])d.box(coal,k*1.64+.147*a,2.83,-3.38,.022,.51,.022)
       }
       d.add(semi,marble,0,2.47,-4.01,1.09,1.09,1,0,0,0,endWindow)
       for(let r of [1.05,1.17,1.31])d.add(band,r===1.17?coal:marble,0,2.47,-3.97,r,r,2.1)
       for(let j=0;j<=12;j++){
         let a=j*PI/12
         d.beam(coal,v(0,2.47,-3.95),v(cos(a)*1.03,2.47+sin(a)*1.03,-3.95),.018)
       }
       d.add(d.planeG,marble,0,3.96,-4.06,1.36,.31,1,0,0,0,bannerTex)
       d.add(d.planeG,marble,0,5.7,.214,3.98,.28,1,0,0,0,arches)
       for(let x of [-.84,.84]){
         for(let k of [-1,1]){
           d.box(0x325042,x+k*.54,6.83,.234,.29,1.15,.084)
           for(let a=0;a<14;a++)d.box(0x1b2e2d,x+k*.54,6.32+a*.079,.283,.251,.023,.03)
         }
         for(let a=0;a<3;a++)d.box(warm,x,6.57+.27*a,.246,.64,.023,.022)
         d.box(warm,x,6.84,.251,.026,1.21,.022)
       }
       for(let a=0;a<14;a++)d.box(marble,-1.9+a*.295,7.68,.36,.13,.15,.49)
       for(let j=0;j<9;j++){
         let a=j*PI/8
         d.box(marble,1.95*cos(a),3.54+1.95*sin(a),.174,.14,.155,.137,undefined,0,0,a)
       }
     })
     const colZ=sign*(j*4-2)
     blocks.push([6.43*sign,colZ,.45,.45])
     for(let a=0;a<16;a++){
       const th=tau*a/16,x=6.43*sign+.21*cos(th),zz=colZ+.21*sin(th)
       d.cyl(marble,x,1.91,zz,.033,2.44)
       d.add(d.dotG,warm,x,3.16,zz,.059,.17,.065,.27,th)
     }
   }
 }
 // Walkable end bays and a terracotta brick frieze inlaid with green marble.
 for(let sign of [-1,1]){
   for(let k=-10;k<=10;k++){
     let x=k*.93
     d.box(0xd4b893,x,.61,sign*15.11,.33,1.22,.38)
     d.box(0x775441,x,1.26,sign*15.11,.93,.16,.48)
     d.box(0x3f5747,x,.17,sign*15.11,.93,.34,.4)
   }
   for(let k of [-1,1]) d.local(v(k*2.21,0,sign*14.92),sign>0?PI:0,()=>{
     d.box(0x8d632e,0,1.13,0,.23,2.22,.23)
     d.add(band,coal,0,2.17,0,.41,.41,1)
     d.ball(0xffb743,0,2.18,0,.239,.27,.239,d.flat)
     d.soft(0xffac36,0,2.18,.16,1.4,1.4)
   })
 }
 // Add circular windows, oculi and mouldings on the cathedral drum
 d.local(v(-3.4,0,-25),0,()=>{
   const verde=0x34504a
   for(let j=0;j<8;j++)d.local(v(),(j+.5)*PI/4,()=>{
     for(let r of [.58,.72,.89]){
       d.add(d.torG,r===.72?verde:marble,0,9.04,5.19,r,r,2)
       d.add(d.torG,marble,0,2.26,6.79,r*1.15,r*1.15,2)
     }
     d.add(d.planeG,marble,0,9.04,5.19,.86,.86,1,0,0,0,endWindow)
     d.add(d.planeG,marble,0,2.26,6.78,1.69,1.69,1,0,0,0,arches)
     for(let k=-1;k<=1;k++){
       let x=k*1.58
       d.add(band,verde,x,6.46,6.61,.41,.51,1.8)
       d.add(semi,coal,x,6.45,6.62,.26,.36,1)
       d.box(verde,x,6.99,6.67,1.43,.12,.17)
       d.box(verde,x,5.44,6.67,.07,2.08,.13)
     }
   })
 })
 // The side bay is a plein-air studio with easel, tubes and an unfinished panel.
 for(let sign of [-1,1]){
   const x=sign*8.43,z=sign*2.46,painting=view(d,sign)
   blocks.push([x,z,.65,.72])
   d.local(v(x,0,z),-sign*1.21,()=>{
     for(let k of [-1,1])d.beam(walnut,v(k*.63,0,0),v(k*.17,2.22,-.1),.075,d.plain,true)
     d.beam(walnut,v(0,0,-.85),v(0,2.52,-.1),.08,d.plain,true)
     d.box(brass,0,.68,.09,1.58,.085,.3)
     d.box(0xb07945,0,1.47,.053,1.27,1.5,.074)
     d.add(d.planeG,0xffffff,0,1.47,.098,1.19,1.42,1,0,0,0,painting)
     for(let c=0;c<6;c++)d.box([0x6649ac,0x306e50,0xebb62a,0xd53c19,0xf3deca,0x372021][c],-.55+c*.21,.744,.174,.16,.038,.064)
     d.soft(0x151110,0,.009,-.15,3,2,true)
   })
 }
}


function damask(d:SetDesign){
 const silk=d.paint(512,512,b=>{
   b.fillStyle='#3b121a';b.fillRect(0,0,512,512)
   for(let y=-1;y<6;y++)for(let x=-1;x<6;x++){
     const px=x*128+(y%2)*64,py=y*128
     b.strokeStyle='#a44e28';b.lineWidth=2
     b.beginPath();b.moveTo(px-63,py-65)
     b.bezierCurveTo(px-67,py+18,px-23,py+39,px,py+59)
     b.bezierCurveTo(px+23,py+39,px+67,py+18,px+63,py-65);b.stroke()
     bloom(b,px,py,44,8,'#9b442b','#48232c')
     bloom(b,px,py,25,7,'#3b1217','#efaa68')
     bloom(b,px+64,py,19,4,'#dd9056','#671632')
   }
   brush(b,d,12000,512,512)
 })
 silk.wrapS=silk.wrapT=T.RepeatWrapping
 return silk
}
export function velvet(d:SetDesign){
 const m=new T.MeshPhongMaterial({side:T.DoubleSide,shininess:7,specular:0x7e2123,map:damask(d)})
 m.map!.repeat.set(1,4)
 m.map!.offset.set(.3,0)
 m.onBeforeCompile=sh=>{
  sh.uniforms.t=d.time
  sh.vertexShader='uniform float t;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=vec3(position);
   transformed.z+=.12*sin(18.*uv.x+t*1.92+3.*uv.y)*(1.-uv.y);
   transformed.x+=.02*(1.-uv.y)*sin(6.*uv.y+t);
  `)
  sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.rgb=vec3(.172,.002,.011)+diffuseColor.rgb*vec3(.83,.29,.38);
    if(vMapUv.x<.342||vMapUv.x>1.27||vMapUv.y<.049)diffuseColor.rgb=vec3(.76,.36,.057);
  `)
 }
 return m
}
export function regalia(d:SetDesign){
 const blocks:number[][]=d.s.userData.blocks=[]
 d.s.userData.walkBounds=[-5.41,5.41,-10.86,10.86]
 const gold=0xd6a761,g=d.brass,onyx=0x160d1e
 g.specular.set(0xa4743a)
 g.emissive.set(0x180701)
 g.shininess=43
 g.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 ray=reflect(-normalize(vViewPosition),normal);
    float fres=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
    float a=sin(ray.y*14.+ray.z*5.)*.5+.5;
    float glint=pow(max(dot(ray,normalize(vec3(-.43,.16,.83))),0.),44.);
    outgoingLight=outgoingLight*(.31+.64*a)
      +vec3(1.,.65,.23)*(.035+.31*pow(a,12.)+.29*fres+1.05*glint);
    #include <opaque_fragment>`)
 }
 const paper=new T.MeshPhongMaterial({map:damask(d),shininess:15,specular:0x58240e})
 const pendant=new T.OctahedronGeometry(1)
 const rosette=new T.MeshBasicMaterial({map:d.paint(512,512,b=>{
   const grad=b.createRadialGradient(256,256,28,256,256,384)
   grad.addColorStop(0,'#e09343');grad.addColorStop(.4,'#73462b');grad.addColorStop(.73,'#542128');grad.addColorStop(1,'#24131a')
   b.fillStyle=grad;b.fillRect(0,0,512,512)
   b.strokeStyle='#d5a052';b.lineWidth=5
   for(let s of [9,22,45])b.strokeRect(s,s,512-2*s,512-2*s)
   for(let j of [66,446])for(let k of [66,446])bloom(b,j,k,53,8,'#e6af62','#81240f')
   for(let k=0;k<36;k++){
     let a=tau*k/36
     bloom(b,256+193*cos(a),256+193*sin(a),17,6,'#e6af62','#81240f')
   }
   bloom(b,256,256,179,18,'#d8a257','#422817')
   bloom(b,256,256,126,14,'#752224','#373751')
   bloom(b,256,256,89,10,'#ffdd99','#6d1d28')
   brush(b,d,6800,512,512)
 })})
 for(let i=-3;i<=2;i++)for(let j=-6;j<=5;j++){
   d.add(d.planeG,0xe0c69a,i*2+1,9.16,j*2+1,1.94,1.94,1,PI/2,0,0,rosette)
   d.add(pendant,0xd1b37e,i*2+1,9.08,j*2+1,.22,.26,.22,0,PI/4,0,g)
 }
 const curl=Array.from({length:18},(_,j)=>{
   let a=j*.39,r=.26*(1.-j/19)
   return v(r*cos(a),r*sin(a),0)
 })
 const oval=new T.CircleGeometry(1,52)
 for(let side of [-1,1]){
   for(let z of [-7.6,-2.5,2.5,7.6])blocks.push([side*4.98,z,.52,.4])
   d.local(v(side*6.5,0,0),-side*PI/2,()=>{
     for(let j=-2;j<=2;j++){
        let x=4.98*j
        d.add(d.planeG,0xd9bb95,x,4,-.036,3.47,5.91,1,0,0,0,paper)
        d.add(oval,0xf4cc82,x,4.04,.312,1.01,1.01,1,0,0,0,rosette)
        for(let r of [1.036,1.129,1.34])d.add(d.torG,gold,x,4.04,.31,r,r,1.4,0,0,0,g)
        for(let k of [-1,1]){
           for(let h of [1.92,5.93])d.local(v(x+k*.94,h,.22),0,()=>{
             d.path(gold,curl,.032,g)
           },0,k*h)
           d.box(0x381e0d,x+k*.851,.51,.289,1.645,.79,.44)
           for(let h of [.23,.82])d.box(gold,x+k*.851,h,.521,1.65,.054,.055,g)
           d.add(d.planeG,0xf3c889,x+k*.76,.55,.54,.59,.6,1,0,0,0,rosette)
        }
        for(let h of [1.49,7.11])for(let k=-9;k<=9;k++){
          const y=h-.27*cos(.3*k)
          d.add(pendant,gold,x+.153*k,y,.412,.093,k%3===0?.18:.106,.075,0,0,.3*k,g)
        }
     }
   })
   d.local(v(0,0,side*12.6),side>0?PI:0,()=>{
      for(let k=-4;k<=4;k++)d.add(d.planeG,0xf9c481,.84*k,.97,.63,.768,.768,1,0,0,0,rosette)
      d.box(onyx,0,1.32,.94,2.99,.41,.82)
      d.box(gold,0,1.11,1.362,2.96,.031,.039,g)
      d.box(gold,0,1.463,1.362,2.96,.042,.039,g)
      for(let j=-3;j<=3;j++){
         d.add(d.planeG,0xe7ae74,j*.39,1.286,1.368,.301,.305,1,0,0,0,rosette)
      }
      for(let j=0;j<37;j++){
         d.box(0xfbe0ac,(j-18)*.076,1.54,1.14,.072,.077,.37)
         if([0,1,3,4,5].includes(j%7))d.box(onyx,(j-18)*.076+.038,1.59,1.036,.053,.058,.224)
      }
      for(let j of [-1,1]){
        for(let k=0;k<7;k++){
           let x=j*(1.5+.26*k)
           d.cyl(gold,x,1.64,.85,.041,.86,g)
           d.ball(0x5b1925,x,2.05,.85,.113,.113,.113)
        }
      }
   })
 }
 // Teardrop prisms and garlands of hand-cut crystal
 for(let z of [-6.7,.6,7.9]){
   for(let j=0;j<19;j++){
     let pts=[]
     for(let k=0;k<=7;k++){
       const a=tau*(j+k/7)/19,r=1.17-.036*sin(k*PI/7)
       const x=cos(a)*r,y=4.05-.332*sin(PI*k/7),w=sin(a)*r+z
       pts.push(v(x,y,w))
       d.add(pendant,0xffedcb,x,y-.121,w,.059,.165,.059,.03,a,.01,g)
     }
     d.path(gold,pts,.013,g)
   }
 }
}
export function tapestry(d:SetDesign){
 const tex=d.paint(1024,1024,b=>{
    b.fillStyle='#641522';b.fillRect(0,0,1024,1024)
    for(let i=-1;i<=12;i++)for(let j=-1;j<=12;j++){
       let x=i*86+(j%2)*43,y=j*86
       bloom(b,x,y,36,10,'#8c2c21','#bf7132')
       bloom(b,x,y,21,4,'#602224','#d48940')
    }
    for(let x of [0,1024,512])for(let y of [0,1024,512]){
       let r=x===512&&y===512?3:x===512||y===512?1:2
       b.save();b.translate(x,y);b.scale(r,r)
       for(let i=0;i<24;i++){
         b.rotate(tau/24);b.fillStyle='#451a23'
         b.beginPath();b.ellipse(0,45,11,32,0,0,tau);b.fill()
         bloom(b,0,57,9,7,'#e0a052','#371125')
         bloom(b,0,87,7,6,'#cf8243','#371125')
       }
       bloom(b,0,0,51,12,'#c98941','#350e25');bloom(b,0,0,35,6,'#4c1626','#eff39c')
       b.restore()
    }
    for(let s of [0,1]){
      b.save();b.translate(s*1024,0);b.scale(s?-1:1,1)
      b.fillStyle='#361725';b.fillRect(0,0,94,1024)
      for(let k of [4,14,74,82]){b.fillStyle='#d7a34a';b.fillRect(k,0,4,1024)}
      for(let k=0;k<16;k++)bloom(b,46,k*64+32,26,8,'#c3954a','#9e3021')
      b.restore()
    }
    brush(b,d,28000,1024,1024)
 })
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
