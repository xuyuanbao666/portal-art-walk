import * as T from 'three'
import {Inlay,Workshop,PI,TAU,cos,sin,mix,color,oval,pt,add,exp,max,min,abs} from './workshop'
import {paintWind,frame,stroke,disk} from './greenCraft'

// The margins of the stone landing are flooded, with a stepped green bank.
// Keep the threshold and the portrait on the dry, raised part of the path.
const bulge=(z:number,w:number)=>exp(-(z*z)/(w*w))
const bank=(side:number,z:number)=>{
 const shore=side<0?-3.54:5.39
 const pool=side<0?1.39+.89*bulge(z+2.7,2.44)+.48*bulge(z-.11,1.71)-.48*bulge(z-4.85,1.32)
                    :1.87+1.17*bulge(z-.96,2.34)-1.3*bulge(z+5,1.61)-.22*bulge(z-4.91,1.4)
 const width=(pool+.15*sin(1.86*z+side)+.055*sin(6.4*z)+.041*sin(11.73*z))*min(1,(9.13-abs(z))*.98)
 return shore-side*width
}
function shallows(space:Workshop){
 const {random:r}=space
 const water=new Inlay(),reeds=new Inlay()
 for(const side of [-1,1]){
   water.surface(4,212,(s,t)=>{
      const z=side*(9.04-18.08*t),x=bank(side,z)*(1-s)+(side<0?-3.58:5.58)*s
      // The near rim darkens under grass. Its depth cue remains in the
      // vertex stream so the fragment only needs a single material pass.
      return [[x,.027,z],new T.Color(s,side<0?1:0,0)]
   })
   for(let j=0;j<76;j++){
      const z=r(-8.81,8.81),x=bank(side,z)-side*r(-.053,.143)
      const w=r(.033,.139),h=w*r(.23,.58)
      const tone=mix(0x214e50,0xd9c88c,r(.11,.58))
      oval(space.floor.paper,x,z,1.69*w,2.37*w,.14,'#133e41',.63,.48)
      reeds.surface(7,3,(u,v)=>{
        const k=TAU*u,d=w*sin(PI*v)*(1+.17*cos(2*k+.79*z)+.08*sin(3*k+.31*z))
        return [[x+d*cos(k),.012+h*(1-2*v)+.13*d*sin(k+2.2*z),z+d*1.51*sin(k)],color(tone,.51+.43*cos(PI*v)+.14*cos(k))]
      })
      if(j%2===0){
       for(let l=0;l<5;l++){
         const a=l*2.401+z,bend=r(.06,.27),height=r(.084,.311)
         const shade=mix(0x17634e,0x9ebe60,r())
         reeds.surface(3,1,(t,u)=>{
           const d=.033*(2*u-1)*(1.05-t)
           const p=pt(x+bend*t*cos(a)-d*sin(a),.018+height*1.23*t-.69*t*t*height,z+bend*t*sin(a)+d*cos(a))
           return [p,color(shade,.28+.62*t+.31*u)]
         })
       }
      }
   }
 }
 // Reuse the single pond reflection prepared by PortalRenderer. These
 // uniforms are references, so a low-quality pass can simply leave it off.
 const uniforms=space.scene.userData.reflector.material.uniforms
 const sheet=paintWind(space,water,'Giverny · flooded edges',`
    projection5=projectionMatrix*modelViewMatrix*vec4(p,1.);
 `,`
    vec2 a=wp.xz;
    float depth=paint.r;
    float t=clock;
    vec2 q=vec2(sin(a.x*3.2+a.y*1.26+.74*t),cos(a.y*4.3+.59*t));
    vec2 wave=sin(a*vec2(8.,14.)+q+vec2(.82,-1.36)*t);
    vec3 dab=texture2D(poolBrush,a*vec2(.236,.43)+.014*wave+.019*q).rgb;
    float h=.31+.23*wave.y+.18*sin(a.y*21.+1.24*t+1.73*q.x+.37*wave.x)+.27*dab.r;
    vec3 pool=mix(vec3(.012,.131,.215),vec3(.166,.491,.537),h);
    pool=mix(pool,vec3(.105,.24,.109),.48*q.y*q.y);
    float phase=fract(t*.264+.215*floor((a.y+8.)*.25));
    float d=length(vec2((depth-.52)*1.66,mod(a.y+8.,4.)-2.));
    float ring=exp(-abs(d-.84*phase)*116.)*phase*(1.-phase);
    float ripple=cos(43.*a.y+2.27*wave.x+1.7*q.y+t*1.73);
    vec2 offset=vec2(.004,.013)*(q*.37+wave*.47+vec2(ring,ripple*.31)+.86*(dab.rg-.52));
    if(mirrored>.001){
      vec2 uv=projection5.xy/projection5.w*.5+.5;
      uv.y=1.-uv.y;
      vec3 reflection=texture2D(poolSky,clamp(uv+offset,.001,.999)).rgb;
      pool=mix(pool,reflection,mirrored*(.4+.32*pow(1.-v.y,3.)));
    }
    float shadow=smoothstep(.0,.16,depth)*smoothstep(0.,.31,1.-depth);
    float gleam=smoothstep(.68,.98,h+.23*ripple)*smoothstep(.44,.85,dab.r);
    c=pool*(.68+.58*dab)*mix(vec3(.18,.36,.43),vec3(1.),shadow)+vec3(.71,.74,.62)*(.39*gleam+ring);
    c+=vec3(.59,.78,.81)*.18*dab.r*(1.-smoothstep(.0,.013,abs(depth-.021-.008*q.x)));
 `,{
    vertex:'varying vec4 projection5;',
    header:'varying vec4 projection5;uniform float mirrored;uniform sampler2D poolSky,poolBrush;',
    uniforms:{poolSky:uniforms.reflectTex,mirrored:uniforms.mirror,poolBrush:uniforms.paint}
 })
 sheet.material.side=T.FrontSide
 paintWind(space,reeds,'Giverny · mosses and rushes',`
   p.x+=max(0.,p.y-.046)*.19*sin(clock*1.45+p.z*1.33);
 `,`
   float rough=texture2D(granulation,wp.xz*.87).r;
   c*=(.68+.47*rough)*(.68+.63*max(0.,dot(n,normalize(vec3(-.4,.83,.52)))));
   c+=vec3(.032,.041,.035)*pow(1.-clamp(dot(v,n),0.,1.),3.);
 `,{header:'uniform sampler2D granulation;',uniforms:{granulation:uniforms.paint}})
}

