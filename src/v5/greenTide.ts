import * as T from 'three'
import {Inlay,Workshop,TAU,PI,abs,max,sin,cos,pt,color,add,oval,type P} from './workshop'
import {paintWind,disk,line,stroke} from './greenCraft'
import {blossomBoughs} from './greenBough'

const blue=0x102a45,gold=0xeab34f

// Paint both sides of the open windsock from one block. All contours are
// drawn in the fabric's own coordinates, including the rows of overlaid
// wave scales. The atlas gets a normal mip chain for distant portals.
function woodblock(space:Workshop){
 const sheet=document.createElement('canvas')
 sheet.width=1024;sheet.height=512
 const g=sheet.getContext('2d')!,r=space.random
 for(let j=0;j<2;j++){
   g.save();g.translate(0,256*j)
   g.beginPath();g.rect(0,0,1024,256);g.clip()
   const ink='#112840',white='#fff0c8',yellow='#ecb454',red='#c63523'
   const body=j?'#cd311e':'#124264',rim=j?'#8a1f22':'#0b203b',light=j?'#ff8051':'#4b9ab1'
   const belly=g.createLinearGradient(0,3,0,249)
   belly.addColorStop(0,rim);belly.addColorStop(.3,body);belly.addColorStop(.63,light)
   belly.addColorStop(.82,j?'#ffb56c':'#77b6b6');belly.addColorStop(1,white)
   g.fillStyle=belly;g.fillRect(0,0,1024,256)
   // Tail rays are printed first, then the scales overlap their roots.
   for(let k=-11;k<=11;k++){
     const tone=[ink,body,white,rim,light,yellow][(k+12)%6]
     line(g,[[783,127+7*k],[878,128+9*k],[1048,128+16*k]],k%3?7:13,tone,1)
   }
   for(let k=12;k>=0;k--)for(let row=-1;row<=8;row++){
     const cx=278+46*k+23*(row&1),cy=15+row*34
     const edge=.64+.28*sin(PI*row/8)
     const colour=j?(k+row)%5===0?'#ee5230':'#bb2322':(k+row)%5===0?'#266e91':'#164268'
     const outside=row>=6?white:row<=1?rim:colour
     disk(g,cx,cy,57,24,0,outside,.91)
     for(const [off,lineWidth,tone] of [[56,6,ink],[49,4,white],[35,3,light],[25,2,white]] as const){
       g.lineWidth=lineWidth;g.strokeStyle=tone;g.globalAlpha=edge
       g.beginPath();g.ellipse(cx-8,cy,off,off*.43,0,-1.33,1.33);g.stroke()
     }
     g.globalAlpha=1
     if((k+row)%3===1)disk(g,cx+23,cy,5,4,0,yellow,.89)
   }
   for(const [cx,rx,tone] of [[124,211,ink],[128,196,yellow],[128,182,white],[136,162,rim],[112,172,body]] as const){
     disk(g,cx,123,rx,212,0,tone,1)
   }
   for(let k=0;k<5;k++){
      const z=28+k*49
      g.strokeStyle=k===2?yellow:white;g.lineWidth=5
      g.beginPath();g.moveTo(208,z-23);g.quadraticCurveTo(283,z,218,z+23);g.stroke()
      g.strokeStyle=ink;g.lineWidth=3;g.stroke()
   }
   for(const [rad,tone] of [[77,ink],[70,white],[58,red],[48,yellow],[43,ink],[28,'#081620']] as const){
      disk(g,138,127,rad,rad*.739,0,tone,1)
   }
   disk(g,114,113,13,9,0,'#fff9dc',1)
   disk(g,156,140,6,4,0,'#fff9dc',1)
   g.lineWidth=8;g.strokeStyle=white
   g.beginPath();g.moveTo(37,184);g.quadraticCurveTo(133,226,204,187);g.stroke()
   g.lineWidth=4;g.strokeStyle=yellow;g.stroke()
   for(const [x,w,colour] of [[0,45,ink],[6,29,white],[11,17,red],[31,5,yellow]] as const){
     g.fillStyle=colour;g.fillRect(x,0,w,256)
   }
   for(let k=0;k<1321;k++){
     const x=r(0,1024),z=r(0,256)
     g.fillStyle=k%3===0?'#fff9db21':'#2e17291c'
     g.fillRect(x,z,r(.75,9.69),r(.41,1.52))
   }
   g.restore()
 }
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.flipY=false
 return map
}

