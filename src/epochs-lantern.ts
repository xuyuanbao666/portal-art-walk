import * as T from 'three'
import type {SetDesign} from './epochs'

const {PI,cos,sin}=Math,tau=PI*2
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// A separate western front. Its dial is driven by the same simulation clock
// as the swallows, so leaving and returning never restarts either animation.
export function loggia(d:SetDesign){
  const soot=0x29242a,honey=0xce8959,stone=0xf4d199,olive=0x49584a,umber=0x873615
  const dial=new T.MeshBasicMaterial({map:d.paint(512,512,b=>{
    const g=b.createRadialGradient(218,180,10,256,256,248)
    g.addColorStop(0,'#fff5c0');g.addColorStop(.69,'#e2c589');g.addColorStop(1,'#a05522')
    b.fillStyle=g;b.fillRect(0,0,512,512)
    b.translate(256,256);b.textAlign='center';b.textBaseline='middle'
    b.fillStyle='#42261b';b.font='bold 35px Georgia'
    for(let i=0;i<60;i++){
      b.fillRect(-1.5,-226,i%5===0?5:3,i%5===0?18:10)
      if(i%5===0)b.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5],0,-181)
      b.rotate(PI/30)
    }
    b.lineWidth=4;b.strokeStyle='#3f2d20'
    for(const r of [227,232,152,132]){b.beginPath();b.arc(0,0,r,0,tau);b.stroke()}
    for(let i=0;i<36;i++){
      b.fillStyle=i%2?'#914f29':'#7c441f';b.beginPath();b.moveTo(-6,-45);b.lineTo(0,-121+13*(i%2));b.lineTo(6,-45);b.fill()
      b.rotate(tau/36)
    }
    b.fillStyle='#292926';b.beginPath();b.arc(0,0,56,0,tau);b.fill()
  })})
  const x=3.92,z=19.46
  d.local(v(x,0,z),PI,()=>{
    d.box(honey,0,5.17,0,4.16,10.34,3.96)
    d.box(stone,0,2.84,2.02,3.78,4.33,.18)
    d.box(olive,0,2.84,2.11,3.41,4.02,.08)
    for(let j=-1;j<=1;j++){
       d.box(soot,j*1.07,2.9,2.178,.69,3.8,.08)
       d.box(olive,j*1.07,2.9,2.24,.058,3.8,.08)
    }
    for(let h of [.34,4.87,5.12,9.36,9.69,10.16,13.12,13.24]){
       d.box(h===9.69||h===5.12?olive:stone,0,h,0,4.66,.17,4.37)
    }
    for(let k of [-1,1]){
       d.box(stone,k*1.93,7.21,2.01,.26,4.32,.32)
       d.box(olive,k*1.71,7.21,2.04,.061,4.32,.17)
    }
    for(let j=-8;j<=8;j++){
       d.box(olive,j*.242,9.96,2.11,.071,.29,.16)
       d.box(stone,j*.245,9.06,2.14,.096,.18,.26)
    }
    d.add(new T.CircleGeometry(1,64),0xffffff,0,7.18,2.132,1.61,1.61,1,0,0,0,dial)
    d.add(d.torG,stone,0,7.18,2.14,1.659,1.659,2.5)
    for(let side of [-1,1])for(let i=-2;i<=2;i++){
       d.cyl(stone,i*.93,11.65,1.85*side,.151,3)
       d.box(olive,i*.93,12.91,1.85*side,.51,.29,.5)
       d.box(olive,i*.93,10.45,1.85*side,.49,.32,.52)
    }
    for(let y of [10.91,11.35])d.box(soot,0,y,1.91,3.98,.053,.05)
    const bell=new T.LatheGeometry([new T.Vector2(.66,0),new T.Vector2(.41,.16),new T.Vector2(.32,.92),new T.Vector2(.13,1.17)],16)
    d.add(bell,0xcc7232,0,11.38,.1,1.27,1.28,1.27,0,0,0,d.brass)
    d.ball(soot,0,11.34,.1,.162)
    d.add(new T.ConeGeometry(3.4,3.1,4),umber,0,14.88,0,1,1,1,0,PI/4)
    for(let i of [-1,1])for(let k of [-1,1])d.beam(stone,v(i*2.41,13.28,k*2.41),v(0,16.51,0),.07)
    d.cyl(soot,0,16.68,0,.036,1.84)
    d.ball(0xffd27a,0,16.78,0,.26,.26,.26,d.brass)
    d.box(soot,0,17.28,0,.67,.067,.06)
    // Arches are backed by an actual cloister rather than a flat elevation.
    for(let i of [-1,1])for(let k=0;k<3;k++){
      const xx=i*(4+3.6*k)
      d.box(honey,xx,4.18,0,3.6,2.02,3.6)
      d.box(stone,xx,5.26,0,3.6,.193,3.94)
      d.box(umber,xx,5.48,0,3.6,.18,4.27)
      d.add(newArch,olive,xx,2.06,1.78,1.53,1.47,2)
      d.add(newArch,stone,xx,2.06,1.78,1.74,1.68,3)
      for(let f of [-1,1]){
        d.cyl(stone,xx+1.64*f,1.08,1.72,.14,2.26)
        d.box(stone,xx+1.64*f,2.08,1.72,.421,.171,.48)
        d.box(olive,xx+f*.79,4.43,1.83,.728,1.04,.13)
      }
    }
  })
  d.finish()
  for(let k=0;k<2;k++){
    const hand=new T.Group(),len=k?.78:1.17
    d.box(soot,0,len*.37,0,k?.112:.078,len*1.31,.072,d.flat)
    d.ball(soot,0,len*.81,0,.091,.153,.081,d.flat)
    d.finish(hand);hand.position.set(x,7.18,z-2.195-.061*k);d.s.add(hand)
    d.animate.push(t=>{hand.rotation.z=.25+1.76*k+t*(k?.0017:.0204)})
  }
  // Hand-painted tiled awnings; their shadow falls on the paving below.
  for(let sign of [-1,1]){
    d.local(v(sign*8.36,0,sign*-6.87),-sign*1.46,()=>{
      d.box(olive,0,.8,0,2.3,.074,.76)
      for(let n of [-1,1]){
         d.box(umber,n*.94,1.52,0,.091,3.11,.091)
         d.soft(soot,n*.94,.006,0,1.7,1.18,true)
      }
      d.box(umber,0,2.79,.01,2.39,.086,.086)
      for(let j=-5;j<=5;j++){
        const c=j%2===0?stone:0xaa2f1c
        d.box(c,j*.22,2.82,.13,.22,.047,1.57,undefined,.195)
        d.box(c,j*.22,2.56,.894,.22,.257,.051)
      }
      for(let k=0;k<66;k++){
        const u=k%11,w=Math.floor(k/11),r=.115+.033*sin(k*.61)
        d.add(d.icoG,w===0||w===5?olive:k%3?0xe08b19:0xad311d,(u-5)*.185,.91+.053*sin(k*.29),(w-2.5)*.129,r,r,r)
      }
      d.soft(0x372619,0,.007,.11,4.88,2.57,true)
    })
    d.s.userData.blocks.push([sign*8.36,sign*-6.87,.59,1.27])
  }
}

