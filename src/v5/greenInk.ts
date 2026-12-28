import * as T from 'three'
import {Inlay,Workshop,TAU,PI,abs,sin,cos,pt,add,color,mix,oval,type P} from './workshop'
import {paintWind,stroke,line,disk} from './greenCraft'
import {blossomBoughs} from './greenBough'

// A few foreground stalks follow the balustrade. The joints have dark
// collars above paler bands and the tapered blades fold along a central rib.
function sumiBamboo(space:Workshop){
 const {floor,random:r}=space,g=floor.paper
 const ink=new Inlay(),wash='#1d302c'
 for(const [x,z,h,lean] of [
  [5.47,.39,3.43,-.49],[5.83,-.38,2.68,-.83],[5.3,-1.06,3.81,-.29],
  [5.61,4.86,3.11,-.6],[5.42,5.51,2.42,.23],[-5.38,5.36,3.29,.33],
  [-5.82,-3.37,3.74,.82],[-5.18,-3.94,2.08,.29],
 ]){
   const a=r(0,TAU),s=Math.sign(x)
   const at=(t:number)=>pt(x+lean*t+.063*sin(t*3.8+a),-.14+h*t,z+.46*t*cos(a))
   const cast=(p:P)=>[p[0]-s*1.31*p[1],p[2]+p[1]*.62]
   const origin=at(0),end=at(1)
   line(g,[cast(origin),cast(end)],.156,wash,.117)
   line(g,[cast(origin),cast(end)],.058,wash,.27)
   ink.rod(add(origin,0,-1.96,0),origin,.076,0x24312b,6,.052)
   ink.surface(7,11,(u,v)=>{
      const a=TAU*u,d=.052-.028*v
      return [add(at(v),d*cos(a),0,d*sin(a)),mix(0x0b1b1b,0x536457,.41+.39*cos(a))]
   })
   for(let k=1;k<=8;k++){
     const o=at(k/8),rad=.061-.026*k/8
     ink.rod(add(o,0,-.057,0),o,rad,0x46563e,6,rad*.95)
     ink.rod(add(o,0,-.021,0),o,rad*1.04,0x121d1d,6,rad*1.13)
     if(k<3)continue
     const angle=k*2.4+a
     const q=add(o,.41*cos(angle),r(.13,.38),.31*sin(angle))
     ink.rod(o,q,.017,0x273331,4,.005)
     line(g,[cast(o),cast(q)],.026,wash,.32)
     for(let j=0;j<8;j++){
       const d=angle+(j/7-.5)*2.54,l=r(.35,.87),dy=r(-.57,.28)
       const tone=j%4===1?0x304944:0x0f2825
       const tip=add(q,cos(d)*l,dy,sin(d)*l)
       ink.surface(4,2,(u,v)=>{
         const w=(v-.5)*.135*sin(u*PI)**.78
         const p=add(q,u*l*cos(d)-w*sin(d),dy*u+.138*sin(PI*u)+w*.57-.31*abs(w),u*l*sin(d)+w*cos(d))
         return [p,color(tone,.64+.62*u+.31*v)]
       })
       const [x1,z1]=cast(q),[x2,z2]=cast(tip)
       stroke(g,(x1+x2)*.5,(z1+z2)*.5,Math.hypot(x1-x2,z1-z2)*.5,.074,Math.atan2(z2-z1,x2-x1),wash,r(.14,.42),.32)
     }
   }
 }
 paintWind(space,ink,'竹影 · 浓淡',`
   float bend=sin(1.41*clock+.61*p.z+.31*p.x)+.4*cos(2.46*clock+.8*p.y);
   p.xz+=bend*vec2(.021,-.014)*p.y;
 `,`
   c*=.69+.52*max(.0,dot(n,normalize(vec3(-.1,.85,.6))));
   c+=vec3(.054,.074,.071)*pow(1.-clamp(dot(n,v),0.,1.),3.);
 `)
}

