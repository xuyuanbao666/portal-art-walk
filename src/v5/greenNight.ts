import * as T from 'three'
import {Inlay,Workshop,PI,TAU,cos,sin,mix,color,oval,pt,add,pow,sqrt,max,abs,rng} from './workshop'
import {paintWind,frame,stroke,line,disk} from './greenCraft'

// Locally painted veins follow the curved surface as the stalks bend.
// One small atlas holds the leaf, ray floret, spiral seeds and stem wash.
function impasto(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const g=canvas.getContext('2d')!,r=rng(10823)
 g.fillStyle='#fff5d7';g.fillRect(0,0,512,512)
 g.fillStyle='#bad3cb';g.fillRect(0,0,256,256)
 for(let j=0;j<173;j++){
    const z=r(6,250)
    const tone=j%5?'#4b846f':'#eef984'
    stroke(g,r(67,161),z,r(36,107),r(1.6,6.7),r(-.061,.061),tone,r(.12,.38),r(-1.12,1.03))
 }
 line(g,[[5,128],[92,129],[159,127],[249,128]],5,'#f2ef9a',.82)
 for(const side of [-1,1])for(let j=0;j<8;j++){
   const x=j*27+6,d=side*r(91,127)
   const path=[[x,128],[x+11,128+.49*d],[x+19,128+.81*d],[x+32,128+d]]
   line(g,path,5,'#295865',.46)
   line(g,path,2,'#e3dc8d',.62)
 }
 for(let j=0;j<115;j++){
   const z=r(7,249),d=r(154,251)
   const tone=j%3===0?'#fffdd3':j%3===1?'#ce4d09':'#ebb332'
   line(g,[[258,z],[301,z+r(-6,6)],[387,z+r(-7,7)],[256+d,z]],r(1.41,6.12),tone,r(.21,.67))
 }
 g.fillStyle='#482428';g.fillRect(0,256,256,256)
 for(let j=0;j<527;j++){
   const a=j*2.399963,d=119*sqrt(j/527),x=128+d*cos(a),z=384+d*sin(a)
   const tone=j%3===0?'#d17014':d<73?'#7e4141':'#f8991b'
   disk(g,x,z,6.1,4.8,a,'#241624',1)
   disk(g,x-1,z-1,5.7,3.46,a,tone,1)
   disk(g,x-2,z-2.7,2.4,1.27,a,'#ffdd71',r(.45,1))
 }
 const map=new T.CanvasTexture(canvas)
 map.flipY=false;map.anisotropy=4
 return map
}

