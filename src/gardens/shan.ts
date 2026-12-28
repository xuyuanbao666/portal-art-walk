import * as T from 'three'
import {cranes,cascade} from './karst'
import {Sheet,Grove,col,lerp,pt,add,rand,cos,sin,tau,min,max,abs,pow,lighting,dome,tuft,falling,type Maps,type Frame} from './atelier'
import {sunDisc,pagoda,branchTree,birds} from './east'

function driftingMist(s:T.Scene,wash:T.Texture):Frame{
  const cards=new Sheet()
  for(let j=0;j<3;j++){
    const radius=14+j*10
    for(let i=0;i<=96;i++){
      const a=tau*i/96,x=radius*sin(a),z=-radius*cos(a)
      const top=3.62+j*1.23+1.2*cos(a*6.0+j)
      const b=cards.vert([x,-6,z],0xffffff,i/12,0)
      cards.vert([x,top,z],0xffffff,i/12,1)
      if(i)cards.face(b-2,b,b+1,b-1)
    }
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime:{value:0},wash:{value:wash}},
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 st;uniform sampler2D wash;uniform float uTime;void main(){'+
      'vec2 q=st*vec2(.5,.8)+vec2(.007*uTime,.0);float ink=texture2D(wash,q).r;float wick=texture2D(wash,q*vec2(.54,2.83)-vec2(.011*uTime,0.)).g;float f=1.-smoothstep(.31,.93,st.y+.135*ink+.19*wick-.085);'+
      'gl_FragColor=vec4(vec3(.86,.84,.73),.87*f);\n#include <colorspace_fragment>\n}'
  })
  s.add(new T.Mesh(cards.geom(),mat))
  return t=>{mat.uniforms.uTime.value=t}
}
export function shan(s:T.Scene,art:Maps):Frame {
  const r=rand(619)
  s.userData.walkBounds=[-4.53,4.53,-7.91,7.91]
  s.userData.blocks=[[-4.89,0,.16,8.6],[4.89,0,.16,8.6],[0,-8.24,5,.09],[0,8.24,5,.09]]
  const sky=dome(s,art.paper)
  s.background=new T.Color(0xf1ead8)
  s.fog=new T.FogExp2(0xecebdc,.019)
  lighting(s,0xfff9e9,0xb6b2a8,1.65,0xffe8bc,2.41,-4,3)
  const stone=new Sheet(),tiles=new Sheet(), ink=new Sheet(),foliage=new Grove(),maple=new Grove(),building=new Sheet()
  const mist=driftingMist(s,art.wash),fall=cascade(s,art,foliage,ink),flight=cranes(s)
  const flock=birds(s,11,.62)
  const leaves=falling(s,[0xde4b1e,0xff6827,0xc62f18,0x8c2117],118,.91)
  sunDisc(s,-7.4,37,-103,8.1,0xe6321e,art.wood)
  // Granite spires. Fine ink lines follow clefts along the walls, fading into the clouds.
  function peak(x:number,z:number,h:number,w:number,level:number){
    const a=r(0,tau),n=level===0?51:level===1?24:17,count=level===0?21:level===1?11:8
    const phase=r(0,tau)
    const base=level===2?0x426368:level?0x294544:0x1c3633
    const bottom=-7
    const tiltX=w*r(-.41,.41),tiltZ=w*r(-.33,.33)
    const top=pt(x+tiltX,h,z+tiltZ)
    const previous:[number,number,number][]=[]
    const local=rand(Math.floor(x*13+z*495))
    for(let j=0;j<=count;j++){
      const t=j/count,y=bottom+t*(h-bottom)
      const width=w*(1.29-t*.65)*(j===count?.006:1-.81*pow(t,8))
      for(let i=0;i<=n;i++){
        const b=tau*i/n, d=b+sin(t*5+a)*.074
        const crest=sin(b*7+phase+t*2)*.11+sin(b*13+t*.72)*.12+.1*cos(3*d-phase)+.18*cos(5*d-1.71)
        const radius=width*(1+crest+.046*sin(b*6-j))
        const x0=x+tiltX*t+cos(d)*radius,z0=z+tiltZ*t+sin(d)*radius
        const y0=y+(j===count?0:w*(.16*sin(d*6+t*11)+.13*cos(2*d+phase)))
        const fade=pow(1-min(1,max(0,(y0+4)/(h+3))),2.95)
        const pigment=col(base,max(.12,.92+.43*cos(b)+.37*cos(6*d)+.31*sin(13*b+1.13)))
        const c=lerp(pigment,0xe1e1d0,fade*.98+.029*(1+cos(d)))
        const k=stone.vert([x0,y0,z0],c,i/n*3.3+.18*cos(t*3.2),t*1.37)
        if(i&&j)stone.face(k-n-2,k-n-1,k,k-1)
        const edge=pt(x0+cos(d)*.041,y0,z0+sin(d)*.041)
        if(level<2&&j>3&&i%2===0&&y0>.43&&j<count){
          const w=local(.028,.115),dx=sin(d)*w,dz=-cos(d)*w
          const prev=previous[i]
          const tone=lerp(0x111d21,c,local(.04,.59))
          ink.quad(prev,add(prev,dx*.73,0,dz*.73),add(edge,dx,0,dz),edge,tone)
          if(local()<.41)ink.tri(edge,add(edge,-dx*1.5,-.031,-dz*1.5),add(edge,-.22*dx,local(.12,.51),-.22*dz),tone)
        }
        previous[i]=edge
        if(j>=count-1&&level!==2&&local()<.38){
          const size=local(.049,.127)*w
          tuft(foliage,[x0,y0,z0],size,size*local(.41,1.4),0x192c2b,b)
        }
      }
    }
    return top
  }
  for(let level=2;level>=0;level--){
    const count=[13,28,53][level]
    for(let i=0;i<count;i++){
      const a=tau*(i+r(-.31,.31))/count,R=[26,43,66][level]+r(-4,5)
      const sun=max(0,cos(a))**14
      const path=max(0,sin(a))**26
      const height=R*r(.22,.58)*(1-sun*.86)*(1-path*.52)
      if(level===0&&(cos(a)>.73||sin(a)>.77||cos(a)<-.85))continue
      peak(sin(a)*R,-cos(a)*R,height,r(2.74,5.34)+level*1.16,level)
    }
  }
  const p=peak(-4.82,-20.2,2.5,3.55,0)
  pagoda(building,p[0],p[1]-.38,p[2],.94,4,false)
  branchTree(ink,foliage,p[0]-2.81,p[2]+.96,1.97,'pine',p[1]-2.3)
  const q=peak(19,3.62,2.88,5.4,0)
  pagoda(building,q[0],q[1]-.36,q[2],1.16,3,false)
  for(const [x,y,z] of [p,q]){
    for(let j=0;j<4;j++)building.box(x,y-.96-.23*j,z,4.11+.27*j,.235,4.08+.27*j,j%2?0x656859:0x849087)
    for(let j=0;j<27;j++){
      const fy=y-.82-.176*j, zz=z+1.92+j*.196
      building.box(x+.13,fy,zz,1.53,.22,.31,j%2?0x777971:0x979183)
      for(const sign of [-1,1]){
        const xx=x+.13+sign*.769
        building.box(xx,fy-.02,zz,.125,.237,.31,0x374445)
        if(j%4===0)building.box(xx,fy,zz,.11,.69,.117,0x433932)
        building.tube([xx,fy+.64,zz],[xx,fy+.464,zz+.196],.037,.038,0x362b26,5)
        if(j%5===0)tuft(foliage,[xx+sign*.81,fy+.15,zz],.93,.58,0x283f36,j)
      }
      if(j>5&&j%5===0){
        building.box(x+.13,fy-1.72,zz,.84,1.75,.73,0x3c4540)
      }
    }
  }
  const c=peak(12,-19,5.73,4.1,0)
  branchTree(ink,foliage,c[0],c[2],3.47,'pine',c[1]-.71)
  const d=peak(-18,5,5.31,5.16,0)
  branchTree(ink,foliage,d[0],d[2],3.99,'pine',d[1]-.84)
  stone.disk(0,-6,0,102,102,0xece8d9,60)
  // Paved overlook. Open on all four sides to the surrounding peaks.
  tiles.box(0,-4.2,0,10.24,4.171,17.04,0x383f40)
  for(let i=0;i<10;i++)for(let j=0;j<17;j++){
    const x=i-4.5,z=j-8
    const light=.76+.18*cos(x*1.6+z*.75)+r(-.08,.13)
    const c=lerp(0xc4bbaa,0x70796b,max(0,abs(x)-2.88)*.42)
    tiles.box(x,-.053,z,.992,.054,.992,col(c,light))
  }
  for(const side of [-1,1]){
    const x=side*4.89
    for(let i=0;i<=10;i++){
      const z=-8+1.6*i
      tiles.box(x,-.04,z,.31,.87,.31,0x66675c)
      tiles.box(x,.79,z,.39,.082,.39,0x66675c)
      tiles.box(x,.86,z,.26,.16,.26,0x7e7d6e)
      if(i<10){
        tiles.box(x,.61,z+.8,.17,.11,1.61,0x787969)
        tiles.box(x,.27,z+.8,.11,.081,1.61,0x686b61)
      }
    }
    for(const z of [-8.24,8.24]){
      tiles.box(side*2.46,.18,z,4.72,.11,.16,0x78796d)
      tiles.box(side*2.46,.58,z,4.72,.13,.16,0x78796d)
    }
  }
  for(let i=-2;i<=2;i++){
    for(const z of [-8.24,8.24])tiles.box(i*1.93,0,z,.22,.74,.22,0x585955)
  }
  // Low bamboo thickets with individual calligraphic leaves.
  for(let i=0;i<78;i++){
    const x=(i%2===0?-1:1)*r(5.31,6.52),z=r(-9.2,9.2)
    if(abs(z)<2.96)continue
    const h=r(1.15,4.7)
    const v=r(-.078,.078),w=r(.018,.048)
    let p=pt(x,-.36,z)
    for(let j=0;j<=7;j++){
      const q=add(p,v,h/8,.079)
      ink.tube(p,q,w,w*.93,0x3c493b,5)
      ink.tube(add(q,0,-.03,0),q,w*1.27,w*1.27,0x152321,5)
      if(j>3)for(let k=0;k<9;k++){
        const a=k*2.4,l=r(.24,.69)
        const mid=add(q,l*cos(a)*.43,r(0,.29),l*sin(a)*.51)
        const end=add(q,l*cos(a),r(-.22,.12),l*sin(a))
        ink.quad(q,add(mid,-.039,0,.022),end,add(mid,.041,0,-.023),0x223731)
      }
      p=q
    }
  }
  branchTree(ink,maple,-9.87,-2.2,5.37,'maple',-.81)
  branchTree(ink,maple,9.81,7.24,5.44,'maple',-.81)
  branchTree(ink,foliage,-6.91,6.88,5.6,'pine',-.53)
  branchTree(ink,foliage,9.42,-6.18,4.92,'pine',-.63)
  const shade=new Sheet()
  for(const side of [-1,1]){
    const x=side*4.89
    shade.quad([x,.003,-8.12],[x-side*.31,.003,-8.12],[x-side*.31,.003,8.12],[x,.003,8.12],0x231f22)
    for(let i=0;i<10;i++){
      const z=-8+i*1.6
      shade.quad([x+.11,.003,z],[x-.11,.003,z],[x-side*1.12-.11,.003,z+.64],[x-side*1.12+.11,.003,z+.64],0x1d2623)
      const a=x-side*.79
      shade.quad([a,.003,z+.42],[a-side*.16,.003,z+.42],[a-side*.16,.003,z+2.02],[a,.003,z+2.02],0x1d2623)
    }
  }
  shade.mount(s,undefined,{transparent:true,opacity:.25,depthWrite:false,forceSinglePass:true})
  // Stone balustrade: cloud medallions and paired frame borders, engraved on each bay.
  for(const side of [-1,1]){
    const x=side*4.89
    for(let i=0;i<10;i++){
      const z=-7.2+i*1.6
      for(const j of [-1,1]){
        tiles.box(x,.11,z+j*.623,.19,.49,.074,0x595e57)
        tiles.box(x,.35,z+j*.223,.12,.21,.049,0x62645d)
        tiles.box(x,.43,z+j*.417,.088,.052,.46,0x545b57)
      }
      for(let n=0;n<16;n++){
        const f=(u:number)=>pt(x,.473+.125*cos(u*tau/16),z+.155*sin(u*tau/16))
        tiles.tube(f(n),f(n+1),.024,.025,0x848479,4)
      }
      const a=x-side*.165
      tiles.box(a,.024,z+.8,.04,.721,.088,0x3d413f)
      tiles.box(a,.49,z+.8,.06,.039,.212,0x606157)
      tiles.box(a,.36,z+.8,.06,.039,.189,0x606157)
    }
  }
  for(const x of [-4.16,4.16])for(const z of [-7.31,7.31]){
    const plinth=(y:number,w:number,h:number,tone:number)=>tiles.box(x,y,z,w,h,w,tone)
    plinth(.002,.56,.12,0x777869);plinth(.123,.417,.086,0x454d48)
    tiles.tube([x,.202,z],[x,.793,z],.156,.128,0x68746b,8)
    plinth(.751,.48,.066,0x797b70);plinth(.81,.36,.356,0xffd28e)
    for(const dx of [-.173,.173])for(const dz of [-.173,.173])tiles.box(x+dx,.81,z+dz,.044,.41,.044,0x282b29)
    plinth(1.17,.55,.059,0x252e2b)
    tiles.tube([x,1.186,z],[x,1.39,z],.413,.101,0x38403c,8)
    tiles.tube([x,1.38,z],[x,1.52,z],.077,.012,0x414741,8)
    s.userData.blocks.push([x,z,.32,.32])
  }
  const ashlar=tiles.mount(s,art.wood)
  ashlar.material.onBeforeCompile=shader=>{
    shader.uniforms.paper={value:art.wash}
    shader.fragmentShader='uniform sampler2D paper;\n'+shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb*=.79+.34*texture2D(paper,vMapUv*1.39).r;')
  }
  const mountains=stone.mount(s,art.wash)
  mountains.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      'vec2 uvw=vMapUv;float grain=texture2D(map,uvw*vec2(3.,1.41)).g;'+
      'float dry=texture2D(map,uvw*vec2(9.1,1.7)+vec2(.041*grain,.03)).r;'+
      'float valleys=texture2D(map,uvw*vec2(1.41,.88)).r;'+
      'float wick=smoothstep(.19,.93,valleys*.65+dry*.35);'+
      'vec3 paper=vec3(.814,.807,.71);diffuseColor.rgb=mix(diffuseColor.rgb*(.42+.49*dry),paper,.29*wick+.046*grain);')
  }
  building.mount(s,art.wood)
  ink.mount(s)
  foliage.mount(s,art.ink,{alphaTest:.25})
  maple.mount(s,art.ink,{alphaTest:.39})
  return (t,c)=>{fall(t);flight(t);foliage.sway(t);maple.sway(t);sky(t,c);mist(t,c);leaves(t,c);flock(t,c)}
}