// Porcelain lips, radial pleats and pearl-like dew. The leaves are slightly
// dished, with real notches, and each blossom opens to its own angle.
function nympheas(space:Workshop){
 const {random:r}=space
 const pads=new Inlay(),flowers=new Inlay(),sha=new Inlay(),beads=new Inlay()
 const pleats:number[]=[],tepal:number[]=[]
 const clusters=[
   [-2.83,1.38,.351],[-2.4,.68,.262],[-2.87,-.2,.191],[-1.95,-2.31,.369],[-2.43,-2.58,.273],
   [-2.99,-5.19,.386],[-2.33,-5.81,.223],[-2.73,4.04,.324],[-2.58,6.37,.26],
   [3.24,.79,.373],[3.88,.38,.24],[3.07,.046,.186],[4.34,-1.63,.326],[3.95,-2.04,.236],
   [4.78,-4.88,.237],[4.29,4.02,.347],[3.78,4.41,.232],[4.24,6.98,.281],
 ]
 for(const [j,[x,z,w]] of clusters.entries()){
   for(let k=0;k<4;k++){
     const a=2.4*k+1.72*j
     const radius=k?r(.127,.292):w*1.15
     const dx=k?(.23+radius)*cos(a):0,dz=k?(.231+radius)*sin(a):0
     if(k&&(x<0?x+dx+.87*radius>bank(-1,z+dz):x+dx-.87*radius<bank(1,z+dz)))continue
     const y=k?r(.039,.064):.078,h=r(.016,.045),b=r(.1,.53)
     const green=mix(0x247873,0x9abb56,r())
     const loc=(t:number,d:number)=>pt(x+dx+cos(t)*d*radius,y+h*d*d*(1+.36*sin(6*t))+d*.021*cos(t+a),z+dz+sin(t)*d*radius*.92)
     pads.surface(24,2,(u,v)=>{
       const t=a+u*(TAU-b)
       pleats.push(u,v)
       return [loc(t,v),color(green,.54+.51*v+.13*cos(9*t))]
     })
     sha.surface(12,2,(u,v)=>[
       [x+dx+radius*1.16*v*cos(u*TAU),.031,z+dz+radius*v*sin(u*TAU)],
       new T.Color(v,0,0)
     ])
     if(!k)for(let m=0;m<3;m++){
       const o=loc(a+TAU*r(.15,.84),r(.68,.94)),s=r(.007,.021)
       beads.bead(add(o,0,s*.37,0),[s,.76*s,s],0xa1dec8,[0,0,0],true)
     }
   }
   const centre=pt(x,.134,z)
   const f=frame(centre,w,r(-.57,.57),r(1.19,1.55))
   const az=r(0,TAU)
   const pink=[0xff729a,0xffb6bf,0xffefc1,0xff80b5,0xf3a1dc,0xffdee9][j%6]
   const tight=j%5===2
   const point=(t:number,d:number,h:number)=>f(d*cos(t),d*sin(t),h)
   for(let k=0;k<22;k++){
     const row=k<9?0:k<17?1:2,angle=az+k*2.39996
     const lift=.27+row*.27+r(-.08,.08)+(tight?.53:0)
     const radius=(1.02-.267*row)*r(.87,1.04)*(tight?.57:1)
     const width=r(.246,.396)*(1+.15*row)
     const tone=mix(pink,0xffefdc,r(.02,.41))
     flowers.surface(5,2,(u,v)=>{
       const arc=sin(PI*u),k=v*2-1
       const a=angle+k*width*arc**.65
       const height=lift*u**1.79-.046*arc+.139*arc*k*k+.012*row
       const p=point(a,.051+radius*u,height)
       tepal.push(u,v)
       const base=mix(0xe14d7a,tone,min(1,.21+1.06*u))
       return [p,mix(base,0xfff5ea,.32*u+.27*arc*(1-k*k))]
     })
   }
   flowers.bead(add(centre,0,.043,0),[w*.205,w*.161,w*.19],0xe48417,[0,0,0],true)
   for(let k=0;k<12;k++){
     const a=az+TAU*k/12,d=r(.12,.225)
     const height=r(.29,.43)
     flowers.surface(4,1,(u,v)=>[add(point(a,.078+(d-.078)*v,.067+(height-.067)*v),w*.022*cos(TAU*u),0,w*.022*sin(TAU*u)),v?0xffdc41:0xf88718])
   }
   while(tepal.length<flowers.count*2)tepal.push(.5,.5)
   if(j%3===0)space.lamps.push([add(centre,-.036,.26*w,0),w*1.67,0xffb66e,.26])
 }
 const tilt='p.y+=.0037*sin(1.33*clock+2.1*p.x+.8*p.z);'
 paintWind(space,sha,'Lily shade','',`
    c=vec3(.003,.044,.063);opacity=.62*(1.-smoothstep(.38,1.,paint.r));
 `,{transparent:true})
 const blade=paintWind(space,pads,'Nymphaea · wax leaves',tilt+'leaf=uv;',`
   vec3 l=normalize(vec3(-.27,1.,.61));
   float peak=pow(max(0.,dot(n,normalize(v+l))),52.);
   float radius=leaf.y;
   float arc=leaf.x*32.93+.26*radius;
   float vein=abs(sin(arc));
   float ridge=1.-smoothstep(.007,.047+fwidth(arc),vein);
   ridge*=smoothstep(.04,.27,radius)*(1.-smoothstep(.91,1.,radius));
   c*=.69+.41*max(0.,dot(n,l))+.14*ridge-.06*cos(arc*4.);
   c+=vec3(.18,.26,.29)*peak+vec3(.106,.094,.037)*ridge;
   c+=vec3(.118,.133,.033)*smoothstep(.93,1.,radius);
 `,{vertex:'varying vec2 leaf;',header:'varying vec2 leaf;'})
 blade.geometry.setAttribute('uv',new T.Float32BufferAttribute(pleats,2))
 const cups=paintWind(space,flowers,'Nymphaea · separate tepals',tilt+'petal=uv;',`
   vec3 key=normalize(vec3(-.64,.91,.51));
   float diffuse=dot(key,n);
   float transmission=.32*abs(diffuse)+.13*(1.-max(0.,dot(v,n)));
   float edge=abs(petal.y-.5);
   float blush=.93+.067*cos(23.*petal.y+2.4*petal.x);
   c*=vec3(.68,.59*blush,.65*blush)+transmission+max(0.,diffuse)*.33;
   c+=vec3(.19,.137,.142)*(smoothstep(.37,.51,edge)+smoothstep(.84,.99,petal.x));
   c+=vec3(.21,.16,.14)*pow(max(0.,dot(n,normalize(key+v))),15.);
 `,{vertex:'varying vec2 petal;',header:'varying vec2 petal;'})
 cups.geometry.setAttribute('uv',new T.Float32BufferAttribute(tepal,2))
 paintWind(space,beads,'Nymphaea · dew',tilt,`
   vec3 ray=reflect(-v,n);
   float fleck=pow(max(0.,dot(ray,normalize(vec3(.3,1.,-.39)))),13.);
   c*=.21+.53*smoothstep(.2,.89,ray.y);
   c+=vec3(.87,.98,1.)*(fleck+.63*pow(1.-max(0.,dot(n,v)),2.));
 `)
}

