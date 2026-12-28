import {cullArcs} from '../cull'
import * as T from 'three'

export const {cos,sin,abs,PI,sqrt,max,min,pow} = Math, tau = PI*2
export type Pt = [number, number, number]
export type RGB = T.Color | number
export const col=(color:RGB, gain=1)=>new T.Color(color).multiplyScalar(gain)
export const lerp=(a:RGB,b:RGB,t:number)=>col(a).lerp(col(b),max(0,min(1,t)))
export const pt=(x:number,y:number,z:number):Pt=>[x,y,z]
export const add=(p:Pt,x:number,y:number,z:number):Pt=>[p[0]+x,p[1]+y,p[2]+z]
export function rand(seed:number){
  return (lo=0,hi=1)=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return lo+(hi-lo)*seed/4294967296
  }
}
export type Frame=(t:number,cam:T.Camera)=>void
export type Maps = Record<string,T.Texture>
const library=new Map<string,Promise<T.Texture>>()
const loader = new T.TextureLoader()
function pigment(key:string) {
  const cached=library.get(key)
  if(cached)return cached
  const path=import.meta.env.BASE_URL+'gardens/'+key+(['leaves','blossom','ink','sakura'].includes(key)?'.webp':'.jpg')
  const pending=loader.loadAsync(path).then(tex=>{
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=4
    tex.addEventListener('dispose',()=>library.delete(key))
    return tex
  }).catch(e=>{library.delete(key);throw e})
  library.set(key,pending)
  return pending
}
export async function paints(...keys:string[]) {
  const maps:Maps={}
  await Promise.all(keys.map(async key=>{maps[key]=await pigment(key)}))
  return maps
}

// Hand-built surfaces use baked directional shading. Only one mesh per pigment or glaze.
export class Sheet {
  private positions:number[]=[]
  private colors:number[]=[]
  private uvs:number[]=[]
  private indices:number[]=[]
  private rgb = new T.Color()
  vert([x,y,z]:Pt,c:RGB,u=0,v=0){
    const i=this.positions.length/3
    this.positions.push(x,y,z)
    const a=typeof c==='number' ? this.rgb.setHex(c):c
    this.colors.push(a.r,a.g,a.b)
    this.uvs.push(u,v)
    return i
  }
  face(a:number,b:number,c:number,d?:number) {
    this.indices.push(a,b,c)
    if(d!=null) this.indices.push(a,c,d)
  }
  quad(a:Pt,b:Pt,c:Pt,d:Pt,color:RGB,w=1,h=1,top?:RGB){
    const i=this.vert(a,color,0,0)
    this.vert(b,color,w,0)
    this.vert(c,top??color,w,h)
    this.vert(d,top??color,0,h)
    this.face(i,i+1,i+2,i+3)
  }
  tri(a:Pt,b:Pt,c:Pt,color:RGB,high?:RGB){
    const i=this.vert(a,color,0,0)
    this.vert(b,color,1,0)
    this.vert(c,high??color,.5,1)
    this.face(i,i+1,i+2)
  }
  // Center at base. Lighting is painted onto the faces.
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:RGB,shade=.65,lit=1.32){
    const a=x-w/2,b=x+w/2,j=z-d/2,k=z+d/2,q=y+h
    const side=col(c,shade)
    this.quad([a,y,k],[b,y,k],[b,q,k],[a,q,k],c,w*.55,h*.55)
    this.quad([a,y,j],[b,y,j],[b,q,j],[a,q,j],side,w*.55,h*.55)
    this.quad([a,y,j],[a,y,k],[a,q,k],[a,q,j],side,d*.55,h*.55)
    this.quad([b,y,k],[b,y,j],[b,q,j],[b,q,k],side,d*.55,h*.55)
    this.quad([a,q,k],[b,q,k],[b,q,j],[a,q,j],col(c,lit),w*.55,d*.55)
    this.quad([a,y,j],[b,y,j],[b,y,k],[a,y,k],col(c,.45),w*.55,d*.55)
  }
  tube(p:Pt,q:Pt,r:number,s:number,c:RGB,n=6,light=1) {
    const axis=new T.Vector3().fromArray(q).sub(new T.Vector3().fromArray(p)).normalize()
    const a=new T.Vector3(...(abs(axis.y)>.8 ? pt(0,0,1):pt(0,1,0))).cross(axis).normalize()
    const b=new T.Vector3().crossVectors(axis,a)
    for(let j=0;j<=n;j++){
      const w=tau*j/n, x=a.x*cos(w)+b.x*sin(w),y=a.y*cos(w)+b.y*sin(w),z=a.z*cos(w)+b.z*sin(w)
      const tone=col(c,.79+(.36*y+.17*x+.13*z)*light)
      const i=this.vert(add(p,x*r,y*r,z*r),tone,j/n,0)
      this.vert(add(q,x*s,y*s,z*s),tone,j/n,1)
      if(j) this.face(i-2,i,i+1,i-1)
    }
  }
  disk(x:number,y:number,z:number,w:number,d:number,c:RGB,n=12,a=0,gap=0) {
    const j=this.vert([x,y,z],c,.5,.5)
    for(let k=0;k<=n;k++){
      const t=a+k/n*(tau-gap)
      const i=this.vert([x+cos(t)*w,y,z+sin(t)*d],c,cos(t)*.5+.5,sin(t)*.5+.5)
      if(k) this.face(j,i,i-1)
    }
  }
  geom(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2))
    g.setIndex(this.indices)
    this.positions=[]; this.colors=[]; this.uvs=[]; this.indices=[]
    return g
  }
  mount(s:T.Scene,map?:T.Texture,options:T.MeshBasicMaterialParameters={}){
    const m=new T.Mesh(this.geom(),new T.MeshBasicMaterial({map:map??null,vertexColors:true,side:T.DoubleSide,...options}))
    if(!m.material.transparent)cullArcs(m)
    s.add(m)
    return m
  }
}

