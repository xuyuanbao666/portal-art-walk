import * as T from 'three'
import {Sheet, Grove, tuft, col, add, pt, sin, cos, rand, type Maps, type RGB} from './atelier'

export function cottage(s:T.Scene,art:Maps,bush:Grove,rose:Grove){
  const building=new Sheet(),accents=new Sheet(),r=rand(141)
  const green=0x397864,dark=0x235152,plaster=0xffc0a5
  const x=5.2,z=17.9,w=13.7
  building.box(x,-.4,z,19.2,.92,5.71,0x609768)
  building.box(x,.42,z,w,4.74,3.81,plaster)
  building.box(x,2.66,z,w+.12,.106,3.92,0xe3c997)
  building.box(x,.44,z-2.34,w+.8,.183,1.36,0x9b8771)
  for(let i=0;i<5;i++){
    building.box(x,.54-i*.098,z-2.9-.21*i,2.1,.12,.24,0xb99d85)
  }
  for(const k of [-1,1]){
    const f=z+k*2.16
    building.quad([x-w*.53,5.12,f],[x+w*.53,5.12,f],[x+w*.53,7.17,z],[x-w*.53,7.17,z],0x655662,3,1)
    building.tri([x+w*.5*k,5.12,z-1.93],[x+w*.5*k,5.12,z+1.93],[x+w*.5*k,7.17,z],plaster)
    for(let j=0;j<12;j++){
      const t=j/12, u=z+k*2.16*(1-t)
      building.box(x,5.091+2.05*t,u,w*1.07,.067,.073,0x686471)
    }
    const chimney=x+k*4.12
    building.box(chimney,6.15,z-.18,.64,1.76,.59,0xc98671)
    building.box(chimney,7.83,z-.18,.81,.16,.78,0x7e5361)
    building.box(chimney+.16,7.93,z-.18,.22,.36,.22,0xb96748)
  }
  building.box(x,7.13,z,w*1.07,.115,.13,0x605764)
  for(let i=-3;i<=3;i++){
    const a=x+i*1.93
    for(const h of [.93,3.07]){
      const f=z-1.94
      const frontDoor=i===0&&h<1
      const y=frontDoor?.59:h,height=frontDoor?1.97:1.35
      building.box(a,y,f,.96,height,.13,0xfce9ba)
      accents.box(a,y+.074,f-.044,.8,height-.163,.132,dark)
      for(const side of [-1,1]){
        const b=a+.684*side
        building.box(b,y+.029,f,.401,height-.06,.183,green)
        for(let k=0;k<8;k++)accents.box(b,y+.091+k*height/9,f-.095,.344,.031,.041,0x69a786)
        for(let j=0;j<3;j++){
          const c=r()<.24?0xbcc9ba:0x739796
          accents.box(a+side*.199,y+.13+j*(height-.191)/3,f-.108,.348,(height-.29)/3,.045,c)
        }
      }
      building.box(a,y-.043,f-.101,1.15,.087,.297,0xffddbb)
      if(!frontDoor&&h>2){
        building.box(a,y+.011,f-.216,.92,.21,.22,0xa35641)
        for(let j=0;j<6;j++){
          const p=pt(a-.44+j*.167,y+.29,f-.3)
          tuft(bush,p,.26,.19,0x5f9c57,j)
          tuft(rose,add(p,.04,.063,-.092),.161,.154,r()<.5?0xf33d71:0xff9093,j)
        }
      }
    }
  }
  // The rose gallery bends away from the water to the painter's front door.
  for(let k=0;k<7;k++){
    const off=4.3+k*.91, h=2.19,z0=10.13+k*.72
    const at=(u:number)=>pt(off+1.12*cos(u),h+.97*sin(u),z0)
    for(const side of [-1,1]){
      building.tube([off+side*1.12,.1,z0],[off+side*1.12,h,z0],.063,.069,green,6)
    }
    for(let n=0;n<13;n++){
      const p=at(n*Math.PI/13),q=at((n+1)*Math.PI/13)
      building.tube(p,q,.052,.052,green,5)
      const size=r(.181,.41)
      tuft(bush,p,size,size*.89,r()<.5?0x367048:0x689b53,n)
      if(r()<.61)tuft(rose,add(p,.049,.041,-.16),size*.69,size*.71,r()<.5?0xf64176:0xe67797,n)
    }
  }
  for(let i=0;i<182;i++){
    const a=r(-3.5,13.87),h=r(.16,1.04)
    const p=pt(a,h,14.09+r(-.69,.27))
    tuft(bush,p,.75,.76,0x5ba060,i)
    tuft(rose,add(p,0,.28,-.33),r(.13,.36),.32,i%3===0?0xeb6788:0xd48b9c,i)
  }
  // Footings for the pergola, descending to the edge of the pond.
  building.box(7,-.47,12.98,9.36,.81,6.31,0x65a468)
  for(let j=0;j<9;j++){
    building.box(2.9+j*.52,.28,10.53+j*.51,2.16,.13,.53,0xebcd9d)
  }
  building.mount(s,art.paint)
  accents.mount(s)
}