// The same flight transform is evaluated for thorax, abdomen and two
// independently hinged pairs of wings. No per-frame vertex buffer uploads.
function libellules(space:Workshop){
 const bodies=new Inlay(),wings=new Inlay(),ids:number[]=[],wingIds:number[]=[]
 const flights=[
   [2.63,1.31,.75,1.11],[-2.17,.89,-1.46,.77],[3.51,.794,-1.72,.88],
   [-3.04,1.37,4.19,.91],[3.49,1.19,5.73,.81],[-2.31,.62,-5.69,.73],
 ]
 for(const [k,[x,y,z,size]] of flights.entries()){
   const turquoise=k%2?0x3d9398:0x1483cd
   const gold=k%2?0xffb24f:0x64f1df
   const ink=0x163455
   const p=(u:number,v:number,w:number)=>pt(x+size*u,y+size*v,z+size*w)
   bodies.bead(p(0,0,0),[.057*size,.029*size,.026*size],turquoise,[0,0,0],true)
   bodies.bead(p(-.056,0,0),.026*size,ink,[0,0,0],true)
   for(const sign of [-1,1]){
     bodies.bead(p(-.061,.006,.019*sign),.018*size,gold,[0,0,0],true)
     bodies.bead(p(-.073,.014,.026*sign),.007*size,ink,[0,0,0],true)
     for(const j of [-1,1])bodies.rod(p(-.019,0,0),p(-.036+j*.017,-.049,.027*sign),.003*size,ink,3,.0012*size)
     for(const j of [-1,1]){
       wings.surface(9,2,(u,v)=>{
         const width=.044*max(0,sin(PI*u))**.56*(j>0?1.16:.83)
         const span=u*(j<0?.259:.211)+.009
         const d=j*(.026+.057*u)+.036*u*u
         return [p(d+width*(2*v-1),.015-.03*u*u,span*sign),v===.5?0xc8fff4:0x589db4]
       })
     }
   }
   for(let j=0;j<9;j++){
     const u=.041+.021*j,h=.012-.00068*j
     const at=(v:number)=>p(v,.015*sin(v*12.)-.011,0)
     bodies.rod(at(u),at(u+.021),size*h,j%3===0?gold:j%3===1?ink:turquoise,4,size*(h-.0006))
   }
   while(ids.length<4*bodies.count)ids.push(x,y,z,k)
   while(wingIds.length<4*wings.count)wingIds.push(x,y,z,k)
 }
 const motion=`
    float seed=home.w*2.718;
    float k=.86*clock+seed;
    float turn=.12-.57*sin(.71*k+seed);
    float glide=.56*sin(k*.66)+.17*cos(2.*k+.41);
    float dive=.49*sin(k*1.13)+.31*cos(k*.89);
    p-=home.xyz;
 `
 const helix=`
    float angle=turn+.12*cos(1.31*k);
    mat2 yaw=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    p.xz=yaw*p.xz;
    norm.xz=yaw*norm.xz;
    p.y+=p.x*.23*sin(k*1.51);
    vec3 origin=home.xyz+vec3(glide,.46*dive+.043*cos(k*3.7),.46*cos(k*.82));
    p*=smoothstep(.23,.79,distance(origin,cameraPosition));
    p+=origin;
 `
 const insects=paintWind(space,bodies,'Giverny · blue damselflies',motion+helix,`
    float edge=pow(1.-max(0.,dot(n,v)),2.);
    c*=.67+.71*max(0.,n.y);
    c+=vec3(.13,.48,.35)*edge;
 `,{vertex:'attribute vec4 home;'})
 const flies=paintWind(space,wings,'Giverny · iridescent membranes',motion+`
    float id=float(gl_VertexID%30);
    membrane=vec2(mod(id,10.)/9.,.5*floor(id/10.));
    float wing=mod(floor(float(gl_VertexID)/30.),2.);
    float flap=.41+.44*sin(43.*clock+seed+1.71*wing);
    p.y+=abs(p.z)*sin(flap);
    p.z*=cos(flap);
    norm.yz=mat2(cos(flap),-sign(p.z)*sin(flap),sign(p.z)*sin(flap),cos(flap))*norm.yz;
 `+helix,`
    vec2 u=membrane;
    float edge=max(abs(2.*u.y-1.),u.x);
    float vein=abs(sin(47.*u.x+2.56*u.y+.74*sin(12.*u.x)));
    float rib=abs(sin(11.*u.y+1.83*u.x));
    float filigree=1.-smoothstep(.036,.12+fwidth(vein),min(vein,rib));
    float prismatic=.5+.5*cos(11.*dot(n,v)+u.x*5.);
    c=mix(vec3(.38,.67,.89),vec3(.97,1.,.73),prismatic);
    c=mix(c,vec3(.21,.51,.59),.58*filigree);
    c=mix(c,vec3(.11,.29,.43),smoothstep(.83,.95,edge));
    c+=vec3(.44,.49,.51)*smoothstep(.61,.74,edge)*(1.-smoothstep(.74,.862,edge));
    opacity=.39+.35*prismatic+.13*filigree;
 `,{vertex:'attribute vec4 home; varying vec2 membrane;',header:'varying vec2 membrane;',transparent:true})
 for(const [obj,data] of [[insects,ids],[flies,wingIds]] as const){
   obj.geometry.setAttribute('home',new T.Float32BufferAttribute(data,4))
   obj.geometry.boundingSphere!.radius+=.46
 }
}