export function lighting(s:T.Scene, sky:number, ground:number, strength:number,sun:number,power:number,x=-5,z=5){
  const key=new T.DirectionalLight(sun,power)
  key.position.set(x,8,z)
  s.add(new T.HemisphereLight(sky,ground,strength),key)
}

export function dome(s:T.Scene,tex:T.Texture,night=false):Frame{
  tex.wrapT=T.ClampToEdgeWrapping
  tex.anisotropy=1
  const g=new T.SphereGeometry(182,120,60,PI/2)
  const mat=new T.ShaderMaterial({
    uniforms:{art:{value:tex},uTime:{value:0}},
    vertexShader: 'varying vec2 st; void main(){st=vec2(1.-uv.x,(uv.y-.5)*2.+.04444);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 st; uniform sampler2D art; uniform float uTime; \n'+(night?
      'vec2 eddy(vec2 p,vec2 center,float width,float speed){vec2 d=p-center;float a=sin(uTime*.32)*speed*exp(-dot(d,d)/(width*width));return center+mat2(cos(a),sin(a),-sin(a),cos(a))*d;} \n'+
      'void main(){vec2 p=(st-vec2(.5,.04444))*vec2(360.,90.);p=eddy(p,vec2(-3.,13.),8.6,.61);p=eddy(p,vec2(14.,7.),5.,-.49);p=eddy(p,vec2(-34.,16.),9.,-.59);p=eddy(p,vec2(39.,19.),9.,.4);'+
      'p+=vec2(.38*sin(.44*uTime+.35*p.y+.08*p.x),.22*cos(.51*uTime+.27*p.x));vec2 q=p/vec2(360.,90.)+vec2(.5,.04444);'+
      'vec3 c=texture2D(art,q).rgb;c*=1.+.19*smoothstep(.28,.9,c.r)*sin(uTime*1.8+q.x*120.+q.y*38.);'+
      'float beat=mod(uTime+1.5,13.7);if(beat<3.42){'+
      'vec2 v=(st-vec2(.5,.04444))*vec2(360.,90.);float epoch=floor((uTime+1.5)/13.7);'+
      'v.x-=9.*sin(epoch*54.);float x=31.-beat*16.5;float y=12.4+.37*(v.x+22.)+.002*(v.x-4.)*(v.x-4.);'+
      'vec2 delta=vec2(v.x-x,v.y-y);float l=length(delta);'+
      'float trail=(1.-smoothstep(0.,14.,delta.x))*smoothstep(-.12,.12,delta.x)*exp(-abs(delta.y)*11.);'+
      'c+=vec3(1.,.89,.53)*(.74*trail+1.4*exp(-l*2.8))*smoothstep(.0,.42,beat)*(1.-smoothstep(2.62,3.42,beat));}'
      :'void main(){vec2 q=st; q.x+=.0018*sin(uTime*.055+q.y*2.0); vec3 c=texture2D(art,q).rgb;')+
      'float seam=abs(fract(q.x+.5)-.5);if(seam<.004)c=mix((texture2D(art,vec2(.002,q.y)).rgb+texture2D(art,vec2(.998,q.y)).rgb)*.5,c,smoothstep(.0,.004,seam));if(st.y>.82)c=mix(c,texture2D(art,vec2(.5,.96)).rgb,smoothstep(.82,1.,st.y));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}',
    depthWrite:false, side:T.BackSide
  })
  const m=new T.Mesh(g,mat)
  m.renderOrder=-100
  m.position.y=1.62
  s.add(m)
  return t=>{mat.uniforms.uTime.value=t}
}

