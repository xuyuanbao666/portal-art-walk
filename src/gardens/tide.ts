import * as T from 'three'
import {Sheet,col,pt,add,rand,sin,cos,tau,abs,pow,type Maps} from './atelier'

const vermilion=0xc8351b,indigo=0x10243a,gold=0xe9b655,cream=0xffedc7

// Salt-worn torii: a heavy cypress lintel, slightly inclined legs, braided
// straw rope and folded paper streamers swaying independently from the braid.
export function shrine(beams:Sheet,metal:Sheet,s:T.Scene){
  const fabric=new Sheet()
  const eave=(x:number)=>8.73+.49*pow(abs(x)/6.61,4.24)
  for(const side of [-1,1]){
    const p=(y:number)=>pt((4.91-.049*y)*side,y,16)
    beams.tube(p(-.42),p(8.78),.436,.364,vermilion,20)
    beams.tube(p(-.43),p(.87),.453,.449,indigo,16)
    for(const y of [.87,.98,6.24,6.94,8.26]){
      const w=y<1.1?.465:.423
      metal.tube(p(y),p(y+.104),w,w,indigo,16)
      metal.tube(p(y+.094),p(y+.146),w+.015,w+.015,gold,16)
    }
    for(const z of [-1,1]){
      const u=pt(side*4.91,0,16+z*1.44)
      beams.tube(add(u,0,-.08,0),add(u,0,2.49,0),.166,.152,vermilion,14)
      metal.tube(add(u,0,.01,0),add(u,0,.61,0),.179,.176,indigo,10)
      metal.tube(add(u,0,2.44,0),add(u,0,2.53,0),.16,.098,gold,10)
    }
    beams.box(side*4.81,2.19,16,.28,.19,3.68,vermilion)
  }
  beams.box(0,6.47,16,11.67,.433,.493,vermilion)
  metal.box(0,6.44,16,11.89,.076,.51,indigo)
  metal.box(0,6.89,16,11.74,.054,.513,gold)
  beams.box(0,6.63,16,1.54,1.99,.59,vermilion)
  metal.box(0,6.84,15.53,1.24,1.49,.16,gold)
  metal.box(0,6.94,15.41,1.05,1.31,.11,indigo)
  for(let j=0;j<14;j++){
    const angle=tau*j/14
    const r=(a:number,d:number)=>pt(d*cos(a),7.61+d*sin(a),15.337)
    metal.quad(r(angle,.08),r(angle-.19,.33),r(angle,.469),r(angle+.19,.33),gold)
  }
  for(let j=0;j<46;j++){
    const a=(j/23-1)*6.73,b=((j+1)/23-1)*6.73
    for(const [h,w,t,c] of [[-.49,.31,.51,vermilion],[-.03,.47,.12,indigo],[.09,.51,.111,gold],[.2,.66,.183,indigo],[.377,.71,.1,indigo]]){
      for(const k of [-1,1]){
        const p=(x:number,dy:number)=>pt(x,eave(x)+h+dy,16+k*w)
        beams.quad(p(a,0),p(b,0),p(b,t),p(a,t),c)
      }
      for(const d of [0,t]){
        const p=(x:number,k:number)=>pt(x,eave(x)+h+d,16+k*w)
        metal.quad(p(a,-1),p(a,1),p(b,1),p(b,-1),col(c,d===0?.46:1.13))
      }
    }
  }
  const rope=(u:number,v:number=0)=>pt(u*4.71,5.51+.78*u*u+.027*sin(u*199+v),15.47+.032*cos(u*199+v))
  for(let j=0;j<145;j++){
    const a=2*j/145-1,b=2*(j+1)/145-1
    for(const k of [-1,1])metal.tube(rope(a,k*1.57),rope(b,k*1.57),.047,.047,k>0?0xc68b45:0xffd06a,4)
  }
  for(let k=-5;k<=5;k++){
    const p=rope(k/5.65)
    if(k%2===0){
      for(let n=0;n<4;n++){
        const a=add(p,n%2?.093:-.11,-n*.119-.05,0)
        const b=add(p,n%2?-.11:.093,-n*.119-.169,.021)
        fabric.quad(a,add(a,.136,0,0),add(b,.136,0,0),b,n%2?0xfaf2db:0xe9d4ae)
      }
    }else{
      metal.tube(p,add(p,0,-.18,0),.057,.047,gold)
      for(let n=0;n<6;n++){
        fabric.tube(add(p,0,-.13,0),add(p,.13*cos(n),-.68,.13*sin(n)),.029,.041,0xe2a543,4)
      }
    }
  }
  const strips=fabric.mount(s)
  const wind={value:0}
  strips.material.onBeforeCompile=shader=>{
    shader.uniforms.wind=wind
    shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
      'vec3 transformed=position;float y=5.51+.035*position.x*position.x;',
      'transformed.z+=max(0.,y-position.y)*.37*sin(position.x*1.38+wind*2.31);'
    ].join('\n'))
  }
  return (t:number)=>{wind.value=t}
}

