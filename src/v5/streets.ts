import * as T from 'three'
import {Workshop,Inlay,pt,polar,add,PI,TAU,sin,cos,max,min,abs,pow,V,color,mix,oval,type P} from './workshop'
const cream=0xfffcc8,lemon=0xffc303,blood=0xc52a37,ink=0x171336,pink=0xf61767,light=0x8af9ff,blue=0x17346b
export function taxi5(s:Workshop){
 const g=s.floor.paper,car=new T.Group(),hull=new Inlay(),line=new Inlay(),shine=new Inlay()
 const anchor=pt(3.413,.013,-.074)
 car.position.fromArray(anchor);car.rotation.y=-.226;s.group.add(car)
 s.block(anchor[0],anchor[2],.96,1.73)
 // Loft a fifties-style fender through twelve stepped sections.
 const spans=[
 [-1.604,.562,.328,.663],[-1.491,.707,.254,.782],[-1.331,.766,.213,.81],
 [-.66,.777,.194,.784],[-.33,.775,.186,.732],[.46,.779,.18,.701],
 [.91,.77,.208,.714],[1.31,.762,.198,.67],[1.517,.739,.264,.625],[1.614,.665,.33,.539]]
 for(const sign of [-1,1]){
   const at=(idx:number,level:number):P=>{
      const [z,w,b,h]=spans[idx]
      const bevel=sin(Math.acos(2*level-1))
      return [sign*(.968+.065*bevel)*w,b+(h-b)*level,z]
   }
   hull.surface(spans.length-1,8,(u,v)=>{
      const j=Math.round(u*(spans.length-1))
      return [at(j,v),v<.13?blood:v<.34?0xf58614:v>.977?cream:lemon]
   })
   for(const h of [.1,.66,1])line.thread(spans.map((_,i)=>at(i,h)),.014,ink,32,5)
   for(let j=0;j<20;j++){
    const z=-1.38+j*.137
    const c=(z>=-1.3&&z<1.32)?.798:.769
    for(let k=0;k<2;k++)line.box([sign*c,.539+.062*k,z],[.013,.062,.138],(k+j)%2?ink:cream)
   }
   for(const z of [-.49,.23]){
     line.rod([sign*.796,.324,z-.12],[sign*.799,.703,z-.12],.007,ink,4)
     line.box([sign*.814,.666,z],[.034,.031,.132],ink)
     shine.box([sign*.838,.672,z],[.012,.012,.081],cream)
   }
   for(const z of [-1.04,.996]){
     const w=.733*sign
     line.rod([w,.31,z],[sign*.851,.31,z],.31,ink,32)
     const p=pt(.865*sign,.31,z)
     shine.hoop(p,.227,.021,cream,[0,PI/2,0],31)
     line.hoop(p,.294,.028,ink,[0,PI/2,0],32)
     shine.bead(p,[.061,.156,.156],0x98cbdf)
     line.bead(add(p,.063*sign,0,0),[.03,.068,.068],blood)
     for(let n=0;n<6;n++){
       const a=n*TAU/6
       line.bead(add(p,.061*sign,.103*sin(a),.103*cos(a)),.012,ink,[0,0,0],true)
     }
   }
 }
 hull.surface(8,spans.length-1,(u,v)=>{
    const j=Math.round(v*(spans.length-1)),a=spans[j]
    return [pt((u*2-1)*a[1]*.968,a[3]+.035*sin(u*PI),a[0]),u<.06||u>.92?cream:lemon]
 })
 for(const [z,w,b,h] of [spans[0],spans[spans.length-1]])hull.box([0,(h+b)/2,z],[w*1.917,h-b,.026],0xfb7c0d)
 line.box([0,.262,0],[1.41,.162,2.69],ink)
 const x=[-.713,-.503,.49,.706],z=[-1.127,-.608,.265,.819],y=[.791,1.294,1.294,.754]
 for(const side of [-1,1]){
   const pts=x.map((a,k)=>pt(side*abs(a),y[k],z[k]))
   const glass=pts.map(v=>v.slice() as P)
   for(let k=0;k<3;k++){
     const a=glass[k],b=glass[k+1]
     line.rod(a,b,.044,ink)
     const up=add(a,side*.022,.021,0),up2=add(b,side*.022,.021,0)
     shine.rod(up,up2,.014,cream)
   }
   line.rod(pts[3],pts[0],.034,ink)
   for(const [a,b] of [[0,1],[1,2],[2,3]]){
      hull.surface(8,4,(u,v)=>{
        const x=pts[a][0]*(1.-u)+pts[b][0]*u
        const rise=y[a]*(1-u)+y[b]*u
        return [pt(side*.703*(1-v)+x*v,.756*(1-v)+rise*v,z[a]*(1.-u)+z[b]*u),a===1?0x184b70:blue]
      })
   }
   // Catchlight strips and window pillars.
   line.rod([side*.672,.756,-.21],[side*.514,1.296,-.21],.022,ink)
   line.rod([side*.677,.766,.817],[side*.894,.83,.782],.018,ink)
   shine.bead([side*.897,.856,.794],[.08,.062,.052],cream)
 }
 // Curved glass, front and rear.
 for(const [a,b] of [[0,1],[3,2]]){
  hull.surface(22,3,(u,v)=>{
   const w=abs(x[a])*(1-v)+abs(x[b])*v
   return [pt((u*2-1)*w,y[a]*(1-v)+y[b]*v,z[a]*(1-v)+z[b]*v+(a===3?.022:-.022)*sin(u*PI)),
    v>.92?0x142447:u>.21&&u<.31||u>.365&&u<.4?0x86eff8:0x144178]
  })
  for(const i of [a,b])line.rod([-abs(x[i]),y[i],z[i]],[abs(x[i]),y[i],z[i]],.033,ink)
 }
 hull.box([0,1.313,-.172],[1.155,.114,1.053],lemon)
 line.box([0,1.245,-.17],[1.197,.053,1.08],ink)
 line.box([0,1.461,-.134],[.521,.205,.21],ink)
 shine.box([0,1.46,-.134],[.492,.174,.22],cream)
 // The taxi light uses actual bars. It remains legible without a font atlas.
 const glyphs=['111010010010010','010101111101101','101101010101101','111010010010111']
 for(const [n,bits] of glyphs.entries())for(let k=0;k<bits.length;k++)if(bits[k]==='1'){
    line.box([-.177+n*.099+.025*(k%3),1.516-.028*Math.floor(k/3),-.014],[.022,.026,.031],ink)
 }
 for(const side of [-1,1]){
    const p=pt(.532*side,.58,1.627)
    line.bead(p,[.164,.164,.104],ink)
    shine.bead(add(p,0,0,.053),[.142,.142,.107],cream)
    line.hoop(add(p,0,0,.132),.141,.013,blood,[0,0,0],20)
    line.box([side*.44,.536,-1.617],[.191,.143,.066],ink)
    shine.box([side*.44,.548,-1.658],[.163,.082,.035],pink)
 }
 line.box([0,.414,1.644],[.71,.223,.078],ink)
 for(let j=-3;j<=3;j++)shine.box([j*.095,.43,1.693],[.027,.135,.054],0x9acbe8)
 line.box([0,.24,1.629],[1.423,.118,.14],ink)
 shine.box([0,.244,1.698],[1.368,.075,.05],cream)
 line.box([0,.314,-1.628],[1.24,.107,.147],ink)
 line.mount(car,'flat','Cab · keyline');shine.mount(car,'flat','Cab · glass and whitewalls')
 const shell=hull.mount(car,'matte','Cab · yellow lacquer')
 // Screen print fixed to the metal, without a screen-space moiré at distance.
 shell.material=shell.material.clone()
 shell.material.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 carPoint;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncarPoint=position;')
   sh.fragmentShader='varying vec3 carPoint;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 grid=mat2(.8,.6,-.6,.8)*vec2(carPoint.x+carPoint.z,carPoint.y+carPoint.z*.11)*36.;
     float dots=length(fract(grid)-.5);
     outgoingLight*=.93+.105*smoothstep(.134,.195,dots)*(1.-smoothstep(.38,.89,fwidth(grid.x)));
     #include <opaque_fragment>`)
 }
 shell.material.customProgramCacheKey=()=> 'pop-ink5'
 oval(g,anchor[0],anchor[2],1.41,2.85,.224,'#090831',.861,.51)
 for(const side of [-1,1])for(let j=0;j<8;j++){
   const q=side*3.52+j*.037
   g.strokeStyle=j%2?'#fdaf292b':'#18b6ff4a';g.lineWidth=.043
   g.beginPath();g.moveTo(q,-7.2);g.lineTo(q+side*.72,6.74);g.stroke()
 }
 for(let j=0;j<5;j++){
   const a=.7+j*.037
   s.lights.rod([2.32-a*.16,.017,1.72],[1.62-.45*j,.018,2.23+.14*j],.029,j%2?pink:cream,3,.001)
 }
 s.lamps.push([[2.52,.56,1.48],1.66,0xfff16a,.617],[[3.53,.56,1.67],1.66,0xfff16a,.617])
 return s.finish('X · 黄车入画',0,.95,.018)
}