// Lens-soft luminous motes, suspended in world space. Also used for the glow of the village.
export function glows(s:T.Scene,points:[Pt,number,RGB][],drift:number):Frame {
  const batch=new Sheet()
  for(const [p,w,c] of points){
    const i=batch.vert(p,c,-w,-w)
    batch.vert(p,c,w,-w); batch.vert(p,c,w,w); batch.vert(p,c,-w,w)
    batch.face(i,i+1,i+2,i+3)
  }
  const mat=new T.ShaderMaterial({
    uniforms:{uTime:{value:0},drift:{value:drift}},
    vertexColors:true,
    vertexShader:'uniform float uTime,drift; varying vec3 tint; varying vec2 xy;void main(){'+
      'float f=dot(position,vec3(16.,7.,4.)); float t=uTime*.52+f;vec3 p=position+vec3(sin(t),cos(1.23*t)*.54,sin(1.31*t))*drift;'+
      'vec4 mv=modelViewMatrix*vec4(p,1.);mv.xy+=uv; xy=sign(uv);tint=color*(.75+(.10+drift*.46)*sin(t*2.3));gl_Position=projectionMatrix*mv;}',
    fragmentShader:'varying vec2 xy; varying vec3 tint; uniform float drift; void main(){float d=length(xy);float l=pow(max(0.,1.-d),3.);if(drift>0.)l=.57*l+exp(-d*d*140.)*3.;'+
      'gl_FragColor=vec4(tint, l);\n#include <colorspace_fragment>\n}',
    blending:T.AdditiveBlending,depthWrite:false,transparent:true
  })
  const m=new T.Mesh(batch.geom(),mat)
  m.frustumCulled=false
  s.add(m)
  return t=>{mat.uniforms.uTime.value=t}
}