// The field already has small, open daisies. Only the bends of the lane
// carry these heavier double heads, some seen in profile or from behind.
function heads(space:Workshop){
 const {random:r,floor}=space
 const flowers=new Inlay(),grain:number[]=[],roots:number[]=[],grass=rng(8017)
 function dab(n:number,m:number,kind:number,fn:Parameters<Inlay['surface']>[2]){
   flowers.surface(n,m,(u,v)=>{
     if(kind===1)grain.push(.008+.484*u,.008+.484*v)
     else if(kind===2)grain.push(.508+.484*u,.008+.484*v)
     else if(kind===3)grain.push(.25+.231*cos(TAU*u)*v,.75+.231*sin(TAU*u)*v)
     else grain.push(.75,.75)
     return fn(u,v)
   })
 }
 const clusters=[
   [-2.66,1.45,1.22,.384,.75],[-3.32,1.04,.96,.269,.15],[-2.89,.45,1.45,.293,1.33],
   [-2.45,.07,.84,.263,-.03],[-2.19,-.72,.69,.209,1.28],
   [-1.13,-2.84,.89,.253,.25],[-1.16,-3.68,1.24,.324,1.04],[-.49,-4.01,.74,.197,-.14],
   [3.61,.57,1.21,.422,-.74],[4.28,.37,1.54,.293,-1.09],[3.81,.08,.69,.245,-.03],
   [4.63,-.32,1.02,.291,-.58],[4.37,-1.11,1.34,.315,-1.36],[4.76,-1.74,.91,.34,-.79],
   [5.13,-3.66,.89,.242,-.71],[4.97,-4.04,1.21,.308,-.58],
   [-2.82,4.06,1.16,.356,2.18],[-2.73,4.58,.77,.245,2.89],
   [2.88,3.39,.91,.365,-2.38],[3.13,3.72,1.34,.323,-2.74],
   [-1.92,6.24,.93,.286,2.43],[2.91,6.87,1.01,.301,-1.83],
   [-.24,-6.83,1.02,.327,1.92],[-.83,-7.22,1.32,.291,2.18],
   [4.87,-6.72,1.26,.308,-2.54]
 ]
 for(const [x,z,h,w,a] of clusters){
  const lift=r(-.09,.62),twist=r(0,TAU)
  const stalk=(t:number)=>pt(x+.116*sin(t*2.1+twist)+.113*t*t*sin(a),h*t,z+.085*cos(t*2.4+twist)+.117*t*t*cos(a))
  const o=stalk(1),f=frame(o,w,a,lift),stem=0x67863b
  const at=(theta:number,d:number,depth:number)=>f(cos(theta)*d,sin(theta)*d,depth)
  dab(6,7,0,(u,t)=>{
   const k=u*TAU-1.72,rad=w*(.057-.024*t+.073*t**7)
   return [add(stalk(t),cos(k)*rad,0,sin(k)*rad),mix(0x0c3345,stem,.52+.32*cos(k)+t*.22)]
  })
  for(let j=0;j<6;j++){
   const start=stalk(.22+.114*j),az=twist+2.41*j,span=w*r(.94,1.53),bend=w*r(.33,.67)
   const spread=r(.254,.377)
   dab(4,4,1,(u,v)=>{
    const breadth=spread*span*(2*v-1)*pow(max(0,sin(PI*u)),.73)*(1.12-.52*u)
    const advance=span*u
    const dy=bend*(.93*sin(PI*u)-.38*u*u)-abs(breadth)*(.57+.21*sin(7.*u))
    const p=add(start,advance*cos(az)-breadth*sin(az),dy,advance*sin(az)+breadth*cos(az))
    const tone=mix(0x123449,j%2?0x91a542:0x4f966f,(.19+.68*u)*(.64+.39*sin(PI*v)))
    return [p,color(tone,.73+.32*v+.37*sin(PI*u))]
   })
  }
  // A collar of hooked green bracts protects the flower back.
  for(let j=0;j<11;j++){
   const t=TAU*j/11,d=r(.47,.65)
   dab(2,2,1,(u,v)=>[at(t+(v-.5)*(.8-.76*u),.084+d*u,-.089-.205*(1-u)-.07*abs(v-.5)),
     mix(0x173a38,0x90a946,.14+.64*u+.23*sin(PI*v))])
  }
  for(let j=0;j<28;j++){
    const t=twist+2.399963*j,outer=j<16
    const length=r(.53,.742)*(outer?1:.83)
    const bend=r(-.266,.226)+(outer?-.18:.136)
    const curl=r(-.25,.26),half=r(.165,.218)
    const light=j%3===0?0xffc120:j%3===1?0xffdc35:0xffa719
    const gold=mix(0xba4a08,light,outer?.78:.91)
    dab(4,2,2,(u,v)=>{
      const k=2*v-1,edge=pow(max(0,sin(PI*u)),.6)
      const rad=.301+u*length
      const dir=t+curl*u*u+k*half*edge
      const dy=(outer?-.049:.017)+bend*u*u+.133*edge-.089*k*k*edge+.08*k*u
      const p=at(dir,rad,dy)
      const c=mix(gold,0xfff892,(.07+.52*u)*(.64+.36*sin(PI*v)))
      return [p,color(c,(.54+.57*edge+.32*u)*(.84-.2*k+.14*sin(PI*v)))]
    })
  }
  // A continuous disk below a second spiral of raised florets.
  dab(22,4,3,(u,v)=>{
    const tone=mix(0x9e6753,0xff8b1b,v**3)
    return [at(u*TAU,.368*v,.171-.15*v*v),color(tone,.72+.33*cos(TAU*u)+.18*sin(18.*u))]
  })
  for(let j=0;j<42;j++){
    const d=.353*sqrt((j+.5)/42),t=2.399963*j,high=.169-.15*(d/.368)**2
    const tone=j%4===0?0x813516:d>.285?0xffbc37:0xc06618
    dab(1,2,0,(u,v)=>[
      at(t+(u-.5)*.033/(.06+d),d+.044*(v-.5),high+.027*sin(PI*v)-.034*(v-.5)),
      color(tone,.51+.52*u+.41*sin(PI*v))
    ])
  }
  const root=stalk(0)
  for(let j=0;j<23;j++){
     const a=grass(0,TAU),d=grass(.018,.241),h=grass(.091,.329),bend=grass(.061,.177)
     const tone=j%3===0?0x658d79:j%3===1?0x326277:0x445f3e
     dab(3,1,0,(t,v)=>{
       const width=.049*(v-.5)*(1-t*t)
       const p=add(root,cos(a)*(d+bend*t)-width*sin(a),h*t-.009,sin(a)*(d+bend*t)+width*cos(a))
       return [p,color(tone,.21+.91*t+.26*v)]
     })
  }
  while(roots.length<flowers.count*2)roots.push(root[0],root[2])
  const g=floor.paper
  oval(g,x,z,.61,.51,0,'#09182d',.68)
  oval(g,x-.29*h,z+.45*h,w*1.55,w*1.21,.25,'#091628',.41)
  for(let k=0;k<13;k++){
    const angle=TAU*k/13
    stroke(g,x-.29*h+.29*cos(angle),z+.45*h+.23*sin(angle),w*.61,w*.18,angle,'#071429',.26)
  }
 }
 const mesh=paintWind(space,flowers,'Les tournesols · folded gold',`
   coordinates=uv;
   float gust=.073*sin(1.69*clock+.91*p.z+.51*p.x)+.035*sin(2.27*clock-p.z*.62);
   p.xz+=vec2(1.,.37)*gust*p.y*p.y;
   norm.xy=mat2(1.,-gust*p.y,gust*p.y,1.)*norm.xy;
   // Yield to a visitor leaving the path. All petals on a stalk bend
   // together, so a close inspection cannot push the camera into a disc.
   vec2 delta=baseXZ-cameraPosition.xz;
   if(dot(delta,delta)<.8836){
     vec2 away=normalize(.49*delta+vec2(baseXZ.x<0.?-.69:.69,.17));
     float bend=1.07*(1.-smoothstep(.28,.94,length(delta)))*smoothstep(.035,.49,p.y);
     float s=sin(bend),c=cos(bend);
     float x=dot(p.xz-baseXZ,away),d=dot(norm.xz,away);
     p.xz+=away*((c-1.)*x+s*p.y);
     p.y=c*p.y-s*x;
     norm.xz+=away*((c-1.)*d+s*norm.y);
     norm.y=c*norm.y-s*d;
   }
 `,`
   vec3 key=normalize(vec3(.64,.86,.48)),rim=normalize(vec3(-.73,.51,-.71));
   float lit=.57+max(0.,dot(n,key))*.64;
   float edge=1.-max(0.,dot(n,v));
   float wax=pow(max(0.,dot(normalize(key+v),n)),13.);
   float pale=pow(max(0.,dot(normalize(rim+v),n)),17.);
   float striation=sin(dot(wp,vec3(73.,56.,39.))+2.*sin(77.*wp.z));
   c*=texture2D(pigment,coordinates).rgb*1.09;
   c*=lit*(.963+.056*striation)+.14*edge;
   c+=vec3(.017,.042,.091)*max(0.,dot(n,rim))+.17*wax*c+vec3(.08,.14,.25)*pale;
 `,{vertex:'attribute vec2 baseXZ; varying vec2 coordinates;',header:'uniform sampler2D pigment;varying vec2 coordinates;',uniforms:{pigment:{value:impasto()}}})
 mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(grain,2))
 mesh.geometry.setAttribute('baseXZ',new T.Float32BufferAttribute(roots,2))
}