// Broken shale shelves below the handrail carry the roots above the cloud.
// The nearest faces hold the darkest ink. The bottom vanishes into paper.
function roots(space:Workshop){
 const rocks=new Inlay()
 for(const [x,z,w,h,d] of [[7.12,-.22,2.03,-.46,2.34],[6.86,5.36,1.81,-.32,1.77],
     [-6.74,-3.57,1.92,-.45,1.96],[-6.92,6.09,1.99,-.42,2.43]]){
   rocks.surface(23,9,(u,t)=>{
     const a=TAU*u,crag=.93+.11*sin(a*6+z)+.085*sin(9*a+1.07)+.064*sin(11*a+5*t)
     const span=crag*(1.42-.32*t)*(1-t**28)
     const y=-6.1+(6.1+h)*t+.25*sin(4*a+z)*t*(1-t**18)
     const p=pt(x+span*w*cos(a),y,z+span*d*sin(a))
     const hue=mix(0xece6d7,0x142724,1-(1-t)**2)
     return [p,color(hue,1+t*(.37*cos(a*5)+.41*sin(a*11)))]
   })
   for(let k=-3;k<=3;k++){
      const a=TAU*k/7
      const start=pt(x+w*.51*cos(a),h+.05,z+d*.52*sin(a))
      const q=add(start,.43*cos(a),.23,.47*sin(a))
      rocks.rod(start,q,.23,k%2?0x283633:0x47534a,6,.17)
      rocks.rod(q,add(q,.1*cos(a),.12,.1*sin(a)),.18,0x5a6555,6,.061)
   }
 }
 rocks.mount(space.group,'flat','崖根 · 皴石')
}

// The red-crowned cranes in the original garden circle beyond the terrace.
// Project their synchronized silhouettes from the direction of the red sun.
function passingCranes(space:Workshop){
 const paper=document.createElement('canvas')
 paper.width=paper.height=256
 const g=paper.getContext('2d')!
 g.translate(128,128);g.scale(64,64)
 g.shadowColor='#000';g.shadowBlur=3.8;g.fillStyle='#000'
 disk(g,0,0,.53,.181,0,'#000000',1)
 line(g,[[.21,0],[.61,.016],[1.21,0]],.112,'#000000',1)
 disk(g,1.21,0,.131,.09,0,'#000000',1)
 stroke(g,1.44,0,.211,.037,0,'#000000',1,0)
 for(const sign of [-1,1]){
   line(g,[[-.38,.067*sign],[-1.19,.082*sign]],.039,'#000000',1)
   g.save();g.scale(1,sign)
   g.beginPath();g.moveTo(.24,.041);g.bezierCurveTo(.53,.58,.21,1.19,-.27,1.46)
   g.lineTo(-.53,1.42);g.quadraticCurveTo(-.41,1.12,-.36,.18);g.closePath();g.fill()
   for(let j=0;j<13;j++){
      const u=j/13
      const x=.29+.16*sin(u*PI)-.52*u*u
      stroke(g,x-.491,.149+1.37*u,.381,.139,-.34*u,'#000000',1,-.04)
   }
   g.restore()
 }
 const sheet=new Inlay()
 for(let j=0;j<3;j++)sheet.surface(2,6,(u,v)=>[[4*u-2,0,4*v-2],new T.Color(u,v,j)])
 const shadows=paintWind(space,sheet,'过云 · 鹤影',`
   float id=paint.b,t=clock*.123+id*.179+.11;
   float wing=clock*(2.97+id*.18)+id*1.35;
   float flight=.47*sin(wing)+.12;
   float spread=.62*sin(wing-.88)-.21;
   float r=abs(p.z);
   float h=min(.64,r)*sin(flight)+max(.0,r-.64)*sin(spread);
   p.z=sign(p.z)*(min(.64,r)*cos(flight)+max(.0,r-.64)*cos(spread));
   p*=id<.5?.81:.63;
   float orbit=id<.5?14.1:id<1.5?16.84:13.2;
   vec2 radial=vec2(sin(t),-cos(t));
   vec2 centre=orbit*radial;
   float altitude=5.28+id*.64+.84*cos(clock*.41+id)+.54*h;
   p.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*p.xz+centre+altitude*vec2(.2,2.78);
   p.y=.01;
 `,`
   vec2 inside=smoothstep(vec2(0.),vec2(.21),vec2(4.85,8.13)-abs(wp.xz));
   opacity=texture2D(crane,paint.rg).a*.21*inside.x*inside.y;
   c=vec3(.018,.026,.031);
 `,{header:'uniform sampler2D crane;',uniforms:{crane:{value:new T.CanvasTexture(paper)}},transparent:true})
 shadows.frustumCulled=false
}

