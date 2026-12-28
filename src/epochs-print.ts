import * as T from 'three'
import type {SetDesign} from './epochs'

const {sin,cos,PI}=Math,tau=PI*2
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
function inkMaterial(d:SetDesign,mat:T.MeshBasicMaterial|T.MeshPhongMaterial){
 mat.customProgramCacheKey=()=>'cubist-fibre-v2'
 mat.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 canvasP;\n'+s.vertexShader.replace('#include <project_vertex>',`
     canvasP=(instanceMatrix*vec4(position,1.)).xyz;
     #include <project_vertex>
   `)
   s.fragmentShader=`
    varying vec3 canvasP;
    float g(vec2 p){
      vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }\n`+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 uvPaper=vec2(canvasP.x+canvasP.z,canvasP.y+canvasP.x*.26);
    vec2 strokes=uvPaper*vec2(22.,185.);
    float fibre=g(floor(strokes));
    float scratches=sin(uvPaper.x*163.+.34*sin(27.*uvPaper.y));
    float stain=g(floor(uvPaper*vec2(4.,5.)));
    float pencil=mix(.74+.15*fibre,.62+.36*fibre,step(.67,stain));
    float stipple=smoothstep(.941,1.,scratches)*(1.-smoothstep(.018,.11,fwidth(uvPaper.x)));
    outgoingLight*=.16+pencil-.14*stipple;
    outgoingLight=mix(outgoingLight,vec3(.32,.21,.092),.05*fibre);
    #include <opaque_fragment>`)
 }
}

