import {cottage,dinghy,koi} from './eau'
import {Beds,blade,breeze} from './botany'
import * as T from 'three'
import {Sheet,Grove,col,lerp,pt,add,rand,cos,sin,tau,abs,lighting,glows,dome,tuft,falling,pond,type RGB,type Pt,type Maps,type Frame} from './atelier'

export function giverny(s:T.Scene,art:Maps):Frame{
  const r=rand(177),choice=(a:number[])=>a[Math.floor(r()*a.length)]
  const sky=dome(s,art.giverny)
  s.background=new T.Color(0xdce9da)
  s.fog=new T.FogExp2(0xc0dae6,.026)
  lighting(s,0xfff7f0,0x90cbb4,1.64,0xfff1c8,2.42,-5,6)
  const rim=new T.DirectionalLight(0xd4f9ff,1.4)
  rim.position.set(4,3,-6)
  s.add(rim)
  const wood=new Sheet(), canopies=new Grove(), blooms=new Grove(), grasses=new Sheet()
  const buds=new Beds(), rushes=new Sheet(),pads=new Sheet(), leaves=new Sheet(),dabs=rand(862)
  const sparkles:[Pt,number,RGB][]=[]
  const water=pond(s,art.paint)
  const blur=falling(s,[0xfff4dd,0xffd9de,0xe6d6ff],121)
  // Giverny's arched green footbridge and its reflected rails.
  for(const side of [-1]){
    const curve=(x:number)=>1.62*(1-(x/11)**2)
    const loc=(x:number,h:number,d:number)=>pt(x-2.4,h+curve(x),side*14.6+d)
    for(let j=0;j<60;j++){
      const x=(j/60-.5)*22,xx=x+22/60
      wood.quad(loc(x,0,-1.25),loc(xx,0,-1.25),loc(xx,0,1.25),loc(x,0,1.25),0x8caa80)
      for(const k of [-1,1]){
        const d=k*1.25
        wood.quad(loc(x,-.24,d),loc(xx,-.24,d),loc(xx,.02,d),loc(x,.02,d),0x276661)
        for(const h of [0,.47,1.01]){
          const c=h>.6?0x8fd39d:0x338775
          wood.tube(loc(x,h,d),loc(xx,h,d),.079,.083,c,7)
        }
        if(j%3===0){
          wood.tube(loc(x,-.23,d),loc(x,1.1,d),.089,.083,0x5cb08e)
          wood.tube(loc(x,1.07,d),loc(x,1.17,d),.115,.113,0xb4cd82)
        }
        if(j%12===6) wood.tube(loc(x,-2,d),loc(x,-.17,d),.154,.133,0x2b675f)
      }
    }
  }
  // Bouquets of dabs over a real branch skeleton. The banks recede in layers of colour.
  function tree(x:number,z:number,h:number,w:number,willow:boolean,near=false){
    const base=pt(x,-.36,z), tilt=r(-1.13,1.13), c1=pt(x+tilt*.23,h*.24,z-.39), crown=pt(x+tilt,h*.54,z+.32)
    const bronze=choice([0x665539,0x686a45,0x626c58,0x695544,0x516054])
    wood.tube(base,c1,h*.058,h*.043,bronze,8)
    wood.tube(c1,crown,h*.044,h*.031,bronze,8)
    for(let i=0;i<9;i++){
      const a=i*2.4,l=w*r(.22,1)
      const trunk=i%3===0?c1:crown
      const fork=add(trunk,cos(a)*l*.72,h*.21,sin(a)*l*.75)
      const tip=pt(x+tilt+cos(a)*l,h*r(.69,1.11),z+sin(a)*l)
      wood.tube(trunk,fork,h*.025,h*.012,bronze,6)
      wood.tube(fork,tip,h*.013,h*.0037,bronze,5)
      const swatch=willow?[0xabc66e,0x88b46b,0x91ae69,0xb6d075,0x77985b]:[0x7ac886,0x4a967f,0x29645c,0x7bb55a,0xc3d87a,0x568348]
      const leaf=choice(swatch)
      for(let k=0;k<(near?12:5);k++){
        const b=r(0,tau),size=r(.26,.57)*w
        const p=add(tip,cos(b)*w*.39,r(-.72,.8),sin(b)*w*.39)
        tuft(canopies,p,size,size*r(.73,1.17),col(leaf,r(.61,1.46)),a+k)
      }
      if(willow) for(let k=0;k<(near?10:5);k++){
        const start=add(tip,r(-.56,.56),.22,r(-.54,.54)),l=r(.23,.94)*h
        const c=choice([0xbcd973,0x90be79,0x71a67a,0x9ba850,0xd7de75])
        const len=abs(start[0])<5.44&&abs(start[2])<9.26?Math.max(.22,Math.min(l,start[1]-2.81)):l
        const steps=Math.ceil(len/.2)
        for(let j=0;j<steps;j++){
          const t=j/steps,w=.16*(1-.66*t)
          const p=add(start,.16*sin(5*t+a),-len*t,.27*sin(t*3+k))
          const q=add(p,.02*cos(t*5+a),-.21,.03*cos(t*3+k))
          leaves.quad(add(p,-.011,0,0),add(p,.011,0,0),add(q,.008,0,0),add(q,-.008,0,0),col(c,.61))
          const tip=add(p,r(-w,w),-.29,.104*sin(t*22+a))
          blade(leaves,p,tip,dabs(.015,.036),j*.67,col(c,r(.57,1.65)),.045)
        }
      }
    }
  }
  for(let i=0;i<=128;i++){
    const a=tau*i/128,h=14+3*sin(a*18)+4*sin(a*7)
    const j=wood.vert([sin(a)*39,-1,cos(a)*39],0x356b63,i/7,0)
    wood.vert([sin(a)*39,h,cos(a)*39],0x739e90,i/7,h*.26)
    if(i)wood.face(j-2,j,j+1,j-1)
  }
  for(let i=0;i<49;i++){
    const a=tau*i/49,R=r(22,29)
    tree(sin(a)*R,cos(a)*R,r(5.6,15.4),r(3.3,5.7),false)
  }
  for(const [x,z,h,w] of [[-8,-7,8.2,3.7],[9.6,-8.6,7.6,3.1],[-10.9,3.71,6.9,2.74],[9.6,9.6,8.5,3.2],[8.53,2.61,6.89,2.28],[-7.2,10.91,8.11,2.74]]){
    tree(x,z,h,w,true,true)
  }
  for(let i=0;i<550;i++){
    const a=r(0,tau),R=r(17.8,24.1),h=r(.63,2.85)
    tuft(canopies,[sin(a)*R,h*.31,cos(a)*R],r(1.9,3.2),h,choice([0x8bbb68,0x55825f,0x8aa882,0xb7c655,0x76a66a,0x8ac36a]),a)
  }
  // Lily pads rest just above the water. Seed cups and alternating layers of curved petals.
  function lily(x:number,y:number,z:number,w:number,c:number,a:number) {
    const h=dabs(.008,.018), near=(abs(x)<8.7&&abs(z)<12)
    const n=near?23:10
    const fan=(t:number,d:number)=>pt(x+cos(t)*w*d,y+h*d*d*(.83+.32*cos(t*5)),z+sin(t)*w*.86*d)
    const mid=pads.vert([x,y,z],col(c,.65),.5,.5)
    const gap=dabs(.146,.38)
    for(let j=0;j<=n;j++){
      const b=a+(tau-gap)*j/n,f=dabs(.946,1.019)
      const q=fan(b,f)
      const tone=col(c,dabs(.91,1.35))
      const k=pads.vert(q,tone,.5+.48*cos(b),.5+.48*sin(b))
      if(j)pads.face(mid,k-1,k)
      if(near&&j%3===1){
        const root=add(fan(b,.079),0,.005,0)
        grasses.tri(root,add(fan(b-.026,.91),0,.007,0),add(fan(b+.026,.92),0,.007,0),col(c,1.45))
      }
    }
    pads.disk(x,y-.004,z,w*1.03,w*.88,0x2f6a68,near?14:8,a,gap)
  }
  for(let k=0;k<175;k++){
    const cx=r(-17,17),cz=r(-22,22)
    for(let i=0;i<15;i++){
      const x=cx+r(-1.45,1.45),z=cz+r(-1.45,1.45),w=r(.105,.37)
      if(x>-3.81&&x<5.71&&abs(z)<9.47)continue
      const c=choice([0x77bd81,0x568967,0x9ab971,0x799e6d,0x9ec892,0xbfcf8b,0x64998a])
      const h=r(-.009,.016)
      const a=r(0,tau)
      lily(x,h,z,w,c,a)
      if(r()<.23)buds.add('lily',[x,h+.031,z],w*.58,choice([0xeb5685,0xf6b2ca,0xec84a3,0xe8dee5,0xe9becb]),dabs(.01,.28),a)
    }
  }
  for(let i=0;i<3000;i++){
    const x=r(-18,18),z=r(-21,21),c=choice([0xa2dacb,0xdce3b2,0x82afb5,0x89c8ce,0xd4dbe4])
    if(x>-3.85&&x<5.74&&abs(z)<9.37)continue
    grasses.disk(x,-.014,z,r(.039,.33),r(.009,.036),c,5,r(0,.17))
    if(i%17===0) sparkles.push([[x,.017,z],r(.078,.22),0xfffce5])
  }
  // Stone landing, with brushy shadows under the lakeside trees.
  s.userData.walkBounds=[-3.28,5.09,-8.93,8.93]
  s.userData.blocks=[[-3.72,0,.25,9.47],[5.57,0,.25,9.47]]
  const ground=new Sheet()
  const grid=108
  for(let i=0;i<=grid;i++)for(let j=0;j<=grid;j++){
    const u=i/grid,v=j/grid
    const z=(v-.5)*18.67, x=-3.65+.11*sin(z*2.2)+(9.29+.21*cos(z*1.55))*u
    const d=abs(x-1.23+.92*sin(z*.45))
    const light=.95+.23*sin(x*2.7+z*1.53)+.12*cos(x*2.42-z*3.41)+r(-.17,.2)
    const c=lerp(0xe7d7ac,0x638958,(d-1.26)*.74+r(-.1,.18))
    const id=ground.vert([x,.006,z],col(c,light),x*.23,z*.23)
    if(i&&j)ground.face(id-grid-2,id-grid-1,id,id-1)
  }
  // Iris beds and roses. Colour comes in clusters as in the paintings.
  for(let i=0;i<97;i++){
    const z=r(-9.26,9.26),x=i%2===0?-3.54+r(-.17,.34):5.41+r(-.23,.23)
    const high=abs(z+5)<2.36&&x>0
    const h=high?.21:r(.29,.66)
    const tint=choice([0xff7299,0xb894ef,0xf94471,0xfff889,0xc994e8,0xffe2e8])
    tuft(canopies,[x,h*.24,z],r(.36,.66),h*.72,choice([0x729b62,0x64865e,0x568a68,0x659b5e]),z)
    for(let k=0;k<14;k++){
      const p=pt(x+r(-.31,.38),.01,z+r(-.4,.4))
      const a=r(0,tau),l=r(.64,1.64)*h
      const c=choice([0xa2c863,0x39855e,0x6a9f4d,0x30715e])
      blade(rushes,p,add(p,.24*cos(a),l,.24*sin(a)),dabs(.024,.063),a,c,l*.19)
      if(k%3===0){
        const P=add(p,0,l,0)
        grasses.tube(p,P,.009,.007,c,3)
        buds.add(k%2?'iris':'aster',P,dabs(.071,.144),tint,dabs(.28,1.05),a)
        for(let j=0;j<3;j++){
          const t=a+j*2.4,q=add(p,0,l*(.15+j*.16),0)
          blade(rushes,q,add(q,.14*cos(t),.096,.14*sin(t)),.039,t+1.58,c,.041)
        }
      }
    }
  }
  for(let i=0;i<2400;i++){
    const x=r(-3.54,5.42),z=r(-9.17,9.17)
    const c=choice([0x9ea070,0xe4cc91,0xffefc1,0xbf9b64,0xe1dcae])
    grasses.disk(x,.012,z,r(.013,.066),r(.012,.027),col(c,r(.46,.89)),7)
  }
  for(let i=0;i<293;i++){
    const z=r(-8.16,8.16),x=(i%2===0?-3.18:5.03)+r(-.12,.18)
    const p=pt(x,r(.09,.33),z)
    const c=choice([0xffb54f,0xe4577d,0xd781ab,0xf0aa9a,0x7381c8,0xffef91])
    buds.add(i%2?'iris':'aster',p,r(.05,.114),c,dabs(.12,.97),i*2.4)
    grasses.tube([x,.013,z],p,.008,.006,0x39806c,3)
  }
  // Irises spill from the ends of the landing. The rail only carries wisteria along its far side.
  for(const side of [-1,1])for(let i=0;i<52;i++){
    const x=dabs(-3.44,5.13),z=side*dabs(9.02,9.35),h=dabs(.17,.41)
    const p=pt(x,0,z),a=dabs(0,tau),q=add(p,.061*cos(a),h,.052*sin(a))
    grasses.tube(p,q,.006,.004,0x517c38,3)
    for(let j=0;j<4;j++)blade(rushes,p,add(p,.23*cos(j*2.37+a),h*.8,.16*sin(a+j*2.37)),.03,j+a,0x779457,.053)
    buds.add('iris',q,dabs(.066,.119),i%2?0xec8282:0xcaa4ff,dabs(.18,.92),a)
  }
  for(let j=0;j<95;j++){
    const x=dabs(-10,10),h=1.62*(1-(x/11)**2)+.989,z=-15.87
    const length=dabs(.11,.57)
    for(let k=0;k<4;k++){
      const w=.11*(1-k*.133)
      tuft(blooms,[x-2.4+.043*sin(k),h-length*k/4,z],w,w*1.41,k===0?0x76a65d:k%2?0xaa8bd9:0xe8c7f5,x)
    }
  }
  for(const side of [-1,1])for(let j=0;j<440;j++){
    const z=dabs(-9.28,9.28)
    const x=(side<0?-3.63:5.54)+dabs(-.18,.15)
    const p=pt(x,-.023,z)
    const t=dabs(0,tau)
    const q=add(p,dabs(-.22,.24),dabs(.1,.44),dabs(-.23,.24))
    blade(rushes,p,q,dabs(.024,.049),t,dabs()<.37?0x9aab59:0x56734b,.12)
    if(j%4===0){
      const w=dabs(.074,.213)
      wood.tube(p,add(p,.051,.074,.015),w,.86*w,0x798670,8)
      grasses.disk(x+.051,.051,z+.015,.86*w,.86*w,0x7f906c,8)
    }
  }
  cottage(s,art,canopies,blooms)
  const ripple=koi(s), boat=dinghy(s,art)
  buds.mount(s)
  pads.mount(s,art.paint)
  const leafWind=breeze(leaves,s,.075),bent=breeze(rushes,s,.063)
  const path=ground.mount(s,art.paint)
  const pool={value:0}
  path.material.onBeforeCompile=shader=>{
    shader.uniforms.sunTime=pool
    shader.fragmentShader='uniform float sunTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',[
      '#include <map_fragment>',
      'vec2 q=vMapUv;float t=sunTime;float shade=texture2D(map,.23*q+vec2(.014*sin(t*.59),.007*sin(q.y+t*.39))).r;',
      'float dapple=smoothstep(.37,.77,shade+.08*sin(4.2*q.x));',
      'diffuseColor.rgb*=mix(vec3(.59,.728,.85),vec3(1.29,1.21,1.05),dapple);'
    ].join('\n'))
  }
  wood.mount(s,art.paint)
  canopies.mount(s,art.leaves,{alphaTest:.34})
  blooms.mount(s,art.blossom,{alphaTest:.35})
  grasses.mount(s)
  const flash=glows(s,sparkles,.069)
  return (t,c)=>{ripple(t);boat(t);pool.value=t;leafWind(t);bent(t);canopies.sway(t);blooms.sway(t);sky(t,c);water(t,c);blur(t,c);flash(t,c)}
}