// A sailing boat, drawn with the broad ink silhouettes of a woodblock print.
export function sailboat(s:T.Scene,art:Maps){
  const hull=new Sheet(),canvas=new Sheet(),lines=new Sheet(),r=rand(524)
  const sidePanel=(u:number,v:number,k:number)=>{
    const width=.83*(1-u*u*.94)*(.632+.368*v)
    return pt(u*(3.11+.51*v),-.27+1.02*v+.57*pow(abs(u),3.46),width*k)
  }
  for(const side of [-1,1]){
    for(let j=0;j<34;j++){
      const a=j/17-1,b=(j+1)/17-1
      const p=(u:number,v:number)=>sidePanel(u,v,side)
      const tone=[0x222e3a,0x3d4651,0x753d32,0xbd6b42,0xb67648]
      for(let k=0;k<5;k++){
        const t=k/5,h=(k+1)/5
        hull.quad(p(a,t),p(b,t),p(b,h),p(a,h),tone[k])
        lines.tube(p(a,t),p(b,t),.011,.013,indigo,4)
      }
      lines.tube(p(a,.62),p(b,.62),.034,.034,gold,4)
      lines.tube(p(a,1),p(b,1),.049,.044,indigo,5)
      hull.quad(p(a,1),p(b,1),sidePanel(b,1,0),sidePanel(a,1,0),0xb18c65)
      if(j%3===1)lines.tube(p(a,.81),p(a,1.16),.036,.036,indigo)
      lines.tube(p(a,1.13),p(b,1.13),.021,.019,indigo,4)
    }
    hull.quad(sidePanel(side,0,-1),sidePanel(side,0,1),sidePanel(side,1,1),sidePanel(side,1,-1),indigo)
    const end=sidePanel(side,1.16,1)
    lines.tube(end,[.02,5.91,.14],.016,.016,indigo,4)
    lines.tube(end,[side*1.76,5.63,.16],.012,.012,indigo,4)
    lines.tube(sidePanel(side,.9,-1),[.02,5.91,.14],.016,.016,indigo,4)
    hull.box(1.23,.82,side*.34,1.18,.633,.22,0xefd186)
  }
  for(let j=0;j<5;j++){
    const x=.69+j*.278
    lines.box(x,.89,.46,.047,.58,.058,indigo)
  }
  hull.box(1.2,1.43,0,1.46,.116,1.36,indigo)
  lines.tube([0,.69,0],[0,6.33,0],.087,.043,0x482f29,8)
  lines.tube([-1.91,5.63,.131],[1.91,5.63,.131],.066,.048,indigo,7)
  lines.tube([-1.91,1.68,.131],[1.91,1.68,.131],.051,.041,indigo,7)
  const boom=(u:number,v:number)=>pt(u*(1.53+.18*v),1.73+3.837*v,.166+.62*sin(v*Math.PI)*(1-u*u*.736))
  for(let j=0;j<11;j++){
    const a=j/5.5-1,b=(j+1)/5.5-1
    for(let n=0;n<16;n++){
      const t=n/16,q=(n+1)/16
      canvas.quad(boom(a,t),boom(b,t),boom(b,q),boom(a,q),col(cream,r(.91,1.08)))
      canvas.tube(boom(a,t),boom(a,q),.012,.012,j%2?0xc09464:0xcd9f70,4)
    }
  }
  // Chrysanthemum insignia, raised a hair from the canvas.
  for(let i=0;i<16;i++){
    const p=(a:number,d:number)=>add(boom(.41*cos(a)*d,.535+.154*sin(a)*d),0,0,.033)
    const a=tau*i/16
    canvas.quad(p(a,.09),p(a-.171,.67),p(a,1),p(a+.171,.67),0xcc3922)
  }
  for(let j=0;j<10;j++){
    const a=j*.166,b=a+.166
    canvas.quad([a,6.14,0],[b,6.14,0],[b,6.39,0],[a,6.39,0],vermilion)
  }
  const hullMesh=hull.mount(s,art.wood),outline=lines.mount(s),sail=canvas.mount(s)
  const time={value:0}
  sail.material.onBeforeCompile=shader=>{
    shader.uniforms.time=time
    shader.vertexShader='uniform float time;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
      'vec3 transformed=position;float t=time;',
      'if(position.y>6.){transformed.z+=.21*position.x*sin(t*3.+position.x*4.);transformed.y+=.054*sin(position.x*6.+t*2.2);}',
      'else{transformed.z+=.079*sin(t*1.7+position.x)*sin((position.y-1.73)*.819);}'
    ].join('\n'))
  }
  return (t:number)=>{
    time.value=t
    for(const m of [hullMesh,outline,sail]){
      m.position.set(-8.89+.16*cos(t*.29),.075*sin(t*.71),-.67+.48*sin(t*.197))
      m.rotation.set(.04*sin(t*.77),Math.PI*.47+.10*cos(t*.188),.021*cos(t*.63),'YXZ')
      m.scale.setScalar(.816)
    }
  }
}