function windLeaves(space:Workshop){
 const {random:r}=space
 const strokes=new Inlay(),ids:number[]=[]
 for(let j=0;j<34;j++){
    const w=r(.046,.113),phase=r(0,TAU),z=r(-7.41,6.13)
    const tint=j%5===0?0x26433a:j%3?0xc5321a:0x901b0c
    const limit=j%5===0?0:2
    for(let k=-limit;k<=limit;k++){
      strokes.surface(3,2,(u,v)=>{
        ids.push(phase,z,3.66+.22*cos(j),.142+.018*sin(j*2.1))
        const a=.593*k,d=u*w*(1.61-.19*abs(k)),b=w*.34*(2*v-1)*sin(PI*u)
        return [[d*cos(a)-b*sin(a)-w*.65,.019*sin(PI*u)-.015*abs(v-.5),d*sin(a)+b*cos(a)],color(tint,.51+.66*u+.31*v)]
      })
    }
 }
 const motion=`
    float id=wind.x+wind.y*2.33;
    float life=fract(clock*wind.w+.161*id);
    float phase=id+clock*(1.71+.17*sin(id));
    float roll=phase+2.6*sin(phase*.81);
    p.yz=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p.yz;
    p.xz=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*p.xz;
    vec3 centre=vec3(wind.z-5.03*life+.34*sin(phase),.081+3.03*(1.-life)*(1.-life)+.37*sin(3.141593*life)*cos(phase),
            wind.y+1.17*life+.34*cos(1.39*phase));
    p*=smoothstep(.0,.18,life)*(1.-smoothstep(.93,1.,life))*smoothstep(.14,.63,distance(centre,cameraPosition));
    p+=centre;
 `
 const leaves=paintWind(space,strokes,'落英 · 风中',motion,`
    c*=.83+.31*max(0.,n.y);
 `,{vertex:'attribute vec4 wind;'})
 const shadows=paintWind(space,strokes,'落英 · 随影',motion+`
    p.xz+=vec2(-.83,.6)*p.y;
    paint=vec3(.43/(1.+2.1*p.y));
    p.y=.011;
 `,`
   opacity=paint.r*(1.-smoothstep(7.65,8.19,abs(wp.z)));
   c=vec3(.025,.031,.03);
 `,{vertex:'attribute vec4 wind;',transparent:true})
 const links=new T.Float32BufferAttribute(ids,4)
 for(const o of [leaves,shadows]){
   o.geometry.setAttribute('wind',links)
   o.frustumCulled=false
 }
}

export function inkGarden(space:Workshop){
 const {random:r,floor}=space,g=floor.paper
 for(const side of [-1,1]){
   for(const z of [-7.31,7.31]){
     space.lamps.push([[side*4.16,.97,z],1.24,0xffaa47,.78])
     oval(g,side*4.16,z,.78,.67,0,'#ffc87b',.39)
   }
   for(let j=0;j<12;j++){
     const x=side*r(3.33,4.89),z=r(-7.89,7.92)
     oval(g,x,z,r(.37,1.11),r(.71,2.15),.41,'#142a2c',.17)
   }
 }
 // A light, dry brush into the cloud coming over the stone balustrade.
 for(const [x,z,w,theta] of [[2.43,1.39,2.27,-.28],[-1.23,-2.53,2.99,.16],[.55,5.89,2.64,-.24]]){
   for(let j=0;j<56;j++){
      const d=r(-.63,.63)
      const c=j%4===1?'#647374':'#f9f1d9'
      stroke(g,x+r(-.46,.46),z+d,w*r(.57,1.15),r(.011,.096),theta+d*.086,c,r(.029,.109),1.37)
   }
 }
 blossomBoughs(space,[
  [[8.63,-2.61,.19],[7.88,.73,.021],[7.12,1.94,-.37],[6.38,2.24,-.64],[5.19,3.41,-.92],[4.37,3.56,-.69],[3.48,3.54,-.38],[2.96,3.83,-.47],[2.79,4.19,-.42],[1.87,4.52,-.56]],
  [[-7.13,-2.86,7.44],[-6.88,.64,7.31],[-5.72,1.96,7.26],[-5.11,3.18,7.07],[-4.06,3.28,6.83],[-3.79,3.77,6.37],[-2.76,4.09,6.43],[-1.93,4.12,6.42]],
 ])
 roots(space);sumiBamboo(space);passingCranes(space);windLeaves(space)
 return space.finish('VI · 疏影横斜',.81,1.02,.0081)
}