const newArch=new T.TorusGeometry(1,.042,5,30,PI)

function rose(d:SetDesign){
 const map=d.paint(1024,1024,b=>{
   b.fillStyle='#221632';b.fillRect(0,0,1024,1024)
   b.translate(512,512);b.strokeStyle='#120c1d';b.lineWidth=5
   for(let k=0;k<16;k++){
     b.save();b.rotate(k*PI/8)
     const cols=['#208dd6','#832c75','#c84d30','#fbae46','#0f317a','#3982a4']
     for(let j=0;j<5;j++){
       const y=126+j*71,r=y*.173
       b.fillStyle=cols[(k%2+j)%6]
       b.beginPath();b.moveTo(0,-y+47);b.lineTo(r,-y);b.lineTo(0,-y-47);b.lineTo(-r,-y);b.closePath();b.fill();b.stroke()
       b.fillStyle=cols[(k%2+j+2)%6];b.beginPath();b.arc(0,-y,r*.316,0,tau);b.fill();b.stroke()
       b.fillStyle='#ffdf99';b.beginPath();b.arc(0,-y,r*.121,0,tau);b.fill()
     }
     b.fillStyle='#3e92b6';b.beginPath();b.ellipse(0,-97,16,57,0,0,tau);b.fill();b.stroke()
     b.fillStyle='#c2edff';b.beginPath();b.ellipse(0,-93,6,31,0,0,tau);b.fill()
     b.restore()
   }
   for(let r of [53,76,161,304,448,482,500]){
     b.strokeStyle='#1b1127';b.lineWidth=12;b.beginPath();b.arc(0,0,r,0,tau);b.stroke()
     b.strokeStyle='#d79b5b';b.lineWidth=4;b.stroke()
   }
   for(let j=0;j<72;j++){
     const a=j*tau/72;b.fillStyle=j%2?'#fcab4b':'#7cccff';b.beginPath();b.arc(465*cos(a),465*sin(a),9,0,tau);b.fill()
   }
   const light=b.createRadialGradient(0,0,36,0,0,470)
   light.addColorStop(0,'#fff2cd');light.addColorStop(.22,'#ffecd444');light.addColorStop(.77,'#4470b000');light.addColorStop(1,'#00051122')
   b.fillStyle=light;b.fillRect(-512,-512,1024,1024)
 })
 return new T.MeshBasicMaterial({map})
}

