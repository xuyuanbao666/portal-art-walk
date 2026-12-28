import * as T from 'three'
import {Batch,shadow} from './batch'
import {goldsmith} from './filigree'

export const names=[
 ['序厅 · 晨光','THE ATRIUM'],['星夜','POST-IMPRESSIONISM'],['睡莲池畔','IMPRESSIONISM'],
 ['佛罗伦萨','RENAISSANCE'],['烛光剧场','BAROQUE'],['山河入梦','INK WASH'],
 ['浮世浪花','UKIYO-E'],['多重视点','CUBISM'],['时间荒漠','SURREALISM'],
 ['网点都市','POP ART'],['霓虹雨夜','CYBERPUNK'],['未完成的世界','THE UNFINISHED']
]
export type Shape='rect'|'arch'|'moon'
const PI=Math.PI
export class Door{
  other!:Door
  matrix=new T.Matrix4()
  inv=new T.Matrix4()
  to=new T.Matrix4()
  normal=new T.Vector3()
  pos=new T.Vector3()
  group=new T.Group()
  bounds=new T.Box3()
  mesh!:T.Mesh<T.ShapeGeometry,T.ShaderMaterial>
  constructor(public i:number, public x:number,public z:number,public yaw:number,public style:number,public form:Shape){
    this.pos.set(x,0,z);this.matrix.makeRotationY(yaw).setPosition(this.pos)
    this.normal.set(Math.sin(yaw),0,Math.cos(yaw))
    this.inv.copy(this.matrix).invert()
    this.group.position.copy(this.pos);this.group.rotation.y=yaw
    this.bounds.setFromCenterAndSize(new T.Vector3(0,1.95,0),new T.Vector3(form=='moon'?3.9:2.8,3.9,.06)).applyMatrix4(this.matrix)
  }
  local(p:T.Vector3){return p.clone().applyMatrix4(this.inv)}
  contains(p:T.Vector3, margin=0){
    if(this.form=='moon')return p.x*p.x+(p.y-1.9)**2<(2-margin)**2
    return Math.abs(p.x)<1.4-margin&&p.y>=0&&p.y<3.9-margin&&
      (this.form!='arch'||p.y<2.5||p.x*p.x+(p.y-2.5)**2<(1.4-margin)**2)
  }
  build(s:T.Scene){
    const {form,style,group}=this, moon=form=='moon', arch=form=='arch'
    const r=moon?2:1.4, h=moon?1.9:arch?2.5:3.9
    const shape=new T.Shape()
    if(moon)shape.absarc(0,h,2,0,PI*2,false)
    else {
      shape.moveTo(-r,-.02);shape.lineTo(r,-.02);shape.lineTo(r,h)
      if(arch)shape.absarc(0,h,r,0,PI,false)
      else shape.lineTo(-r,h)
      shape.closePath()
    }
    this.mesh=new T.Mesh(new T.ShapeGeometry(shape,72),new T.ShaderMaterial({
      uniforms:{view:{value:null},history:{value:0},reproject:{value:new T.Matrix4()},crop:{value:new T.Vector4(1,1,0,0)},base:{value:new T.Color(tints[style])}},
      side:T.DoubleSide,
      vertexShader:`
      varying vec4 pos,source;
      uniform float history;uniform mat4 reproject;
      void main(){
        pos=projectionMatrix*modelViewMatrix*vec4(position,1.);
        source=history>.5?reproject*vec4(position,1.):pos;
        gl_Position=pos;
        // Keep the aperture filling the viewport even inside the camera near plane.
        gl_Position.z=0.;
      }`,
      fragmentShader:`
      varying vec4 pos,source;uniform sampler2D view;uniform vec4 crop;uniform vec3 base;
      void main(){
        vec2 uv=(source.xy/source.w*.5+.5)*crop.xy+crop.zw;
        gl_FragDepth=clamp(.5*pos.z/pos.w+.5,0.,1.); vec4 v=texture2D(view,uv);
        gl_FragColor=vec4(v.rgb,1.);
        #include <colorspace_fragment>
      }`
    }))
    this.mesh.frustumCulled=false;this.mesh.renderOrder=-4;group.add(this.mesh)
    if(style===0){
      const b=new Batch()
      const oak=new T.MeshStandardMaterial({color:0x955a2f,roughness:.66})
      oak.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 timber;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntimber=position;')
        shader.fragmentShader='varying vec3 timber;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec2 p=timber.xy;
          if(p.y>3.90)p=p.yx;
          float grain=p.x*348.+sin(p.y*4.+p.x*21.)*2.5+sin(p.y*9.+p.x*151.);
          outgoingLight*=.72+.12*sin(grain)+.17*sin(grain*.234)+.09*cos(grain*2.1);
          #include <opaque_fragment>`)
      }
      const dark=new T.MeshStandardMaterial({color:0x452a19})
      const hinge=metal(0xbda161)
      for(const k of [-1,1]){
        b.box(oak,k*1.51,1.95,0,.22,3.90,.245)
        b.box(dark,k*1.61,1.956,0,.04,3.912,.257)
        b.box(oak,k*1.452,1.95,0,.046,3.90,.271)
        shadow(group,k*1.51,0,1.36,.96,.72)
        for(const y of [.35,2.02,3.57]){
          b.box(hinge,k*1.435,y,0,.032,.185,.286)
          b.put(new T.CylinderGeometry(.023,.023,.194,12),hinge,k*1.425,y,.146)
        }
      }
      b.box(oak,0,4,0,3.262,.2,.25)
      b.box(dark,0,4.109,0,3.326,.036,.275)
      b.box(oak,0,.012,0,2.82,.024,.207)
      b.flush(group);s.add(group);return
    }
    const b=new Batch(),gold=metal(style===5?0x51473c:style===6?0xe04425:style===10?0x29425d:style===11?0xbab7aa:0xeeb963)
    const shade=metal(style===6?0x6d100c:style===11?0xf3eada:0x463127)
    const fil=new T.MeshBasicMaterial({color:style===10?0x68faff:style===5?0xe2c799:0xffe19e})
    if(style===1){
      // Fluted gilt mouldings, twisted laurel friezes and raised corner studs.
      for(const face of [-1,1]){
        for(const dir of [-1,1]){
          for(const [x,z,size] of [[1.52,.122,.012],[1.604,.123,.015],[1.68,.151,.012]]){
            b.put(new T.CylinderGeometry(size,size,3.88,10),gold,dir*x,1.95,face*z)
          }
          for(let j=0;j<41;j++){
            const y=.45+j*.074
            b.put(new T.SphereGeometry(.018,7,5).scale(.63,2.13,.45),gold,dir*1.563,y,face*.125,0,0,(j%2?1:-1)*dir*.65)
          }
        }
        for(const y of [4.029,4.089,4.177]){
          b.put(new T.CylinderGeometry(.012,.012,3.17,8),gold,0,y,face*(y>4.1?.151:.126),0,0,PI/2)
        }
      }
    }
    const bands:[number,number,number,T.Material][]=[
      [0,.025,.19,fil],[.025,.05,.22,gold],[.074,.041,.187,shade],[.114,.095,.24,gold],[.21,.045,.28,shade],[.254,.044,.302,gold],[.298,.02,.21,shade]
    ]
    for(const [o,w,d,m] of bands){
      const f=r+o+w/2
      if(!moon)for(const side of [-1,1])b.box(m,side*f,(h+(arch?0:o+w))/2,0,w,h+(arch?0:o+w),d)
      if(!moon&&!arch)b.box(m,0,h+w/2+o,0,(r+o)*2,w,d)
      else{
        const p=new T.Shape()
        p.absarc(0,0,r+o+w,0,moon?2*PI:PI,false)
        p.absarc(0,0,r+o,moon?2*PI:PI,0,true)
        p.closePath()
        b.put(new T.ExtrudeGeometry(p,{depth:d,bevelEnabled:false,curveSegments:64}),m,0,h,-d/2)
      }
    }
    for(const a of [-1,1]){
      if(!moon){
        for(const k of [-1,1]){
          for(let j=0;j<h/.094-1;j++)b.box(gold,k*1.492,.07+j*.094,a*.104,.034,.034,.03,PI/4)
          for(const y of [.23,h-.25])for(const u of [-1,1]){
            b.box(shade,k*1.56,y+u*.14,0,.375,.074,.37)
            b.box(gold,k*1.56,y+u*.096,0,.39,.025,.375)
          }
          for(const y of [.24,h-.25]){
            b.box(gold,k*1.56,y,a*.132,.174,.174,.052,PI/4)
            b.bead(fil,k*1.56,y,a*.161,.052)
          }
        }
        if(!arch)for(let j=-14;j<=14;j++)b.box(gold,j*.094,h+.092,a*.103,.034,.034,.03,PI/4)
      }
      for(let j=0;j<16;j++){
        let theta=j*PI/8
        b.put(new T.SphereGeometry(.067,9,6).scale(.48,1.75,.42),gold,Math.sin(theta)*.161,4.098+Math.cos(theta)*.161,a*.168,0,0,-theta)
      }
      b.put(new T.TorusGeometry(.115,.022,6,36),shade,0,4.098,a*.185)
      b.bead(fil,0,4.098,a*.191,.083)
      if(moon||arch)for(let j=0;j<(moon?126:91);j++){
        let t=j*(moon?2*PI/126:PI/90)
        b.box(gold,(r+.094)*Math.cos(t),h+(r+.094)*Math.sin(t),a*.104,.038,.038,.027,t+PI/4)
      }
    }
    for(const k of [-1,1]){
      const x=k*(moon?.94:1.56)
      b.box(shade,x,.079,0,.56,.16,.54);b.box(gold,x,.166,0,.505,.035,.485)
      shadow(group,x,0,1.44,1.09,.8)
    }
    b.box(gold,0,.007,0,moon?2.05:2.86,.014,.207)
    goldsmith(b,style,form,gold,shade,fil)
    b.flush(group);s.add(group)
  }
}
export const tints=[0xe6dfcd,0x234ba6,0x96cec2,0xe1a56b,0x613c24,0xcacfc8,0xd7654a,0xb1a067,0xf6b770,0xff4a6d,0x265cd0,0xe0d8cb]
export const doors:Door[][]=Array.from({length:12},()=>[])
export const forward:Door[]=[],back:Door[]=[]
function link(a:Door,b:Door){
  for(const [d,e] of [[a,b],[b,a]]){
    d.other=e;d.to.multiplyMatrices(e.matrix,new T.Matrix4().makeRotationY(PI)).multiply(d.inv)
    doors[d.i].push(d)
  }
}
for(let i=0;i<12;i++){
  const j=(i+1)%12
  const form:Shape=i===5?'moon':[2,3,4,7,10].includes(i)?'arch':'rect'
  forward[i]=new Door(i,i===5?1.65:i?2.5:0,i?-5:-3.35,0,j,form)
  back[j]=new Door(j,0,j?5:7.8,PI,j,form)
  link(forward[i],back[j])
}
for(const [i,side] of [[5,-1],[10,1]]){
  const form:Shape=i===5?'moon':'arch'
  link(new Door(0,side*5.45,.75,-side*PI/2,i,form),new Door(i,-3.57,1.35,PI/2,i,form))
}
function metal(color:number){
  const m=new T.MeshStandardMaterial({color,metalness:.33,roughness:.3,emissive:new T.Color(color).multiplyScalar(.09)})
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ref=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float a=sin(ref.y*11.+ref.x*5.)*.5+.5;
      float glint=pow(max(0.,dot(ref,normalize(vec3(.22,.64,.52)))),10.);
      vec3 world=inverseTransformDirection(normal,viewMatrix);
      float fres=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
      float etch=.5+.5*sin(49.*ref.y+15.*ref.x);
      float sky=pow(smoothstep(.0,.7,ref.y),2.);
      outgoingLight=outgoingLight*(.53+.36*a+.11*etch)+diffuse*(.033+.39*pow(a,8.)+1.5*glint+.19*fres);
      outgoingLight+=diffuse*sky*(.19+.18*etch)*(.8+.2*world.y);
      #include <opaque_fragment>`)
  };return m
}



