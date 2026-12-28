import * as T from 'three'
import {Sheet,Grove,tuft,col,pt,add,rand,sin,cos,tau,max,min,abs,pow,type Pt,type RGB,type Maps} from './atelier'
import {branchTree} from './east'

// A cascade broken into fine ribbons. The sliver of reflected sky is painted in
// two sliding layers and disappears into cloud at the base of the cliff.
export function cascade(s:T.Scene,art:Maps,grove:Grove,branches:Sheet){
  const r=rand(95),cliff=new Sheet(),spray=new Sheet()
  const x=4.58,z=19.36,h=9.23
  const wall=(u:number,v:number)=>{
    const y=-4.7+(h+4.7)*v
    const cut=.37*sin(u*6.11+.5*sin(v*3.2))+.26*cos(u*11.4+v*5.32)
    const depth=abs(u)<.94?.1*cut:cut+.34*cos(u*4.23)
    return pt(x+u-.23*cos(v*4.89),y,z+depth+v*.61)
  }
  for(let i=0;i<=118;i++){
    const u=(i/118-.5)*8.63,fold=sin(u*6.77)*.21+.19*cos(u*5.312)+.12*sin(u*16.12)
    const roof=1.-.16*pow(min(1,abs(u)/4.33),2)+.045*sin(u*2.41)
    for(let j=0;j<=21;j++){
      const t=j/21
      const p=wall(u,roof*t)
      const tint=col(0x425550,max(.16,.98+fold+.23*cos(u*21.62+t*5.13)+r(-.18,.23)))
      const id=cliff.vert(p,tint,u*.51,t*.84)
      if(i&&j)cliff.face(id-23,id-22,id,id-1)
      if(j>10&&abs(u)>.99&&r()<.062){
        const w=r(.12,.78)
        tuft(grove,add(p,0,0,-.27),w,w*.54,0x263f38,u)
      }
      if(j===21){
        const q=add(p,0,r(0,.66),-.28)
        tuft(grove,q,r(.5,.92),r(.32,.63),0x22312c,i)
      }
    }
  }
  for(const side of [-1,1]){
    const x0=x+side*4.19
    cliff.tube([x0,-5,z+.56],[x0,h*.81,z+.89],3.46,1.47,0x4c5650,19)
    cliff.tube([x0,h*.81,z+.89],[x0+side*.46,h*.99,z+1.02],1.47,.19,0x324948,19)
  }
  branchTree(branches,grove,x-1.91,z+.49,3.76,'pine',h-.52)
  branchTree(branches,grove,x+2.83,z+.22,3.43,'pine',h-.83)
  for(let i=0;i<37;i++){
    const a=r(-.73,.73),w=r(.023,.104),top=r(.956,.99)
    const c=i%5===0?0xc5d4c9:0xf8f4e7
    for(let j=0;j<23;j++){
      const t=top*(1-j/22),d=1-t
      const bend=.36*d*d+.04*cos(15*t+i)
      const p=add(wall(a,t),bend,0,-.41-.94*pow(d,.57)-.66*d*d)
      const b=spray.vert(p,c,i/16,t)
      spray.vert(add(p,w*(1+1.51*d),0,.062),c,i/16+.03,t)
      if(j)spray.face(b-2,b,b+1,b-1)
    }
  }
  cliff.mount(s,art.wash)
  const plume=spray.mount(s,art.wash,{transparent:true,depthWrite:false,opacity:.73,forceSinglePass:true})
  const clock={value:0}
  plume.material.onBeforeCompile=shader=>{
    shader.uniforms.clock=clock
    shader.fragmentShader='uniform float clock;\n'+shader.fragmentShader.replace('#include <map_fragment>',[
      'vec2 q=vMapUv;float t=clock;',
      'float glaze=texture2D(map,vec2(q.x*1.7,q.y+.79*t)).r;',
      'float streak=texture2D(map,vec2(q.x*3.1,.42*q.y+t*.31)).r;',
      'diffuseColor.rgb*=.79+.28*glaze;',
      'diffuseColor.a*=smoothstep(.21,.67,q.y)*(.19+.34*streak+.41*glaze);'
    ].join('\n'))
  }
  return (t:number)=>{clock.value=t}
}