// Rather than placing fixed stars at the camera, give each golden spark a
// finite trail of paint in the wind. Three turns run at independent speeds.
function pollen(space:Workshop){
 const sheet=new Inlay(),r=space.random,paths:number[]=[]
 for(const [x,y,z,d] of [[3.12,1.6,-.69,1.06],[-2.88,1.92,-1.43,.82],[.69,.83,-2.56,.616],[-2.74,1.59,6.74,.97],[4.12,1.51,-6.8,.7]]){
   for(let j=0;j<24;j++){
     const phase=r(0,TAU),rad=d*r(.54,1.07),speed=r(.51,1.04)
     const hue=j%4===0?0xa7e4ff:j%3===0?0xffc444:0xffeda7
     const len=r(.083,.39)
     sheet.surface(7,2,u=>{
        paths.push(phase,rad,speed,len)
        return [[x,y,z],color(hue,.72+.41*u)]
     })
   }
 }
 const sparks=paintWind(space,sheet,'Gilded pollen · trails',`
   float id=float(gl_VertexID%24);
   float u=mod(id,8.)/7., lateral=floor(id/8.)-1.;
   float phase=route.x+clock*route.z-(1.-u)*route.w;
   float turn=.79+.21*sin(.51*clock+route.x);
   float radius=route.y*turn;
   vec2 radial=vec2(cos(phase),sin(phase)*.59);
   p.xy+=radius*radial;
   p.z+=radius*.68*cos(1.62*phase+route.x);
   float width=.009+.014*smoothstep(.6,.93,u);
   p.xy+=normalize(radial)*lateral*width*(.4+.6*sin(2.62*u));
   alpha5=(.56+.44*sin(phase*1.67+route.x))*(1.-abs(lateral))*u;
   alpha5*=smoothstep(.57,1.42,distance(p,cameraPosition));
 `,`
   opacity=alpha5*.91;
   c*=1.66;
 `,{vertex:'attribute vec4 route; varying float alpha5;',header:'varying float alpha5;',transparent:true})
 sparks.geometry.setAttribute('route',new T.Float32BufferAttribute(paths,4))
 sparks.geometry.boundingSphere!.radius+=1.4
 sparks.material.blending=T.AdditiveBlending
 sparks.renderOrder=3
}