type Carp={p:P,l:number,red:boolean,id:number}
const motion=`
  float u=paint.r,seed=paint.b;
  float angle=2.76*clock-7.43*u+.41*seed;
  float pressure=.86+.14*sin(1.73*clock+seed);
  float flex=u*(.38+.62*u);
  p.y+=flex*(.168*sin(angle-.73)+.116*cos(clock*1.37+seed));
  p.z+=flex*pressure*(.41*cos(angle)+.14*sin(angle*1.69));
  p.x+=u*.052*sin(angle*.7);
  norm.xy=mat2(1.,.186*u*cos(angle),-.186*u*cos(angle),1.)*norm.xy;
 `
function carp(space:Workshop,fish:Carp[]){
 const sails=new Inlay(),fins=new Inlay(),shade=new Inlay()
 for(const {p,l,red,id} of fish){
   const at=(t:number,a:number,h=0)=>{
     const tail=max(0,(t-.806)/.194)
     const radius=(.087+.039*sin(PI*(t*1.23+.16))-.039*t+.105*tail**1.39)
     const wave=.0025*sin(5*a+9*t)+.002*sin(11*a-4*t)+.003*sin(19*a+11*t)
     const r=l*(radius+wave)
     const cut=1-.129*tail*(1-abs(cos(a))**1.6)
     return add(p,-l*t*cut,l*(.054*t+.015*sin(TAU*t))+(r+h)*cos(a),.14*l*t+(.93*r+h)*sin(a)*(1-.75*tail))
   }
   const uv=(u:number,v:number)=>new T.Color(u,(red?.5:0)+.006+.488*v,id)
   sails.surface(42,20,(u,v)=>[at(u,v*TAU),uv(u,1-abs(v*2-1))])
   // Pectoral lobes and dorsal cloth fins flare away from the tube.
   for(const side of [-1,1]){
      fins.surface(10,5,(u,v)=>{
        const t=.283+.123*u+(.182+.042*sin(PI*u))*v
        const a=side*(1.64+.56*u+.06*v)
        const d=l*(-.004+.046*v+.027*sin(PI*u)*sin(PI*v))
        return [at(t,a,d),new T.Color(t,.17*v+.83*u,id)]
      })
   }
   fins.surface(13,4,(u,v)=>{
      const t=.34+.26*u+.039*v
      return [at(t,0,l*(.005+.049*v*sin(PI*u)**.54)),new T.Color(t,.43*u+.57*v,id)]
   })
   shade.surface(32,4,(u,v)=>[at(u,v*PI),new T.Color(u,v,id)])
 }
 const skin=paintWind(space,sails,'鯉幟 · 青海波',motion,`
   c=texture2D(washi,paint.rg).rgb;
   float dry=.71+.31*max(.0,n.y)+.143*max(.0,dot(n,normalize(vec3(-.3,.8,.52))));
   float grazing=1.-clamp(dot(n,v),.0,1.);
   c*=dry+.13*sin(39.*paint.g+3.14*paint.r);
   c=mix(c,vec3(.014,.018,.05),smoothstep(.74,.95,grazing)*.76);
   if(!gl_FrontFacing)c*=.39;
 `,{header:'uniform sampler2D washi;',uniforms:{washi:{value:woodblock(space)}}})
 skin.geometry.boundingSphere!.radius+=.42
 paintWind(space,fins,'鯉幟 · silk fins',motion,`
    vec3 indigo=vec3(.023,.171,.277),crimson=vec3(.79,.066,.034);
    float t=paint.g;
    c=mix(indigo,crimson,step(.5,mod(paint.b,2.)));
    float ray=abs(sin(t*32.2));
    c=mix(c,vec3(1.,.79,.45),.71*(1.-smoothstep(.113,.21+fwidth(ray),ray)));
    c=mix(c,vec3(.074,.051,.11),smoothstep(.31,.36,abs(t-.5)));
    c*=.71+.28*abs(n.y)+.31*sin(t*3.14159);
 `)
 paintWind(space,shade,'Carp · passing shadow',motion+`
    p.xz+=vec2(-.63,.56)*p.y;
    p.y=.012;
 `,`
    c=vec3(.069,.034,.062);
    opacity=.193*smoothstep(0.,.117,min(paint.g,1.-paint.g))*(1.-smoothstep(7.96,8.5,abs(wp.z)));
 `,{transparent:true}).frustumCulled=false
}