export function dinghy(s:T.Scene,art:Maps){
  const hull=new Sheet(),stuff=new Sheet()
  const edge=(u:number,k:number,h:number)=>{
    const w=.66*(1-u*u*.93)
    return pt(w*k*(.59+h*.41),.041+.148*u*u+.37*h,u*2.06)
  }
  for(const side of [-1,1]){
    for(let j=0;j<24;j++){
      const a=j/12-1,b=(j+1)/12-1
      const tones=[0x384947,0x497163,0x48796b,0xd0b377]
      for(let k=0;k<4;k++){
        const u=k/4,v=(k+1)/4
        hull.quad(edge(a,side,u),edge(b,side,u),edge(b,side,v),edge(a,side,v),tones[k])
      }
      hull.tube(edge(a,side,1),edge(b,side,1),.034,.034,0x774e34,5)
      hull.quad(edge(a,0,0),edge(b,0,0),edge(b,side,0),edge(a,side,0),0x634934)
      if(j%3===0)hull.tube(edge(a,side,0),edge(a,side,1),.041,.023,0x966a47,5)
    }
    hull.quad(edge(side,-1,0),edge(side,1,0),edge(side,1,1),edge(side,-1,1),0x446657)
    hull.box(0,.31,side*.77,1.09,.081,.28,0xbe925d)
    const q=pt(side*.29,.51,-1.68)
    hull.tube(q,[side*.53,.46,1.12],.029,.041,0xd1b383)
    hull.quad([side*.51,.459,.72],[side*.65,.45,.83],[side*.69,.44,1.48],[side*.49,.44,1.6],0xc09965)
  }
  const r=rand(194)
  for(const side of [-1,1]){
    const x=.21*side,y=.39,z=.74*side
    hull.tube([x,y,z],[x,y+.29,z],.157,.254,0xc79253,10)
    for(let j=0;j<6;j++){
      const w=.173+j*.016
      hull.tube([x,y+.047*j,z],[x,y+.047*j+.014,z],w,w+.004,0x825632,10)
    }
    for(let j=0;j<26;j++){
      const p=pt(x+r(-.16,.16),y+r(.24,.38),z+r(-.15,.15))
      const c=r()<.57?0xd9536e:0xffdda1
      stuff.disk(...p,.057,.059,c,6)
      stuff.tube(p,add(p,.018,.047,.021),.059,.01,c,5)
    }
  }
  const body=hull.mount(s,art.paint), basket=stuff.mount(s)
  return (t:number)=>{
    for(const obj of [body,basket]){
      obj.position.set(-6.31+.16*sin(t*.35),-.012+.024*cos(t*.91),-.09+.31*sin(t*.164))
      obj.rotation.set(.012*sin(t*.73),-.27+.088*sin(t*.37),.035*cos(t*.99),'YXZ')
    }
  }
}

// A shoal in the band of water between lily pads and the reflection plane.
// Every local vertex has a unique fish id; turns and fin beats are continuous.
export function koi(s:T.Scene){
  const fish=new Sheet(),r=rand(833)
  for(let i=0;i<23;i++){
    const tint=[0xff742d,0xffcb44,0xf2bc9f,0xec5327][i%4]
    const w=r(.54,.92)
    const vert=(x:number,z:number,c:RGB)=>fish.vert([x*w,0,z*w],c,i,w)
    for(let j=0;j<=14;j++){
      const t=j/14,l=.117*sin(Math.PI*(t**.68))**.64+.016
      const color=(j+i)%7<3?0xffeed8:tint
      const a=vert(-l,t-.5,col(tint,.59))
      vert(0,t-.5,color);vert(l,t-.5,col(color,.82))
      if(j){
        fish.face(a-3,a-2,a+1,a);fish.face(a-2,a-1,a+2,a+1)
      }
    }
    for(const k of [-1,1]){
      fish.face(vert(0,.43,tint),vert(k*.138,.74,0xffb768),vert(0,.629,0xffc689))
      fish.face(vert(k*.085,-.21,tint),vert(k*.258,.017,0xffc275),vert(k*.106,.051,0xffbb77))
      fish.face(vert(k*.082,-.33,0x20242b),vert(k*.069,-.381,0x20242b),vert(k*.058,-.315,0x20242b))
    }
  }
  const mesh=fish.mount(s,undefined,{transparent:true,opacity:.59,forceSinglePass:true,depthWrite:false})
  mesh.frustumCulled=false
  mesh.renderOrder=-2
  const time={value:0}
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.time=time
    shader.vertexShader='uniform float time;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
      'float id=uv.x;float s=sin(id*5.81);float t=time*(.32+.056*s)+id*2.39;',
      'float k=mod(id,2.)<1.?-1.:1.;',
      'vec2 loop=vec2((k<0.?-5.14:7.09)+.61*cos(t),s*7.+2.18*sin(t));',
      'vec2 face=normalize(vec2(.61*sin(t),-2.18*cos(t)));',
      'float flex=sin(t*8.8+position.z*5.)*smoothstep(-.33,.74,position.z)*.146;',
      'vec2 p=loop+mat2(face.y,-face.x,face.x,face.y)*vec2(position.x+flex,position.z);',
      'vec3 transformed=vec3(p.x,-.018,p.y);'
    ].join('\n'))
  }
  return (t:number)=>{time.value=t}
}