export function nightGarden(space:Workshop){
 const {floor,random:r}=space
 const g=floor.paper
 // Scumble the path with concentric, broken strokes following the night sky.
 for(const [x,z,w,angle] of [[1.57,.84,1.69,-.54],[-.37,-1.94,1.1,.61],[3.73,-3.84,.91,.36],[-.41,4.09,1.44,-.53],[.54,-6.27,1.42,.98],[2.8,6.29,1.19,.4]]){
   oval(g,x,z,w*1.2,w*.92,angle,'#233c8b',.47,.21)
   oval(g,x,z,w*.71,w*.49,angle,'#ffb340',.38,.13)
   g.save();g.translate(x,z);g.rotate(angle);g.scale(w,w*.81)
   for(let j=0;j<350;j++){
     const d=r(.047,1.23),a=r(-PI,PI)
     const bend=a+3.44*d
     const radius=d*(1+.13*sin(bend*2.))+.14*d*d*cos(a)
     const hot=(sin(4.37*bend+11*d)>.11||d<.26)
     const tone=hot?(j%3?'#f8be41':'#fffda6'):(j%2?'#67b9e5':'#122d78')
     const alpha=r(.13,.68)*max(0,1.-d*.78)
     stroke(g,radius*cos(a),radius*sin(a),r(.027,.146)*(.43+d),r(.003,.022),a+1.44+.22*sin(d*9),tone,alpha)
   }
   g.restore()
   for(let j=0;j<19;j++){
     const a=r(0,TAU),d=r(.12,.78)*w
     space.lamps.push([[x+d*cos(a),.031,z+d*sin(a)],r(.075,.18),j%4===0?0x6eacff:0xffc754,r(.34,.71)])
   }
 }
 heads(space);pollen(space)
 return space.finish('II · 借星光的向日葵',.81,1.14,.0126)
}