function masts(space:Workshop){
 const {floor,paints:iron,metal,lights}=space,g=floor.paper
 const fish:Carp[]=[]
 const ribbons=new Inlay()
 for(const [index,[x,z,height,size]] of [[4.86,-.837,4.67,1],[4.86,6.726,4.25,.793]].entries()){
   const mast=(y:number)=>pt(x,y,z)
   if(index===0){
     iron.box(mast(.619),[.197,1.179,.197],0xba391f)
     iron.box(mast(1.16),[.256,.078,.256],blue)
     metal.box(mast(1.209),[.227,.021,.227],gold)
   }
   iron.rod(mast(1.213),mast(height+.12),.061,blue,12,.036)
   for(const y of [1.28,1.44,height-.13,height+.09]){
     metal.disk(mast(y),.081,.046,gold,10)
   }
   const top=mast(height+.21)
   metal.bead(top,.087,gold)
   for(let j=0;j<8;j++){
     const a=TAU*j/8
     const end=add(top,.2*cos(a),.2*sin(a),0)
     metal.rod(top,end,.01,gold,4)
     lights.rod(add(top,.124*cos(a),.124*sin(a),0),end,.013,0xffda6b,5,.031)
   }
   metal.hoop(top,.154,.011,gold,[0,0,0],20)
   for(const red of [false,true]){
     const l=(red?1.84:2.41)*size
     const y=height-(red?1.31:.48)*size
     const p=pt(x-.396,y,z)
     const id=index*2+Number(red)
     fish.push({p,l,red,id})
     const start=mast(y+.086)
     metal.disk(start,.071,.053,gold,12)
     for(let j=0;j<5;j++){
        const a=TAU*j/5
        iron.rod(start,add(p,0,.105*l*cos(a),.098*l*sin(a)),.0057,blue,4)
     }
     metal.hoop(p,.103*l,.011,gold,[0,PI/2,0],24)
   }
   for(let j=0;j<4;j++){
     const tone=[0xe74922,0xffcb56,0x85c3c3,0xfaf4d6][j]
     const length=(1.97+.187*cos(4.1*j))*size
     ribbons.surface(20,2,(u,v)=>{
       const q=add(mast(height-.12),-u*length,.041*u+u*.068*j+.043*(v-.5),u*size*.09*(j-2))
       return [q,color(tone,.68+.28*v)]
     })
   }
   line(g,[[x,z],[x-.63*height,z+.56*height]],.114,'#30172e',.21)
   line(g,[[x,z],[x-.63*height,z+.56*height]],.057,'#241f31',.16)
   disk(g,x-.63*height,z+.56*height,.13,.095,.6,'#2c1830',.19)
 }
 paintWind(space,ribbons,'鯉幟 · 吹流し',`
   float seed=floor(float(gl_VertexID)/63.);
   float u=mod(float(gl_VertexID),21.)/20.;
   p.y+=u*(.168*cos(clock*2.63-7.2*u+seed*.244)+.041*sin(13.*u-clock*4.14));
   p.z+=u*(.29*sin(clock*2.7-5.*u+seed*.34));
 `,`
   c*=.88+.21*abs(dot(n,v));
 `)
 carp(space,fish)
}