const sheet=(d:SetDesign,j:number)=>new T.MeshBasicMaterial({map:d.paint(512,768,b=>{
 const colors=['#c67427','#c69e5a','#22252c','#364b5d','#f5d8a4','#a93922','#268488']
 b.fillStyle=colors[(j+1)%6];b.fillRect(0,0,512,768)
 for(let k=0;k<23;k++){
   b.fillStyle=d.pick(colors)
   let x=d.rnd()*512,y=d.rnd()*768
   b.beginPath();b.moveTo(x,y);b.lineTo(x+230,y-130);b.lineTo(x-191,y+250);b.lineTo(x-340,y-55);b.fill()
   if(k%6===0){
     b.save();b.translate(x,y);b.rotate(d.rnd())
     b.fillStyle='#251910'
     for(let u=0;u<15;u++)b.fillRect(0,u*11,144,3)
     b.restore()
   }
 }
 b.save();b.translate(286,378);b.rotate(.16*j-.49)
 b.fillStyle='#151723'
 b.fillRect(-86,-201,123,513);b.fillRect(-32,-331,65,137)
 b.fillStyle='#f1c98f';b.fillRect(-74,-166,84,171)
 b.save();b.rotate(-.18)
 b.fillStyle='#efe2b8';b.beginPath();b.ellipse(-48,-48,167,103,.03,0,tau);b.fill()
 b.strokeStyle='#130f1a';b.lineWidth=11;b.stroke()
 b.fillStyle='#1c606c';b.beginPath();b.arc(-34,-47,91,0,tau);b.fill()
 b.fillStyle='#130f10';b.beginPath();b.arc(-51,-51,43,0,tau);b.fill()
 b.fillStyle='#fff8e1';b.beginPath();b.arc(-59,-69,12,0,tau);b.fill()
 b.restore()
 b.font='bold 106px Georgia';b.fillStyle='#241b18';b.fillText(['ART','VERRE','MUSE','1912'][j],-218,185)
 b.fillStyle='#ffefc2';b.fillText(['ART','VERRE','MUSE','1912'][j],-224,180)
 b.restore()
 for(let y=0;y<768;y++){
  b.fillStyle=d.pick(['#20091028','#ffefca22'])
  b.fillRect(d.rnd()*512,y,d.rnd()*221,1.2)
 }
}),side:T.DoubleSide})
export function collage(d:SetDesign){
 const blocks:number[][]=d.s.userData.blocks=[]
 d.s.userData.walkBounds=[-4.71,4.71,-9.03,9.03]
 const prints=[0,1,2,3].map(j=>sheet(d,j))
 d.atlas(prints,2)
 const ink=0x221d27,oak=0x935420,cream=0xf6d08f
 inkMaterial(d,d.plain);inkMaterial(d,d.flat)
 const gramophone=new T.LatheGeometry([[.07,0],[.12,.4],[.19,.62],[.32,.76],[.51,.87],[.83,.95],[.98,1]].map(([x,y])=>new T.Vector2(x,y)),16)
 const bellMat=new T.MeshPhongMaterial({side:T.DoubleSide,shininess:29,specular:0xbb6829})
 const disc=new T.CircleGeometry(1,60)
 for(let side of [-1,1]){
   for(let k=-2;k<=2;k++){
     let x=5.76*side,z=3.4*k
     d.local(v(x,0,z),-side*PI/2+.15*sin(k),()=>{
       const y=2.7+.59*sin(k)
       d.add(d.planeG,0xffebce,0,y,.14,2.44,3.65,1,-.082,.13,.15*cos(3*k),prints[(k+2+(side>0?0:2))%4])
       for(let j=-2;j<=2;j++)d.box(ink,j*.39,2.6,.08,.032,4.4,.05,d.flat,.1,0,.41*sin(j))
       if(k%2===0){
          d.add(disc,ink,.35,1.93,.46,1.03,1.03,1,.083,-.12,0,d.flat)
          for(let j=0;j<12;j++){
             let r=.33+.059*j
             d.add(d.torG,j%3===0?0x85643c:0x433024,.35,1.93,.497,r,r,.29,.083,-.12,0,d.flat)
          }
          d.add(disc,0xc66320,.35,1.93,.57,.323,.323,1,.083,-.12,0,d.flat)
          d.add(disc,cream,.35,1.93,.59,.074,.074,1,.083,-.12,0,d.flat)
       }
     })
   }
   const x=side*3.94,z=-7.61*side
   blocks.push([x,z,.98,.97])
   d.local(v(x,0,z),side===1?-.68:PI-.68,()=>{
      d.soft(ink,0,.009,0,4,3,true)
      d.box(ink,0,.41,0,1.52,.8,1.14)
      for(let h of [.14,.6,.74])d.box(oak,0,h,0,1.67,.062,1.25)
      for(let j=-6;j<=6;j++)d.box(cream,j*.108,.41,.59,.039,.37,.043)
      d.cyl(ink,-.1,.86,0,.524,.04)
      d.cyl(0xe68c24,-.1,.9,0,.16,.03)
      d.path(oak,[v(.47,.86,-.31),v(.61,1.31,-.48),v(.44,1.49,-.51)],.078)
      d.add(gramophone,0xd49e40,.44,1.49,-.51,1,1,1,.86,.12,.41,bellMat)
      for(let j=0;j<15;j++)d.box(j%2?0x875e29:cream,-.41+j*.063,.934,.55,.043,.043,.06)
   })
   // A deconstructed keyboard wraps around the borders of the room.
   for(let j=0;j<34;j++){
      const z=j*.37-6.2,x=(4.75+.13*sin(j*.6))*side
      d.box(ink,x,.072,z,.92,.135,.37,d.flat)
      d.box(cream,x,.144,z,.883,.043,.328,d.flat)
      if([1,2,4,5,6].includes(j%7))d.box(ink,x+.21*side,.186,z+.18,.41,.096,.156,d.flat)
   }
 }
 for(let side of [-1,1]){
    // Curved staves are geometry. Individual accents are visibly offset in depth.
    const group=new T.Group()
    d.finish()
    for(let line=0;line<5;line++){
       const path=[]
       for(let j=0;j<100;j++){
         let a=(j-50)*.0314
         const x=9.57*sin(a),z=-9.49*side*cos(a),y=6.23+1.17*cos(a*3)+.121*line
         path.push(v(x,y,z))
         if(!line&&j%9===0){
           d.add(d.dotG,ink,x,y,z,.23,.146,.136,0,0,.3,d.flat)
           d.box(ink,x+.208,y+.486,z,.049,1,.044,d.flat)
         }
       }
       d.path(ink,path,.014,d.flat)
    }
    d.finish(group);d.s.add(group)
    d.animate.push(t=>{group.position.y=.19*cos(t+side);group.rotation.y=.096*sin(t*.54)})
 }
}

