import {sailboat,shrine} from './tide'
import * as T from 'three'
import {Sheet,Grove,col,pt,add,rand,cos,sin,tau,max,abs,pow,PI,lighting,dome,falling,pond,glows,type Pt,type RGB,type Maps,type Frame} from './atelier'
import {sunDisc,pagoda,branchTree,birds} from './east'

const indigo=0x0b243d, ivory=0xfff5d6, vermilion=0xc93319

// The two edges of each rolling wave follow different cubic curves. Ribbons of
// Prussian blue run all the way to the lip. Curled foam fingers are real relief.
function breaker(s:T.Scene,x:number,z:number,scale:number,sign:number,angle:number,phase:number):Frame{
  const r=rand(1319+Math.ceil(phase*15)),sh=new Sheet()
  function cubic(a:number,b:number,c:number,d:number,t:number){
    const u=1-t
    return a*u*u*u+3*b*t*u*u+3*c*u*t*t+d*t*t*t
  }
  const surf=(t:number,u:number,d=0)=>{
    const sx=cubic(-14,-7,-4.1,2.1,t),sy=cubic(-.4,1.46,13.41,5.58,t)
    const ex=cubic(4.71,-2.83,-1.21,2.14,t),ey=cubic(-.87,1.42,7.92,5.49,t)
    const wave=sin(18*u+22*t)*.052+sin(10*t+phase)*.117
    return pt(sx*(1-u)+ex*u+wave,sy*(1-u)+ey*u+wave*.33,d+.64*sin(t*3.71)+sin(13*u+t)*.05)
  }
  const palette=[indigo,0x1d5875,0x265f83,0x388ba1,0x335e7d,0x1e4768,0x21506e,0x276b8b,0x3089a7,0x174267,0x183b5d,0x1b507d]
  for(let j=0;j<=63;j++){
    const u=j/63
    const c=j===63||j===1?indigo:j%13===7?ivory:j%9===5?0x9fd0cb:palette[Math.floor(r()*palette.length)]
    for(let i=0;i<=64;i++){
      const t=i/64
      const p=surf(t,u)
      const k=sh.vert(p,t>.96+.025*sin(u*43)?ivory:c,i/31,j/29)
      if(i&&j)sh.face(k-66,k-65,k,k-1)
    }
  }
  for(const edge of [0,1])for(let j=0;j<64;j++){
    const a=surf(j/64,edge),b=surf((j+1)/64,edge)
    sh.quad(a,b,add(b,.17,-.34,-.88),add(a,.17,-.34,-.88),edge===1?indigo:0x165275)
    sh.tube(a,b,.041,.049,indigo,4)
    if(edge===1){
      for(let k=1;k<5;k++){
        const t=k/5
        const offset=(p:Pt)=>add(p,.17*t+.024,-.34*t,-.88*t)
        sh.tube(offset(a),offset(b),.012,.012,k%2?0x296d8e:0x70a4aa,3)
      }
    }
  }
  const foam=(p:Pt,w:number,c=ivory)=>{
    const n=w>.09?8:5
    for(let k=0;k<n;k++){
      const a=k*tau/n,b=(k+1)*tau/n
      sh.tri(add(p,0,0,w*.4),add(p,w*cos(a),w*sin(a),0),add(p,w*cos(b),w*sin(b),0),c)
    }
  }
  for(let i=0;i<75;i++){
    const t=r(.31,1),root=surf(t,r(0,.145),.1)
    const f=t>.7?1.2:.46
    const start=add(root,r(-.61,.33),r(-.24,.47),r(0,.3))
    const length=r(.23,1.71)*f
    const height=r(.32,1.36)*f
    const w=r(.05,.18)
    let p=start
    for(let j=1;j<=9;j++){
      const a=j/9
      const q=add(start,a*length,height*(a*2.26-a*a*2.19)+(.7-t)*a*length,.23*a)
      sh.tube(p,q,w*(1.13-a),w*(1-.86*a),ivory,4,0)
      if(j%2===0)foam(q,w*(1.62-a))
      p=q
    }
    foam(p,w*.56)
    for(let k=0;k<6;k++)foam(add(p,r(-.43,.71),r(-.77,.64),r(-.25,.81)),r(.012,.084))
  }
  for(let i=0;i<91;i++){
    const q=surf(r(.69,1),r(.03,.27),.18)
    foam(add(q,r(-.37,.43),r(-.21,.52),.34),r(.041,.176))
  }
  for(let i=0;i<90;i++){
    const q=surf(r(.06,.77),r(.94,1),.19)
    foam(add(q,r(-.28,.27),r(-.28,.27),.15),r(.051,.17))
  }
  const mesh=sh.mount(s)
  const clock={value:phase}
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.waveTime=clock
    shader.vertexShader='uniform float waveTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed=position;float t=waveTime;float y=position.y;'+
      'float lip=smoothstep(3.1,6.4,y)*smoothstep(-4.1,1.7,position.x);'+
      'transformed.x+=lip*(.63*sin(t)*cos(.37*y)+.17*sin(2.*t+position.z));'+
      'transformed.y+=lip*(.49*cos(t+.47*position.x)-.21*sin(t*.7+.46*y));'+
      'transformed.z+=.13*sin(t*.65+.64*position.x+y*.34)*smoothstep(.1,5.,y);')
  }
  mesh.scale.set(scale*sign,scale,scale)
  mesh.position.set(x,0,z)
  mesh.rotation.y=angle
  return t=>{
    clock.value=t*1.24+phase
    mesh.scale.y=scale*(1+.035*sin(t*.82+phase))
    mesh.position.y=.19*scale*sin(t*.92+phase)
    mesh.position.x=x+.29*scale*cos(.73*t+phase)
  }
}