function lanterns(space:Workshop){
 const {floor,lights,metal,random:r}=space
 const g=floor.paper
 for(const sign of [-1,1])for(let k=0;k<4;k++){
    const z=-8.43+k*5.052,x=4.43*sign,h=2.472
    const p=pt(x,h,z)
    const paper=0xffb343
    const crest=(a:number,d:number,off:number,b:number)=>add(p,sin(b)*(.228+off)+d*cos(b)*cos(a),d*sin(a),cos(b)*(.228+off)-d*sin(b)*cos(a))
    for(const heading of [0,PI,-sign*PI/2]){
      // A small chrysanthemum mon on each paper lantern.
      for(let j=0;j<12;j++){
         const theta=TAU*j/12
         lights.surface(2,1,(u,v)=>[
           crest(theta+(v-.5)*.44*sin(PI*u),.026+.098*u,.006,heading),u?0x75241e:0x9e3722
         ])
      }
      lights.bead(crest(0,0,.006,heading),.026,paper,[0,0,0],true)
    }
    for(const y of [-.276,.276])metal.hoop(add(p,0,y,0),.172,.007,gold,[PI/2,0,0],14)
    space.lamps.push([p,.977,0xff8945,.77])
    // Project the post, the cap and the paper body along the low sun.
    const sx=x-.63*sign*h,sz=z+.56*h
    line(g,[[4.86*sign,z],[sign*3.16,z+1.55],[sign*2.57,z+1.57]],.133,'#2d1731',.21)
    line(g,[[sign*2.63,z+1.53],[sx,sz]],.048,'#291736',.162)
    oval(g,sx,sz,.49,.35,.62,'#311738',.37,.49)
    disk(g,sx,sz,.277,.217,-sign*.64,'#321832',.161)
    oval(g,4.16*sign,z,.91,1.28,.37,'#ff8740',.34,.25)
    for(let j=0;j<17;j++){
      const x0=sign*r(2.99,4.61)
      stroke(g,x0,z+r(-1.02,1.26),r(.079,.48),.013,r(-.071,.071),'#ffcc79',.16)
    }
 }
}

export function tideGarden(space:Workshop){
 const {floor,random:r}=space,g=floor.paper
 for(const [x,z,w] of [[-3.31,.16,2.34],[2.51,-1.3,1.66],[-1.3,3.19,1.61],[3.62,2.31,2.12],[-1.87,-5.61,1.53],[.87,6.49,2.06]]){
    oval(g,x,z,w,w*1.09,-.45,'#2b1c3a',.219,.57)
    for(let j=0;j<76;j++){
       const theta=r(0,TAU),d=w*r(.04,.92)
       const lx=x+d*cos(theta),lz=z+.76*d*sin(theta)
       const sun=r()<.34
       const width=r(.098,.32)
       oval(g,lx,lz,width*1.31,width,-.37,sun?'#ffcf87':'#1d1f39',r(.16,.36),.49)
       if(j%3===0)stroke(g,lx,lz,width,width*.41,theta,'#321d36',.22)
    }
 }
 blossomBoughs(space,[
  [[-10.91,-.09,-5.8],[-9.48,.58,-5.74],[-8.51,1.54,-4.54],[-6.99,2.27,-3.89],[-5.72,3.13,-2.63],[-5.41,3.82,-1.66],[-4.59,4.08,-1.34],[-3.83,3.92,-1.14],[-3.11,4.28,-1.09],[-2.24,4.31,-1.48],[-1.54,4.84,-1.24]],
  [[-11.18,-.03,3.85],[-9.85,.44,4.21],[-7.81,1.31,5.47],[-6.76,2.71,5.79],[-5.12,3.18,5.38],[-4.69,3.79,4.94],[-3.42,3.54,4.41],[-2.84,3.57,4.24],[-2.24,4.29,4.51]],
 ])
 lanterns(space);masts(space)
 return space.finish('VII · 五月长风',.86,1.08,.0095)
}
