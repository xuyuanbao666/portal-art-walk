import * as T from 'three'
import {Workshop,Inlay,TAU,PI,abs,max,cos,sin,add,V,mix,oval,color,pt,type P} from './workshop'
import {frame,paintWind,line,lentil,disk,stroke} from './greenCraft'

// A main limb, its spurs, then clusters of stems and individual five-petal
// flowers. The exact same points make the soft print on the planks below.
export function blossomBoughs(space:Workshop,boughs:P[][]){
 const {random:r,floor}=space,g=floor.paper
 const bark=new Inlay(),flowers=new Inlay()
 const plum=space.i===5
 const wood=plum?0x291d1a:0x42202a
 const shade=plum?'#1c2524':'#221738'
 const tip=plum?0x724137:0x9e5853
 const wind=`
   float lightness=smoothstep(1.1,4.6,p.y);
   float wave=sin(clock*1.42+.81*p.z+.26*p.x)+.47*cos(.76*clock+1.27*p.x);
   p+=vec3(.031*wave,.017*cos(clock*1.14+1.72*p.x),.025*wave)*lightness;
 `
 for(const [l,points] of boughs.entries()){
   const sign=Math.sign(points[0][0])
   const reverse=points[0][2]>3
   const intensity=l===0?.31:.22
   const cast=(p:P)=>[p[0]-sign*(plum?.836:.755)*p[1],p[2]+p[1]*(reverse?-.53:.59)]
   function branch(nodes:P[],thickness:number,thin:number,n:number,m:number){
     const path=new T.CatmullRomCurve3(nodes.map(p=>V(...p)))
     const frames=path.computeFrenetFrames(m,false)
     const near=path.getSpacedPoints(m)
     const width=(t:number)=>thickness*(1-t)+thin*t
     bark.surface(n,m,(u,t)=>{
        const k=Math.round(t*m),a=TAU*u+.37*sin(6.6*t)+.61*t
        const rad=width(t)*(1+.069*sin(19*t)+.073*cos(3*a+7*t))
        const dir=frames.normals[k].clone().multiplyScalar(cos(a)).addScaledVector(frames.binormals[k],sin(a))
        const p=near[k].clone().addScaledVector(dir,rad)
        const warm=.51+.23*dir.y+.13*cos(4*a+7*t)+.17*sin(9*a+6*t)
        return [p.toArray() as P,color(mix(wood,tip,.25*t*t),warm)]
     })
     const print=near.map(q=>cast(q.toArray() as P))
     for(let j=0;j<m;j++){
       const d=width(j/m)
       const pair=[print[j],print[j+1]]
       line(g,pair,d*2.21+.091,shade,intensity*.28)
       line(g,pair,d*2.03+.022,shade,intensity*.65)
     }
     return path
   }
   function blossom(p:P,w:number,j:number){
      const k=r(0,TAU)
      const axis=frame(p,w,(reverse?PI:0)+sign*r(-1.54,.91),r(-1.12,.79))
      const tints=plum?[0xd41b12,0xf1361c,0xaa1018,0xe71e11,0xe6441a]:[0xffccba,0xffdee2,0xf38fa1,0xffe2d3,0xfba1ab]
      const tone=tints[j%5]
      for(let i=0;i<5;i++){
         const theta=k+TAU*i/5,lean=r(-.08,.21)
         flowers.surface(3,2,(u,v)=>{
           const s=v*2-1,angle=theta+s*(.84-.39*u*u)
           const d=.048+.98*u-(plum?.212:.228)*s*s*u*u-(plum?.01:.071)*u**3*(1-s*s)
           const rise=u*u*(.17+lean)+.17*u*s*s-.044*sin(u*PI)
           const c=mix(plum?0x650714:0xcb4263,tone,.18+.79*u)
           const tint=mix(c,plum?0xff8552:0xfff8eb,plum?.17*u:.19+.53*u)
           return [axis(d*cos(angle),d*sin(angle),rise),tint]
         })
      }
      const gold=plum?0xffcf52:0xffb950
      for(let i=0;i<6;i++){
        const a=k+i*TAU/6,d=.29+.12*sin(4.1*a)
        flowers.surface(1,1,(u,v)=>{
          const t=a+.33*(v-.5),s=.043+d*u
          return [axis(s*cos(t),s*sin(t),.023+.26*u),u?gold:0x9a351e]
        })
      }
      const [x,z]=cast(p)
      oval(g,x,z,w*1.9,w*1.37,k,shade,intensity*1.09,.31)
      disk(g,x,z,w*.79,w*.72,k,shade,intensity*.63)
   }
   const stem=branch(points,plum?.237:.193,.009,10,39)
   const count=l===0?12:8
   for(let j=0;j<count;j++){
     const t=.39+(.54/count)*(j+r(.046,.887))
     const p=stem.getPointAt(t).toArray() as P,angle=j*2.4
     const length=(1.73-.84*t)*r(.65,1.14)
     const spread=-sign*(.57+.43*sin(angle))
     const lift=j%3===1?-.48:r(.17,.81)
     const q=add(p,length*spread*.49,lift*.37+r(-.13,.15),length*.31*cos(angle))
     const end=add(p,length*spread,lift,length*.73*cos(angle))
     // Keep the underside of reaching branches above walking height.
     if(abs(end[0])<5)end[1]=max(2.87,end[1])
     const twig=branch([p,q,add(end,-spread*.23,-.17*lift,-.21*cos(angle)),end],.036,.0048,5,8)
     const m=(l===0?6:4)+(j%2)
     for(let k=0;k<m;k++){
       const t=(k+r(.13,.99))/m
       const a=2.4*k+j
       const axil=twig.getPointAt(t).toArray() as P
       const sprig=add(axil,.187*cos(a),r(-.11,.17),.161*sin(a))
       if(abs(sprig[0])<4.92)sprig[1]=max(2.71,sprig[1])
       bark.rod(axil,sprig,.009,tip,3,.004)
       const w=r(.082,.173)
       if(k%5===1){
         lentil(flowers,sprig,w*.47,w*.64,plum?0xbe1017:0xee738c,5)
       }else{
         blossom(sprig,w,k+j)
       }
       if(k%2===0){
         const b=add(sprig,-.129*sin(a),.063,.162*cos(a))
         bark.rod(sprig,b,.006,tip,3,.003)
         if(j%3!==1)blossom(b,w*.74,k+1)
         else lentil(flowers,b,w*.34,w*.58,plum?0xdb2e19:0xfa8e8e)
       }
       if(!plum||k%5===1){
         const leaf=add(sprig,.189*cos(a),.186*sin(a),.096*cos(.7*a))
         const tint=plum?0x23453c:k%4?0x9a4147:0x62784e
         bark.surface(3,2,(u,v)=>{
            const d=.069*(v-.5)*sin(PI*u)
            const p=pt(sprig[0]+u*(leaf[0]-sprig[0])-d*sin(a),sprig[1]+u*(leaf[1]-sprig[1])+.029*sin(PI*u)+d*cos(a),sprig[2]+u*(leaf[2]-sprig[2])+d)
            return [p,color(tint,.52+.61*u+.26*v)]
         })
         const [x,z]=cast(leaf)
         stroke(g,x,z,.135,.058,a,shade,intensity)
       }
     }
   }
 }
 paintWind(space,bark,plum?'老梅 · 焦墨':'Sakura · branches',wind,`
   float rim=1.-clamp(abs(dot(n,v)),.0,1.);
   float scratch=sin(dot(wp,vec3(83.,117.,91.))+sin(dot(wp,vec3(61.,13.,48.))));
   float turn=max(.0,dot(n,normalize(vec3(.44,1.,.62))));
   float ring=sin(69.*n.y+13.*n.z+4.*sin(wp.x+wp.y)+scratch*.36);
   c*=.54+.79*turn+.175*scratch+.24*ring;
   c+=vec3(.125,.093,.067)*turn*rim*rim;
 `)
 paintWind(space,flowers,plum?'朱梅 · 金蕊':'Sakura · shell pink',wind,`
   float lit=dot(n,normalize(vec3(-.4,1.,.56)));
   float edge=1.-clamp(dot(n,v),0.,1.);
   c*=.84+max(0.,lit)*.29+.095*edge;
   c+=vec3(.187,.091,.039)*pow(max(.0,dot(n,normalize(v+vec3(-.31,.87,.64)))),14.);
 `)
}