export function ukiyo(s:T.Scene,art:Maps):Frame{
  const sky=dome(s,art.print)
  const r=rand(369)
  s.userData.walkBounds=[-4.58,4.58,-8.32,8.32]
  s.userData.blocks=[[-4.91,0,.143,8.61],[4.91,0,.143,8.61]]
  s.background=new T.Color(0xffe3b6)
  s.fog=new T.FogExp2(0xf8e8c7,.0063)
  lighting(s,0xfff3c7,0xda9c86,1.47,0xffe0ac,2.74,-2,5)
  const sea=pond(s,art.wood,true),petals=falling(s,[0xffbeaa,0xffd9d2,0xffe1db,0xffefda],191,.91)
  const flock=birds(s,9,.58)
  const blue=new Sheet(),piers=new Sheet(),branches=new Sheet(),sakura=new Grove(),lines=new Sheet()
  const lamps:[Pt,number,RGB][]=[]
  sunDisc(s,4.5,28,-89,14.6,0xe9421b,art.wood)
  // Snow cap and pigment striations on the sides of Fuji.
  for(let i=0;i<=156;i++){
    const a=tau*i/156
    const snow=.63+.07*sin(a*27)+.096*cos(a*61)+.067*sin(a*8)
    const bands=[0,.23,.45,snow-.011,snow,.94,1]
    for(let j=0;j<bands.length;j++){
      const t=bands[j],rad=2.22+28.5*pow(1-t,1.29)
      const c=j>3?(i%5===0?0xbbd1d2:0xfcf8e4):j===3?0x0a3859:i%4===0?0x3b7a93:0x184b72
      const v=blue.vert([rad*sin(a)-2.3,t*17.25+cos(a*11)*.24,rad*cos(a)-61],c,i/16,t*5)
      if(i&&j)blue.face(v-8,v-7,v,v-1)
    }
  }
  blue.disk(-2.3,17.21,-61,2.36,2.36,0xfffce1,64)
  for(let j=0;j<3;j++){
    const R=39-j*5
    for(let i=0;i<=360;i++){
      const a=tau*i/360
      const h=R*(.092+.028*sin(17*a+j)+.017*cos(a*32-j)+.019*cos(a*6+j))*(1-.76*max(0,cos(a))**11)
      const x=R*sin(a),z=-R*cos(a)
      const k=blue.vert([x,-1,z],0x142f54,i/36,0)
      blue.vert([x,h,z],[0x698e93,0x31758a,0x164869][j],i/36,1)
      if(i)blue.face(k-2,k,k+1,k-1)
    }
  }
  const waves=[breaker(s,-7.47,-16.4,1.16,1,-.13,.39),breaker(s,12.2,-17.7,.74,-1,.14,2.7),
    breaker(s,-5.4,-26.7,.54,1,0,3.2),breaker(s,-1.7,-12.81,.32,1,.13,4.6),
    breaker(s,-18.5,2.3,.88,-1,PI/2,5.7),breaker(s,17.2,-2.2,1.13,1,-PI/2,.78),
    breaker(s,9.63,21,1.16,1,PI,1.6),breaker(s,-7.2,18.1,.64,-1,PI,2.4)]
  for(let j=0;j<1200;j++){
    const x=r(-27,27),z=r(-29,29)
    if(abs(x)<6.88&&abs(z)<9.21)continue
    const l=r(.12,1.66),h=r(.011,.077)
    const c=[0x98d1c9,0x64adc0,0x205d85,ivory][j%4]
    lines.quad([x-l,.013,z],[x,.018,z+.076],[x+l,.022,z],[x,.06,z-h],c)
  }
  // Vermilion walkway, exposed grain, iron nail heads, ringed paper lanterns.
  piers.box(0,-1.2,0,10.3,1.187,17.5,indigo)
  for(let j=0;j<46;j++){
    const z=(j-22.5)*.38
    const tint=col(0xab6444,r(.61,1.17))
    piers.box(0,-.09,z,10.23,.09,.361,tint)
    for(let i=-2;i<=2;i++)for(const a of [-1,1])lines.disk(i*2.16,.004,z+a*.116,.023,.021,indigo,8)
  }
  function lamp(x:number,y:number,z:number,w:number){
    const bands=[.69,.81,.91,.97,1,1,1,.97,.91,.81,.69]
    for(let i=0;i<=10;i++){
      for(let j=0;j<=16;j++){
        const a=tau*j/16,r=bands[i]*w
        const k=lines.vert([x+r*cos(a),y+i*w*.28,z+r*sin(a)],col(i===0||i===10?indigo:0xff772f,.64+.84*sin(PI*i/10)),j/16,i/10)
        if(i&&j)lines.face(k-18,k-17,k,k-1)
      }
      if(i%2===0)lines.tube([x,y+i*w*.28,z],[x,y+i*w*.28+.013,z],(bands[i]+.024)*w,(bands[i]+.024)*w,indigo,16)
    }
    lines.tube([x,y-.23,z],[x,y,z],.036,.025,vermilion,6)
    lamps.push([[x,y+w*1.27,z+.12],w*2.19,col(0xff7238,.47)])
  }
  for(const side of [-1,1]){
    const x=side*4.86
    for(const y of [.24,.57,.89]){
      piers.box(x,y,0,.15,.115,17.52,vermilion)
      lines.box(x,y+.11,0,.17,.027,17.53,indigo)
    }
    for(let j=0;j<=10;j++){
      const z=-8.43+j*1.684
      piers.box(x,-.07,z,.26,1.19,.26,vermilion)
      lines.box(x,1.11,z,.32,.081,.32,indigo)
      lines.box(x,1.19,z,.25,.037,.25,0xe7b95d)
      if(j<10){
        for(let k=1;k<=3;k++){
          const at=z+k*.421
          lines.box(x,.341,at,.071,.622,.062,indigo)
          lines.box(x,.53,at,.093,.19,.092,vermilion)
        }
      }
      for(const y of [.18,.81,1.04])lines.box(x,y,z,.289,.036,.297,0xf6b24a)
      if(j%3===0){
        const m=x-side*.43
        piers.box(x,1.1,z,.14,1.87,.14,indigo)
        piers.box(x-side*.31,2.77,z,1.03,.13,.13,indigo)
        lines.tube([m,2.8,z],[m,2.43,z],.014,.014,indigo)
        lamp(m,2.16,z,.226)
        piers.tube([x,2.45,z],[m,2.79,z],.041,.033,vermilion,6)
        for(let i=0;i<5;i++){
          const a=i*tau/5
          lines.tube([m+.041*cos(a),2.12,z+.041*sin(a)],[m+.059*cos(a),1.985,z+.059*sin(a)],.01,.007,0xffc13b,4)
        }
        s.userData.blocks.push([m,z,.192,.193])
      }
    }
  }
  for(const side of [-1,1]){
    for(const [x,z] of [[side*10.91,side*5.8],[side*11.18,-side*3.85]]){
      for(let j=0;j<5;j++){
        const d=1.61-j*.22
        const p=pt(x+side*.31*cos(j),j*.17-.18,z+.24*sin(j))
        piers.tube(p,add(p,0,.21,0),d,d-.23,j%2?0x224968:0x1c394a,11)
        piers.disk(p[0],p[1]+.193,p[2],d-.21,d-.21,0x325368,11)
      }
    }
    branchTree(branches,sakura,side*10.91,side*5.8,6.15,'sakura',-.92)
    branchTree(branches,sakura,side*11.18,-side*3.85,5.81,'sakura',-.92)
  }
  pagoda(piers,13.5,.31,11.47,1.35,5,true)
  piers.box(13.5,-1,11.47,8,1.31,8,0x25425b)
  const boat=sailboat(s,art),breeze=shrine(piers,lines,s)
  const shade=new Sheet()
  for(const side of [-1,1]){
    const x=side*4.87
    for(let j=0;j<=10;j++){
      const z=-8.43+j*1.684
      const len=j%3===0?2.29:1.43
      shade.quad([x+.155,.003,z],[x-.155,.003,z],[x-side*len-.11,.003,z+.72],[x-side*len+.11,.003,z+.72],indigo)
    }
    for(const span of [.33,.77,1.11]){
      const a=x-side*span
      shade.quad([a,.003,-8.26],[a-side*.13,.003,-8.26],[a-side*.13,.003,8.49],[a,.003,8.49],indigo)
    }
  }
  shade.mount(s,undefined,{transparent:true,opacity:.37,depthWrite:false,forceSinglePass:true})
  // Floating white spray follows parabolic arcs before breaking up at the trough.
  const drops=new Sheet()
  for(const [x,y,z,scale] of [[-5.68,6.48,-16.29,1.19],[10.83,4.1,-17.58,-.74],[-1.04,1.73,-12.7,.32]]){
    for(let j=0;j<192;j++){
      const w=r(.021,.085)*abs(scale)
      const p=pt(x+scale*r(-.51,.6),y+abs(scale)*r(-1.09,1.31),z+r(.13,1.76))
      drops.quad(add(p,-w,0,0),add(p,0,-w*.71,.023),add(p,w,0,0),add(p,0,w*1.11,-.023),j%5?ivory:0x82bcbd)
    }
  }
  const spray=drops.mount(s)
  spray.frustumCulled=false
  const time={value:0}
  spray.material.onBeforeCompile=shader=>{
    shader.uniforms.time=time
    shader.vertexShader='uniform float time;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      'float id=floor(float(gl_VertexID)*.25);float seed=sin(id*4.137);float t=fract(time*(.41+.17*seed)+id*.37);'+
      'float dir=position.x>5.?-.79:1.;float h=smoothstep(0.,5.,position.y);'+
      'vec3 transformed=position+vec3(dir*(1.7+.61*seed)*t,(2.7+seed)*t-7.7*t*t,t*(.86+seed))*(h+.31);')
  }
  // Inlaid caps, plank seams and the curved marks of the printmaker's gouge.
  for(let i=0;i<46;i++){
    const z=.38*(i-22.5)
    for(let j=0;j<7;j++){
      const x=r(-4.05,4.05),l=r(.23,.74),d=z+r(-.14,.134)
      const c=r()<.73?0x834337:0xd67e55
      for(let k=0;k<5;k++){
        const u=k/5,v=(k+1)/5
        const p=(a:number,o:number)=>pt(x+2*l*(a-.5),.007,d+.018*sin(PI*a)+.022*o*sin(PI*a))
        lines.quad(p(u,0),p(v,0),p(v,.57),p(u,.57),c)
      }
    }
  }
  blue.mount(s,art.wood)
  const walkway=piers.mount(s,art.wood)
  walkway.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      'float f=texture2D(map,vMapUv).r;float ink=1.-smoothstep(.34,.69,f);'+
      'diffuseColor.rgb*=vec3(.91,.85,.78)+vec3(.21,.22,.29)*f-ink*.17;')
  }
  lines.mount(s)
  branches.mount(s)
  sakura.mount(s,art.sakura,{alphaTest:.34})
  const glow=glows(s,lamps,0)
  return (t,c)=>{
    time.value=t;boat(t);breeze(t);sakura.sway(t);sky(t,c);sea(t,c);petals(t,c);flock(t,c);glow(t,c)
    for(const f of waves)f(t,c)
  }
}