// Red-crowned cranes, modelled in local +X. Primary flight feathers have their
// own curvature and delayed upstroke, while the leading edge stays articulated.
export function cranes(s:T.Scene){
  const bird=new Sheet(), plume=new Sheet()
  const pearl=0xfff8db,ink=0x162029
  function lobe(x:number,y:number,z:number,w:number,h:number,d:number,c:RGB){
    for(let j=0;j<=9;j++){
      const t=Math.PI*j/9
      for(let k=0;k<=14;k++){
        const a=k*tau/14
        const tone=col(c,.67+.29*cos(t)+.13*cos(a))
        const i=bird.vert([x+w*sin(t)*cos(a),y+h*cos(t),z+d*sin(t)*sin(a)],tone)
        if(j&&k)bird.face(i-16,i-15,i,i-1)
      }
    }
  }
  lobe(-.021,0,0,.526,.173,.176,pearl)
  const points:Pt[]=[[.18,.023,0],[.45,.062,0],[.69,.135,0],[.96,.166,0],[1.23,.159,0]]
  for(let j=0;j<4;j++)bird.tube(points[j],points[j+1],.105-j*.014,.097-j*.014,j<2?pearl:ink,7)
  lobe(1.23,.162,0,.123,.089,.078,ink)
  lobe(1.237,.231,0,.079,.033,.062,0xc42519)
  bird.tube([1.31,.153,0],[1.66,.108,0],.053,.003,0xd2b872,6)
  for(const k of [-1,1]){
    const join=pt(-.63,-.026,k*.066)
    bird.tube([-.26,.01,k*.077],join,.037,.021,ink,4)
    bird.tube(join,[-1.19,-.046,k*.083],.021,.012,ink,4)
    for(let j=0;j<5;j++){
      bird.tri([-.13,0,0],[-.38,0,k*.167],[-.68-.031*j,-.018*j,k*(.056+.028*j)],ink)
    }
    for(let j=0;j<=14;j++){
      const u=j/14
      const x=.28+.16*sin(u*Math.PI)-.52*u*u
      const y=.233*sin(Math.PI*u)+.057*u
      const d=k*(.042+1.41*u)
      const width=.179+.169*cos(Math.PI*u*.52)
      const id=plume.vert([x,y,d],pearl,u,.0)
      plume.vert([x-width,y-.011,d],col(pearl,.84),u,.54)
      if(j)plume.face(id-2,id,id+1,id-1)
      if(j===14)continue
      const length=.44+.11*sin(Math.PI*u)-.15*u*u
      const c=j>8?0x202b35:0x363e47
      const p=pt(x-width+.053,y,d)
      const q=add(p,-length,.014,k*(.042+.22*u*u))
      const b=plume.vert(add(p,0,0,-k*.025),pearl,u,.38)
      plume.vert(add(p,0,0,k*.146),pearl,u,.38)
      plume.vert(add(q,.086,.031,k*.109),c,u,.89)
      plume.vert(q,ink,u,.99)
      plume.face(b,b+1,b+2,b+3)
    }
  }
  const body=bird.mount(s),wings=plume.mount(s)
  const birds=[body,body.clone(),body.clone()]
  const pinions=[wings,wings.clone(),wings.clone()]
  const clocks=pinions.map(()=>({value:0}))
  for(let j=0;j<3;j++){
    if(j){
      pinions[j].material=wings.material.clone()
      s.add(pinions[j],birds[j])
    }
    pinions[j].material.onBeforeCompile=shader=>{
      shader.uniforms.flight=clocks[j]
      shader.vertexShader='uniform float flight;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
        'float r=abs(position.z);float e=min(.64,r);float outer=max(0.,r-.64);',
        'float a=.47*sin(flight)+.12;float b=.62*sin(flight-.77-uv.y*.42)-.21;',
        'vec3 transformed=position;transformed.y+=e*sin(a)+outer*sin(b);',
        'transformed.z=sign(position.z)*(e*cos(a)+outer*cos(b));'
      ].join('\n'))
    }
  }
  return (t:number)=>{
    for(let j=0;j<3;j++){
      const a=t*.123+j*.179+.11,R=[14.1,16.84,13.2][j],w=j===0?.81:.63
      clocks[j].value=t*(2.97+j*.18)+j*1.35
      for(const m of [birds[j],pinions[j]]){
        m.position.set(R*sin(a),5.28+j*.64+.84*cos(t*.41+j),-R*cos(a))
        m.rotation.set(.102*sin(t*.37+j),-a,.063*cos(t*.41+j),'YXZ')
        m.scale.setScalar(w)
      }
    }
  }
}