export function roseWindow(d:SetDesign){
 const color=0xc99752,m=d.brass
 const disc=new T.CircleGeometry(1,86)
 d.local(v(0,0,12.28),PI,()=>{
   d.add(disc,0xffffff,0,4.66,.46,3.59,3.59,1,0,0,0,rose(d))
   for(let r of [3.54,3.68,3.81,3.96])d.add(d.torG,color,0,4.66,.47,r,r,r,0,0,0,m)
   for(let j=0;j<16;j++){
     const a=j*tau/16
     d.beam(color,v(.54*cos(a),4.66+.54*sin(a),.51),v(3.49*cos(a),4.66+3.49*sin(a),.51),.027,m)
     d.add(d.icoG,color,3.77*cos(a),4.66+3.77*sin(a),.54,.12,.12,.12,0,0,0,m)
   }
   d.soft(0x3894ff,0,4.67,.62,8.57,8.57)
   d.soft(0xffae6a,0,4.67,.64,3.56,3.56)
 })
 const mRay=new T.ShaderMaterial({
   side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
   uniforms:{t:d.time},
   vertexShader:`
    varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
    varying vec2 vUv;uniform float t;
    void main(){
      float y=vUv.y;
      float p=(vUv.x-.5)*(.81+y*.4);
      float radial=pow(1.-smoothstep(.11,.44,abs(p)),2.);
      float bands=sin(48.*p+t*.24)*sin(73.*p-.4*t);
      float glow=sin(3.14159*y)*radial*(.16+.079*bands);
      vec3 col=mix(vec3(.31,.46,1.),vec3(.84,.32,.12),smoothstep(.1,.35,abs(p)));
      gl_FragColor=vec4(col,glow);
      #include <colorspace_fragment>
    }`
 })
 mRay.forceSinglePass=true
 const ray=new T.Mesh(new T.PlaneGeometry(7.8,10.6),mRay)
 ray.position.set(0,2.36,7.5);ray.rotation.x=.94;d.s.add(ray)
}

