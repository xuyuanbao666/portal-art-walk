import * as T from 'three'
import {Sheet,col,lerp,pt,add,rand,cos,sin,tau,type Pt,type RGB} from './atelier'

type Bud={base:Pt,span:number,color:RGB,lean:number,turn:number}
type Species='aster'|'iris'|'lily'

// Stamens, folded petals and dark sepals share a single geometry per species.
function flower(kind:Species){
  const iris=kind==='iris',lily=kind==='lily'
  const sh=new Sheet(), count=iris?9:lily?14:11
  for(let i=0;i<count;i++){
    const a=i*2.39996,u=i/count
    const up=lily?.34+u*.7:iris?i>4?.82:-.23:.04+.17*sin(i*7)
    const length=(lily?1.1-u*.45:iris?1-u*.31:.97+.074*cos(4*i))
    const w=iris?.46:lily?.29:.187
    const point=(t:number,side:number,h:number)=>{
      const d=length*t
      return pt(cos(a)*d-sin(a)*side*w,h,sin(a)*d+cos(a)*side*w)
    }
    const root=point(.09,0,.04)
    const rim=point(.68,0,up*.48+.063)
    const tip=point(1,0,up)
    for(const k of [-1,1]){
      const p=point(.54,k*.96,.17+up*.43),q=point(.87,k*.66,.07+up*.94)
      sh.tri(root,p,rim,0x9883a6,0xffeadf)
      sh.quad(p,q,tip,rim,0xffe1d4,1,1,0xfffdf0)
    }
  }
  return sh.geom()
}

export class Beds {
  private records:{[k in Species]:Bud[]}={aster:[],lily:[],iris:[]}
  private seed=new Sheet()
  private r=rand(301)
  add(kind:Species,base:Pt,span:number,color:RGB,lean:number,turn:number){
    this.records[kind].push({base,span,color,lean,turn})
    const s=this.seed,a=this.r(0,tau)
    const core=kind==='aster'?0x6d351b:0xffb433
    const w=(kind==='aster'?.31:.226)*span
    const axis=[sin(turn)*sin(lean),cos(lean),cos(turn)*sin(lean)] as Pt
    const local=(i:number,t:number,h:number)=>{
      const x=cos(i)*t*w,z=sin(i)*t*w
      return add(base,x*cos(turn)+z*cos(lean)*sin(turn)+h*axis[0]*span,h*axis[1]*span-z*sin(lean),z*cos(lean)*cos(turn)-x*sin(turn)+h*axis[2]*span)
    }
    const top=local(0,0,.28)
    for(let i=0;i<9;i++){
      const q=a+i*tau/9
      s.tri(local(q,1,.12),local(q+tau/9,1,.12),top,col(core,.61+.35*sin(i)),kind==='aster'?0xffaf32:0xfff58d)
      if(i%2===0)s.tri(local(q,.69,.15),local(q+.44,.81,.15),local(q+.25,.82,.32),0xffc331,0xffed75)
    }
  }
  mount(s:T.Scene){
    for(const kind of ['aster','iris','lily'] as const){
      const data=this.records[kind]
      if(!data.length)continue
      const m=new T.InstancedMesh(flower(kind),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),data.length)
      const dummy=new T.Object3D()
      data.forEach(({base,span,color,lean,turn},i)=>{
        dummy.position.set(...base)
        dummy.rotation.set(lean,turn,0,'YXZ')
        dummy.scale.setScalar(span)
        dummy.updateMatrix()
        m.setMatrixAt(i,dummy.matrix)
        m.setColorAt(i,col(color))
      })
      s.add(m)
    }
    this.seed.mount(s)
  }
}

// A ribbon with a rolled tip, used for willow leaves, cypress fronds and waving grass.
export function blade(sh:Sheet,p:Pt,q:Pt,width:number,turn:number,color:RGB,arch:number){
  const dx=cos(turn)*width,dz=sin(turn)*width
  const mid=pt((p[0]+q[0])*.5-dz*.47,(p[1]+q[1])*.5+arch,(p[2]+q[2])*.5+dx*.47)
  const l=add(mid,-dx,0,-dz),r=add(mid,dx,.21*width,dz)
  sh.quad(add(p,-dx*.36,0,-dz*.36),add(p,dx*.36,0,dz*.36),r,l,col(color,.43),1,1,color)
  sh.tri(l,r,q,color,lerp(color,0xffefaa,.16))
}

export function breeze(sh:Sheet,s:T.Scene,power=.1){
  const mesh=sh.mount(s)
  const wind={value:0}
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.wind=wind
    shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    'vec3 transformed=position;float t=wind;vec2 p=position.xz;float gust=sin(.84*t+dot(p,vec2(.72,.49)))+.3*sin(t*2.18+p.y*1.83);'+
    'transformed.xz+=vec2(.72,.41)*gust*min(1.,max(position.y,0.))*'+power.toFixed(4)+';')
  }
  mesh.material.customProgramCacheKey=()=>String(power)
  return (t:number)=>{wind.value=t}
}