export function pondGarden(space:Workshop){
 const {floor,random:r}=space
 const g=floor.paper
 // Sun breaks through a willow in the gaps between its hanging fronds.
 for(const [x,z,w,a] of [[1.56,.64,1.19,-.55],[-.92,-3.37,1.43,.12],[2.21,-4.16,1.28,-.31],[-.47,3.91,1.42,.75],[.92,6.76,1.51,-.34]]){
   oval(g,x,z,w*1.71,w*1.11,a,'#1f4951',.53,.71)
   for(let j=0;j<112;j++){
     const theta=r(0,TAU),d=r(.16,1.16)*w
     const u=x+1.28*d*cos(theta),v=z+.86*d*sin(theta)
     const glow=r()<.43
     const tone=glow?(j%3?'#fff5b5':'#d3fcd6'):'#173d4b'
     const len=r(.04,.23),angle=a+.61*cos(3.*u+.8*v)
     oval(g,u,v,len*1.43,len*.81,angle,tone,r(.16,.42),.36)
     if(!glow)stroke(g,u,v,len*1.65,len*.54,angle,tone,.37)
     else disk(g,u,v,len*.76,len*.31,angle,tone,r(.03,.23))
   }
 }
 shallows(space);nympheas(space);libellules(space)
 return space.finish('III · 柳下浅滩',1.53,1.11,.0129)
}