// Each brush cluster is a convex cap. The per-view basis works for an ordinary
// camera, a planar reflection and a portal camera with an oblique near plane.
export class Grove {
  private centers:number[]=[]
  private tones:number[]=[]
  private sizes:number[]=[]
  private time={value:0}
  add(p:Pt,w:number,h:number,c:RGB,angle:number) {
    const rgb=col(c)
    this.centers.push(...p)
    this.tones.push(rgb.r,rgb.g,rgb.b)
    this.sizes.push(w,h,angle)
  }
  sway(t:number){this.time.value=t}
  mount(s:T.Scene,art:T.Texture,options:{alphaTest:number}){
    const geo=new T.InstancedBufferGeometry()
    const n=8,vertices=[0,0,.61],uv=[.5,.5],idx:number[]=[]
    for(let j=0;j<n;j++){
      const a=j*tau/n,dx=cos(a),dy=sin(a),k=j+1,l=(j+1)%n+1
      vertices.push(dx*.61,dy*.61,.485)
      uv.push(.5+dx*.305,.5+dy*.305)
      idx.push(0,k,l,k,k+n,l+n,k,l+n,l)
    }
    for(let j=0;j<n;j++){
      const a=j*tau/n
      vertices.push(cos(a),sin(a),.042)
      uv.push(.5+cos(a)*.5,.5+sin(a)*.5)
    }
    geo.setIndex(idx)
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('center',new T.InstancedBufferAttribute(new Float32Array(this.centers),3))
    geo.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(this.tones),3))
    geo.setAttribute('span',new T.InstancedBufferAttribute(new Float32Array(this.sizes),3))
    geo.instanceCount=this.centers.length/3
    this.centers=[];this.tones=[];this.sizes=[]
    const mat=new T.ShaderMaterial({
      uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{clock:{value:0},cutoff:{value:options.alphaTest}}]),
      vertexShader:[
        '#include <fog_pars_vertex>',
        'uniform float clock;attribute vec3 center,span,tint; varying vec2 st; varying vec3 paint;',
        'void main(){float seed=span.z*7.31;float breeze=.035*sin(center.z*.4+clock*1.15+seed*.2);',
        'vec3 c=center+vec3(breeze*span.x,.24*breeze*span.y,0.);',
        'vec4 mvPosition=modelViewMatrix*vec4(c,1.);',
        'float a=.29*cos(seed)+breeze;vec2 plane=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;',
        'st=uv;if(sin(seed)<0.)st.x=1.-st.x;',
        'vec3 offset=vec3(plane*span.xy,position.z*min(span.x,span.y));',
        'float dist=length(c-cameraPosition);offset*=smoothstep(.14,.74,dist);',
        'mvPosition.xyz+=offset;float light=.66+.31*plane.y-.18*plane.x+.78*position.z;',
        'paint=tint*light+vec3(.025,.024,.012)*smoothstep(.1,.95,plane.y);',
        'gl_Position=projectionMatrix*mvPosition;',
        '#include <fog_vertex>','}'
      ].join('\n'),
      fragmentShader:[
        '#include <fog_pars_fragment>',
        'uniform sampler2D dabs;uniform float cutoff;varying vec2 st;varying vec3 paint;',
        'void main(){vec4 leaf=texture2D(dabs,st);if(leaf.a<cutoff)discard;',
        'gl_FragColor=vec4(paint*(vec3(.19)+leaf.rgb*.97),1.);',
        '#include <colorspace_fragment>','#include <fog_fragment>','}'
      ].join('\n'),
      fog:true,
    })
    mat.uniforms.dabs={value:art}
    mat.uniforms.clock=this.time
    const mesh=new T.Mesh(geo,mat)
    mesh.frustumCulled=false
    s.add(mesh)
  }
}
export function tuft(grove:Grove,p:Pt,w:number,h:number,c:RGB,angle:number){grove.add(p,w,h,c,angle)}
export function falling(s:T.Scene,palette:number[],n:number,speed=1):Frame {
  const r=rand(44),p=new Sheet()
  for(let i=0;i<n;i++){
    const c=palette[Math.floor(r(0,palette.length))]
    const center=pt(r(-11,11),0,r(-12,12))
    const w=.042+.018*cos(i*1.73)
    p.quad(add(center,-w,0,0),add(center,0,w*.54,w*.23),add(center,w,0,0),add(center,0,-w*.52,w*.23),c)
  }
  const mesh=p.mount(s)
  mesh.frustumCulled=false
  const tm={value:0}
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.petaltime=tm
    shader.vertexShader='uniform float petaltime;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    'vec3 transformed=position;float t=petaltime;float id=floor(float(gl_VertexID)*.25);float s=sin(id*4.15);'+
    'float k=float(gl_VertexID%4);float w=.042+.018*cos(id*1.73);'+
    'vec3 offset=vec3(k==0.?-w:k==2.?w:0.,position.y,(k==1.||k==3.)?.23*w:0.);'+
    'vec3 p=position-offset;float f=t*(1.52+s*.57)+id;'+
    'offset.xy=mat2(cos(f),sin(f),-sin(f),cos(f))*offset.xy;'+
    'f=f*.86+s;offset.yz=mat2(cos(f),sin(f),-sin(f),cos(f))*offset.yz;'+
    'transformed=p+offset;transformed.y+=mod(id*3.913-t*(.38+.12*s),11.)-.13;'+
    'transformed.x+=1.17*sin(t*.78+id)+sin(t*.29+s);transformed.z+=sin(t*.72+id*4.);')
  }
  return t=>{tm.value=t*speed}
}