export function rain5(s:Workshop){
 const p=pt(-1.17,3.27,-3.91)
 const jelly=new T.Group();jelly.name='水母 · 讯号';s.group.add(jelly)
 const bell=new Inlay()
 bell.surface(64,25,(u,v)=>{
   const a=TAU*u,h=PI*.527*v
   const r=.727*sin(h)*(1.+.031*cos(12*a)*v)
   const y=.551*cos(h)+.062*cos(12*a)*v**6
   return [pt(r*sin(a),y,r*cos(a)),mix(0xff67cb,0x16bcf5,v)]
 })
 const glass=bell.mount(jelly,'glass','Sign · jelly bell')
 const clock={value:0}
 glass.renderOrder=5
 glass.material=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true,
  uniforms:{time:clock},vertexShader:`
    varying vec3 aim,norm,p;
    void main(){
      p=position;vec4 q=modelViewMatrix*vec4(position,1.);
      aim=-q.xyz;norm=normalMatrix*normal;
      gl_Position=projectionMatrix*q;
    }`,
  fragmentShader:`
   varying vec3 aim,norm,p;uniform float time;
   void main(){
     float a=atan(p.x,p.z);
     float edge=pow(1.-abs(dot(normalize(aim),normalize(norm))),2.);
     float h=length(p.xz);
     float ridge=.031/max(.031,abs(sin(a*6.+h*.74)));
     float bars=smoothstep(.28,.62,fract(p.y*49.+time*1.58));
     vec3 c=mix(vec3(.015,.527,1.),vec3(1.,.063,.626),smoothstep(.04,.481,p.y));
     float alpha=.068+.155*bars+.507*edge+.54*ridge;
     c+=vec3(.82,.77,.76)*ridge*edge;
     gl_FragColor=vec4(c,alpha*.57);
     #include <colorspace_fragment>
   }`
 })
 const threads=new Inlay()
 for(let k=0;k<19;k++){
   const a=k*TAU/19
   const r=(k%2?.58:.328)
   const h=1.084+.214*sin(k*82.33)+.293*cos(k*54.9)
   const q=pt(sin(a)*r,0,cos(a)*r)
   threads.thread(Array.from({length:26},(_,j)=>{
     const t=j/25
     return add(q,t*(.265+.18*sin(a+7*t)),-h*t,.22*t*cos(a-6*t))
   }),k%3===0?.017:.007,k%3===0?0xef50d5:0x5de8ff,33,4)
 }
 for(let j=0;j<3;j++)threads.hoop([0,.018+j*.041,0],.724-j*.005,.007,j===0?light:0x278aff,[PI/2,0,0],68)
 const rays=threads.mount(jelly,'flat','Sign · filaments')
 rays.material=rays.material.clone();rays.material.transparent=true
 rays.material.opacity=.774;rays.material.depthWrite=false;rays.material.blending=T.AdditiveBlending
 rays.material.onBeforeCompile=sh=>{
   sh.uniforms.swim=clock;sh.vertexShader='uniform float swim;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    float y=max(0.,-position.y);
    transformed.x+=y*(.109*sin(2.6*swim-5.2*y)+.173*sin(swim-.61*y));
    transformed.z+=.143*y*cos(1.72*swim+position.x-4.6*y);
   `)
 }
 rays.material.customProgramCacheKey=()=> 'glow-fibre-5'
 rays.renderOrder=6
 const service=new Inlay()
 for(let i=0;i<4;i++){
   service.hoop([p[0],.028,p[2]],.427+.242*i,.012,i%2?pink:light,[PI/2,0,0],58)
 }
 const dish=service.mount(s.group,'glass','Sign · projection ring')
 dish.renderOrder=1
 s.ticks.push(t=>{
   clock.value=t
   const breath=sin(1.72*t)
   jelly.position.set(p[0]+.228*cos(.59*t),p[1]+.233*sin(t*.87),p[2]+.164*sin(.39*t))
   jelly.rotation.set(.095*sin(t*.85),.11*t,.104*cos(t*.711),'YXZ')
   jelly.scale.set(.92+.069*breath,1.-.117*breath,.92+.069*breath)
 })
 const g=s.floor.paper,r=s.random
 oval(g,p[0],p[2],1.654,2.539,.0,'#1bc8fb',.256)
 for(let k=0;k<120;k++){
  const x=r(-4.15,4.28),z=r(-10,10)
  const tint=k%5===0?'#ff9677':k%2?'#5ffdff':'#ff1d86'
  oval(g,x,z,.018+r(.0,.04),r(.078,.748),r(-.06,.06),tint,r(.13,.34))
 }
 // Tramline studs and riveted utility covers, interrupted by the doorways.
 for(const sign of [-1,1]){
   for(let i=0;i<=6;i++){
    const z=-9+3*i,x=3.386*sign
    if(z===0&&sign===-1)continue
    s.metal.box([x,.011,z],[.331,.016,1.41],0x233444)
    for(let n=0;n<16;n++)s.metal.box([x,.023,z+(n-7.5)*.083],[.29,.012,.032],0x537077)
    for(let h=0;h<3;h++)s.lights.box([x-sign*.238,.013,z+h*.174],[.043,.012,.096],sign>0?pink:light)
   }
 }
 return s.finish('XI · 深水电波',.827,1.06,.016)
}