const poster=(d:SetDesign,j:number)=>new T.MeshBasicMaterial({map:d.paint(512,704,b=>{
 const pal=['#ffe41b','#fb175d','#05c7df','#20215f','#fff7e7','#ff3a22']
 const ink='#191239'
 b.fillStyle=pal[j];b.fillRect(0,0,512,704)
 b.fillStyle=pal[(j+2)%pal.length]
 for(let y=0;y<704;y+=12)for(let x=0;x<512;x+=12){
   b.beginPath();b.arc(x,y,1.4+3.8*y/704,0,tau);b.fill()
 }
 b.save();b.translate(251,321)
 b.strokeStyle=ink;b.lineWidth=16;b.lineCap='round';b.lineJoin='round'
 const ellipse=(x:number,y:number,a:number,h:number,col:string)=>{
   b.fillStyle=col;b.beginPath();b.ellipse(x,y,a,h,0,0,tau);b.fill();b.stroke()
 }
 if(j===0||j===2){
   // Cherries and candy striped straws
   b.beginPath();b.moveTo(-103,107);b.quadraticCurveTo(-24,7,42,-160);b.quadraticCurveTo(106,-44,111,13);b.stroke()
   ellipse(-81,-87,84,42,'#1acc84')
   for(let k of [-1,1]){
     const x=98*k,y=k===1?44:94
     ellipse(x,y,99,94,'#fa113b')
     b.strokeStyle='white';b.beginPath();b.arc(x,y,63,3.52,4.51);b.stroke();b.strokeStyle=ink
   }
 }else if(j===1||j===3){
   b.fillStyle='#ffdb24';b.beginPath();b.moveTo(-166,-19);b.lineTo(-161,-183);b.lineTo(-34,-95)
   b.lineTo(81,-95);b.lineTo(163,-181);b.lineTo(152,-11);b.quadraticCurveTo(214,168,0,188)
   b.quadraticCurveTo(-229,188,-166,-19);b.fill();b.closePath();b.stroke()
   for(let k of [-1,1]){
     ellipse(k*79,1,46,38,'white');ellipse(k*80,3,18,26,ink)
     for(let r=0;r<3;r++){b.beginPath();b.moveTo(k*94,69+r*17);b.lineTo(k*209,48+r*35);b.stroke()}
   }
   b.lineWidth=11;ellipse(0,58,18,9,'#ff0041')
 }else{
   ellipse(0,0,179,178,ink)
   for(let r of [80,110,132,147]){b.lineWidth=4;b.strokeStyle='#9494bc';b.beginPath();b.arc(0,0,r,0,tau);b.stroke()}
   ellipse(0,0,54,54,'#ff105d')
   ellipse(0,0,11,11,'#fffbe0')
 }
 b.restore()
 b.textAlign='center';b.fillStyle='#fff3b7';b.strokeStyle=ink;b.lineWidth=12;b.font='bold italic 84px Impact, sans-serif'
 b.strokeText(['CHERRY','CAT!','SODA','MEOW','STEREO','VINYL'][j],256,111,421)
 b.fillText(['CHERRY','CAT!','SODA','MEOW','STEREO','VINYL'][j],256,111,421)
 b.fillStyle=ink;b.fillRect(0,567,512,137)
 b.fillStyle=pal[(j+2)%3];b.font='bold 63px Impact, sans-serif';b.fillText(['TASTE IT!','PURRR','POP!','OH YES!','SPIN IT!','33 RPM'][j],256,657)
 b.strokeStyle=ink;b.lineWidth=22;b.strokeRect(0,0,512,704)
})})