export function pond(s:T.Scene,art:T.Texture,ocean=false):Frame {
  const g=new T.PlaneGeometry(156,156)
  const mat=new T.ShaderMaterial({
    uniforms:{paint:{value:art},uTime:{value:0},reflectTex:{value:null as T.Texture|null},mirror:{value:0},sea:{value:ocean?1:0}},
    vertexShader:'varying vec4 clipPosition;varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;clipPosition=projectionMatrix*viewMatrix*vec4(wp,1.);gl_Position=clipPosition;}',
    fragmentShader:
    'varying vec4 clipPosition; varying vec3 wp; uniform float uTime,mirror,sea;uniform sampler2D paint,reflectTex;\n'+
    'void main(){float t=uTime*.56;vec2 p=wp.xz;vec2 m=vec2(.09*p.x,.22*p.y);vec3 wax=texture2D(paint,m+vec2(.06*sin(p.y+t),.03*sin(t*.39+p.x))).rgb;'+
    'float a=.5+.5*sin(p.y*2.+sin(p.x*1.6+t)+t);float b=.5+.5*sin(p.y*1.3+t+cos(p.x+t*.57)+.12*wp.z);'+
    'vec3 pigment=mix(vec3(.025,.18,.25),vec3(.28,.43,.72),a*.67+b*.33);'+
    'pigment=mix(pigment,vec3(.05,.34,.29),.38*cos(p.x*.31+p.y*.17)+.35);'+
    'if(sea>.5){pigment=mix(vec3(.025,.22,.35),vec3(.008,.09,.23),b*.42+a*.36);pigment+=vec3(.55,.61,.47)*smoothstep(.91,.97,wax.r)*.53;}'+
    'float k=clamp(floor((7.8-p.y)/3.96+.5),0.,4.);vec2 center=vec2(-5.4+13.2*mod(k,2.)+.47*cos(k),7.8-3.96*k);float d=length(p-center);float h=fract(t*.197+k*.746);pigment+=exp(-abs(d-1.43*h)*61.)*h*(1.-h)*.81;'+
    'if(mirror>.001){vec2 q=clipPosition.xy/clipPosition.w*.5+.5;q.y=1.-q.y;q+=vec2(.006,.024)*(wax.rg-.52)+vec2(0.,.009)*(a-.5);vec3 ref=texture2D(reflectTex,q).rgb;'+
    'pigment=mix(pigment,ref,mirror*(sea>.5?.21:.53));}'+
    'pigment*=.63+.72*wax;gl_FragColor=vec4(pigment,1.);\n#include <colorspace_fragment>\n}'
  })
  const m=new T.Mesh(g,mat)
  m.rotation.x=-PI/2
  m.position.y=-.023
  s.add(m)
  if(!ocean)s.userData.reflector=m
  return t=>{mat.uniforms.uTime.value=t}
}
