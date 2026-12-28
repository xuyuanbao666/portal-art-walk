import * as T from 'three'
import type {SetDesign} from './epochs'

const {PI,sin,cos}=Math, tau=2*PI
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

export function fresco(d:SetDesign){
  // Local triplanar plaster layers, stable as the viewer moves through the arch.
  d.plain.customProgramCacheKey=()=>'arcade-limestone-v1'
  d.plain.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 objectP;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      objectP=(instanceMatrix*vec4(position,1.)).xyz;
      #include <project_vertex>
    `)
    shader.fragmentShader=`
      varying vec3 objectP;
      float grain2(vec2 p){
        vec3 q=fract(p.xyx*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float stone(vec2 uv){
        vec2 c=floor(uv), f=fract(uv);
        f=f*f*(3.-2.*f);
        return mix(mix(grain2(c),grain2(c+vec2(1,0)),f.x),
                   mix(grain2(c+vec2(0,1)),grain2(c+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 q=vec2(objectP.x+objectP.z,objectP.y+.16*objectP.x);
      float patina=.54*stone(q*4.6)+.29*stone(q*18.)+.17*stone(q*54.);
      float t=objectP.y*4.;
      vec2 brick=vec2((objectP.x+objectP.z)*2.37+.5*mod(floor(t),2.),t);
      float grout=smoothstep(.011,.036,min(abs(fract(brick.x)-.5),abs(fract(brick.y)-.5)));
      float line=mix(1.,grout,1.-smoothstep(.011,.18,fwidth(t)));
      float grain=grain2(floor(q*127.));
      outgoingLight*=(.58+.50*patina+.095*line+.14*grain)*(.74+.26*smoothstep(.0,.8,objectP.y));
      #include <opaque_fragment>`)
  }
  const ficus=[0x233c26,0x465c34,0x8c8a28,0x405425,0x798743,0x364635]
  const leaves=new T.MeshLambertMaterial({side:T.DoubleSide})
  const leaf=new T.CircleGeometry(.5,5)
  const flag=new T.PlaneGeometry(1,1,12,20)
  const pos=flag.getAttribute('position')
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i)
    pos.setXYZ(i,x,y-.26*(.5-Math.abs(x))*(.5-y),.14*sin(x*13+.8*y))
  }
  flag.computeVertexNormals()
  const heraldry=new T.MeshBasicMaterial({side:T.DoubleSide,map:d.paint(256,640,b=>{
    const bg=b.createLinearGradient(0,0,256,0)
    for(let j=0;j<=20;j++)bg.addColorStop(j/20,'hsl(351 70% '+(23+12*sin(j*.63))+'%)')
    b.fillStyle=bg;b.fillRect(0,0,256,640)
    b.strokeStyle='#edc982';b.lineWidth=6
    b.strokeRect(15,0,226,615)
    b.strokeRect(24,0,208,602)
    b.fillStyle='#ffd791';b.textAlign='center';b.font='168px Georgia';b.fillText('⚜',128,340)
    b.lineWidth=4;b.beginPath();b.ellipse(128,287,82,130,0,0,tau);b.stroke()
    b.font='bold 28px Georgia';b.fillText('FIRENZE',128,470)
  })})
  const flower=[0xd3242a,0xd93455,0xffd655,0xf36b50,0xe9ac8b]
  for(let sign of [-1,1]){
    for(let z of [-8.7,-3.5,3.5,8.7]){
      const x=5.43*sign
      d.soft(0x0e1221,x-.37,.009,z+.18,2.4,1.6,true)
      d.soft(0x222234,x-1.1,.008,z+.68,4.91,2.4,true,.54)
      for(let j=0;j<365;j++){
        const t=d.rnd(),a=tau*j*.38197,b=(.28+.27*d.rnd())*(1-t*t)+.063
        d.add(leaf,d.pick(ficus),x+sin(a)*b,1+t*2.91,z+cos(a)*b,.18,.39,.17,d.rnd()*2,a,.41-d.rnd(),leaves)
      }
      for(let j=0;j<42;j++){
        const a=tau*j*.38197
        d.add(d.icoG,d.pick(flower),x+sin(a)*.53,.99+d.rnd()*.16,z+.53*cos(a),.095,.063,.085,.3,a)
      }
      for(let y of [.09,.23,.64,.72,.97])d.cyl(0x803e2e,x,y,z,y>.9?.57:.551,.035)
    }
    for(let z of [-10,-2,6]){
      d.local(v(sign*5.75,0,z),-sign*PI/2,()=>{
        d.box(0x382b26,0,5.17,.14,.065,.067,2.42)
        d.ball(0xe4bd64,0,5.17,1.36,.09,.09,.09,d.brass)
        d.add(flag,0xffffff,0,4.05,.58,1.1,2.2,.7,0,PI/2*sign,0,heraldry)
      })
    }
    for(let z of [-10.1,9.21]){
      for(let j=0;j<120;j++){
        const x=sign*(1.7+d.rnd()*3.96),h=.73+d.rnd()*.31
        d.add(d.icoG,d.pick(ficus),x,h,z,.15,.24,.24,.3,d.rnd()*3)
        d.add(d.icoG,d.pick(flower),x,h+.18,z+.22*sign,.071,.061,.084,d.rnd(),d.rnd())
      }
    }
  }
}
export function theatre(d:SetDesign){
 const gold=0xe8a647
 const ray=new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
   uniforms:{t:d.time},
   vertexShader:`
     varying vec2 f;
     void main(){f=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
     uniform float t;
     varying vec2 f;
     void main(){
       float p=abs(f.x-.5)*(.81+f.y*.83);
       float g=pow(1.-smoothstep(.01,.45,p),2.);
       float a=(.87+.11*sin(p*63.+.3*t)+.06*sin(p*124.-.1*t))*g;
       gl_FragColor=vec4(1.,.58,.19,a*.176*sin(3.14159*f.y));
       #include <colorspace_fragment>
     }
   `
 })
 for(const h of [-1,1]){
   const light=new T.Mesh(new T.PlaneGeometry(4.8,11),ray)
   light.position.set(-2,3.4,-4.7*h);light.rotation.z=.89
   d.s.add(light)
   for(let z of [-7.6,-2.5,2.5,7.6]){
     const x=4.98*h
     for(let k of [-1,1])for(let j=0;j<4;j++){
       d.add(d.dotG,gold,x+.083*k,.65+.17*j,z,.085,.17,.085,0,0,-.63*k,d.brass)
     }
     for(let j of [.23,.31,1.07,1.21])d.cyl(gold,x,j,z,.14,.044,d.brass)
     d.ball(gold,x,1.47,z,.129,.18,.129,d.brass)
     d.soft(0xff7915,x,2.42,z,1.6,1.6,false,PI/2)
   }
 }
}

export function cityDetail(d:SetDesign){
 const blue=0x08f5f7,rose=0xff2273,amber=0xff982b
 // A kinetic hoarding behind the avenue doubles as its vanishing point.
 const logo=new T.ShaderMaterial({
    uniforms:{t:d.time},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
     varying vec2 p;
     uniform float t;
     void main(){
       float r=length(p),a=atan(p.y,p.x);
       float disc=1.-smoothstep(.29,.30,r);
       float cut=step(.24,fract(p.y*24.+.21*t));
       float ring=smoothstep(.997,.999,cos(79.*(r-.34)));
       ring*=step(.8,.5+.5*cos(a*4.+t*.39));
       float bars=smoothstep(.91,.95,cos(88.*a-.31*t))*step(.39,r)*step(r,.43);
       vec3 color=mix(vec3(1.,.01,.12),vec3(1.,.62,.18),smoothstep(-.24,.27,p.y));
       gl_FragColor=vec4(color,.75*disc*cut+.92*bars+.96*ring*step(.31,r));
       #include <colorspace_fragment>
     }
    `
 })
 const steam=new T.ShaderMaterial({
   uniforms:{t:d.time},side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
   vertexShader:`
    varying vec2 f;
    void main(){
      f=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 f;uniform float t;
    void main(){
     float y=f.y;
     float x=f.x-.5-y*(.18*sin(y*6.-t)+.15*sin(y*4.+.7*t));
     float fog=exp(-x*x*5./(.034+y*y))*(.4+.3*sin(x*23.+y*17.-3.*t))*(.75+.24*cos(y*13.-2.*t));
     gl_FragColor=vec4(.32,.67,.84,.28*fog*(1.-y));
     #include <colorspace_fragment>
    }`
 })
 for(let side of [-1,1]){
   const screen=new T.Mesh(new T.PlaneGeometry(7.6,7.6),logo)
   screen.position.set(-1.16*side,3.76,side*-14.4)
   if(side===1)d.s.add(screen)
   d.soft(side===1?0xff2569:0x0e85c1,-1.16*side,3.76,side*-14.55,12,10)
   for(let k of [-1,1]){
      d.box(0x0a142a,4.19*k,2.8,side*-11.5,.63,5.44,1.11)
      d.box(blue,4.19*k,2.8,side*-10.9,.104,4.85,.06,d.flat)
      d.box(rose,4.19*k,2.8,side*-12.1,.104,4.85,.06,d.flat)
   }
   for(let j=-3;j<=3;j++){
      let z=j*5,x=side*4.57
      d.add(d.planeG,0xffffff,x,1.35,z+1.48,1.46,2.7,1,0,.59*-side,0,steam)
      d.box(0x122044,x,.054,z+1.47,.59,.1,1.47)
      for(let i=0;i<8;i++)d.box(0x050d19,x,.111,z+1.02+.127*i,.46,.011,.074)
      d.ball(amber,x+.21*side,.73,z-1.1,.068,.068,.068,d.flat)
      d.soft(0xff3a15,x+.21*side,.73,z-1.11,.81,.81)
   }
 }
}