export function posters(d:SetDesign){
 const ink=0x131326,yellow=0xffdc28,red=0xfb2143,white=0xfff9dd,cyan=0x17c8de
 const posters=[0,1,2,3,4,5].map(k=>poster(d,k)),faces=[yellow,red,white,cyan]
 d.atlas(posters,3)
 d.s.userData.walkBounds=[-4.85,4.85,-12.19,12.19]
 const blocks:number[][]=d.s.userData.blocks=[]
 for(let side of [-1,1]){
   for(let j=-2;j<=2;j++){
     const x=6.61*side,z=j*5.33
     d.local(v(x,0,z),-side*PI/2,()=>{
       let id=(j+2+(side===1?0:3))%6
       for(let k=0;k<3;k++){
          d.add(d.planeG,0xffffff,(k-1)*1.135,1.069,1.471,1.082,1.57,1,0,0,0,posters[(id+k)%6])
       }
       for(let y of [.15,1.98,2.29,2.91])d.box(ink,0,y,1.256,4.47,.069,.095,d.flat)
       for(let k of [-1,1]){
         d.box(ink,k*1.98,1.01,1.38,.19,2.04,.22,d.flat)
         d.box(faces[id%4],k*1.98,1.01,1.5,.079,2.02,.041,d.flat)
       }
       if(j===1||j===-1){
        d.box(ink,0,3.6,1.91,3.74,.92,.29,d.flat)
        for(let h of [-1,1])for(let n=-7;n<=7;n++){
         d.ball(n%2?white:yellow,n*.234,3.6+h*.34,2.083,.082,.082,.082,d.flat)
        }
        for(let n=-3;n<=3;n++)d.box(n%2?red:cyan,n*.44,3.61,2.112,.318,.41,.11,d.flat,0,0,.27)
       }
     })
   }
   for(let z of [-8,8]){
     const x=3.91*side
     blocks.push([x,z,.355,.36])
     d.cyl(ink,x,1.78,z,.102,3.56,d.flat)
     for(let y of [.08,.25,3.16])d.cyl(y===.08?ink:yellow,x,y,z,.185,.124,d.flat)
     d.local(v(x,3.4,z),side>0?-.53:.53,()=>{
        d.box(ink,0,0,0,.68,1.83,.44,d.flat)
        for(let j=0;j<3;j++)for(let k of [-1,1]){
           d.ball([red,yellow,0x00f486][j],0,.54-j*.54,.22*k,.214,.21,.1,d.flat)
        }
     })
     d.soft(ink,x,.009,z,3,2,true)
   }
   // Rooftop cherries and oversized stems
   const fruit=new T.Group()
   d.finish()
   for(let k of [-1,1]){
     const x=k*.72,y=.31*k
     d.ball(ink,x,y,0,.85,.78,.75,d.flat)
     d.ball(red,x,y,.13,.76,.68,.74,d.plain)
     d.ball(white,x-.295,y+.31,.764,.199,.106,.071,d.flat)
     d.path(ink,[v(x,y+.49,0),v(x*.8,y+1.2,.14),v(.1,2.1,.17)],.07,d.flat)
   }
   d.add(d.ballG,0x21d394,-.43,1.97,.12,.63,.25,.21,0,0,.43)
   d.finish(fruit);fruit.position.set(4.2*side,5,-5.2*side)
   fruit.rotation.y=side===1?0:PI;d.s.add(fruit)
   d.animate.push(t=>{fruit.position.y=5.23+.19*sin(t*1.7+side);fruit.rotation.z=.146*sin(t*1.68+.3*side)})
 }
 for(let j=0;j<9;j++)for(let k of [-1,1]){
   let x=k*3.71,z=2.4*j-9.6
   d.box(ink,x,.062,z,.273,.123,2.4,d.flat)
   for(let a=0;a<4;a++)d.box(a%2?yellow:ink,x,.13,z+.58*a-.86,.266,.043,.57,d.flat)
 }
}
