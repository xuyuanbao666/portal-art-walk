import * as T from 'three'
import {bytes5} from './data5.ts'
import type {Tresses} from './groom4Dynamics'

let field:T.DataTexture|undefined
let crownCount=0,longCount=0,detail=2
let active=true
export function strandQuality(q:number){detail=q}
export function enableStrands(enabled:boolean){active=enabled}
export async function fibreData(){
 if(field)return
 const file=await bytes5('models/filaments5.bin')
 const [tag,cap,waves,steps]=new Uint32Array(file,0,4)
 if(tag!==0x35424946||steps!==64||file.byteLength!==(cap+waves)*512+16)throw Error('Invalid strand grid')
 crownCount=cap;longCount=waves
 field=new T.DataTexture(new Uint16Array(file,16),2048,(cap+waves)/32,T.RGBAIntegerFormat,T.UnsignedShortType)
 field.name='Camellia · individual rest curves'
 field.internalFormat='RGBA16UI'
 field.generateMipmaps=false
 field.minFilter=field.magFilter=T.NearestFilter
 field.needsUpdate=true
}
const vertex=`
uniform highp usampler2D fibres;
uniform highp sampler2D guideField;
uniform int first;
uniform float density,opacity;
uniform vec2 viewport;
uniform vec3 tint;
varying vec3 pigment;
varying vec4 lens;
vec3 pointOf(uvec4 group){
  return (vec3(group.xyz)-32768.)*vec3(.00001,.000015625,.00001)+vec3(0.,1.35,0.);
}
vec3 hashKey(float id){
 vec3 v=fract((id+1.)*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.xxy+v.yzz)*v.zyx);
}
mat3 rotation(vec4 q){
 vec3 e=2.*q.xyz;
 vec3 x=e*q.x,y=e*q.y,z=e*q.z,w=e*q.w;
 return mat3(1.-y.y-z.z,x.y+w.z,x.z-w.y,
             x.y-w.z,1.-x.x-z.z,y.z+w.x,
             x.z+w.y,y.z-w.x,1.-x.x-y.y);
}
#if CURL == 1
void guide(int chain,float t,inout vec3 p,inout vec3 A,inout vec3 N){
 float u=t*11.;
 int j=min(int(floor(u)),10);
 float w=u-float(j),w2=w*w,w3=w2*w;
 vec4 b=vec4((1.-w)*(1.-w)*(1.-w),4.-6.*w2+3.*w3,1.+3.*w+3.*w2-3.*w3,w3)/6.;
 if(j==0){float h=b.z*(1.-smoothstep(0.,1.,w));b.y+=h;b.z-=h;}
 if(j==10){float h=b.y*smoothstep(0.,1.,w);b.y-=h;b.z+=h;}
 int r=2*chain;
 ivec2 p0=ivec2(max(j-1,0),r),p1=ivec2(j,r),p2=ivec2(j+1,r),p3=ivec2(min(j+2,11),r);
 mat3 f=b.x*rotation(texelFetch(guideField,p0,0))+b.y*rotation(texelFetch(guideField,p1,0))
       +b.z*rotation(texelFetch(guideField,p2,0))+b.w*rotation(texelFetch(guideField,p3,0));
 ivec2 up=ivec2(0,1);
 vec3 tr=b.x*texelFetch(guideField,p0+up,0).xyz+b.y*texelFetch(guideField,p1+up,0).xyz
        +b.z*texelFetch(guideField,p2+up,0).xyz+b.w*texelFetch(guideField,p3+up,0).xyz;
 p=f*p+tr;A=f*A;N=f*N;
}
#endif
void main(){
 int id=gl_InstanceID+first;
 int n=int(position.x+.5);
 ivec2 ref=ivec2(64*(id&31),id>>5);
 uvec4 row=texelFetch(fibres,ref+ivec2(n,0),0);
 vec3 before=pointOf(texelFetch(fibres,ref+ivec2(max(n-1,0),0),0));
 vec3 after=pointOf(texelFetch(fibres,ref+ivec2(min(63,n+1),0),0));
 float t=position.x/63.;
 vec3 p=pointOf(row);
 vec3 A=after-before;
 int clump=int((row.w>>11u)&15u);
 float loose=float(row.w>>15u);
 float v=float(row.w&2047u)/2047.;
 vec3 rng=hashKey(float(id));
 vec3 N=(p-vec3(0.,1.62,-.021))*vec3(1.19,1.,.95);
 float fuzz=0.;
 #if CURL == 1
   N.y*=.07;
   guide(clump,v,p,A,N);
 #else
   fuzz=clump==3?.72:clump==4?.27:clump==6?.16:0.;
 #endif
 vec4 view=modelViewMatrix*vec4(p,1.);
 vec3 V=normalize(-view.xyz);
 A=normalize(normalMatrix*A+vec3(0.,1.e-9,0.));
 N=normalize(normalMatrix*N);
 float orientation=dot(N,V);
 vec3 light=normalize(mat3(viewMatrix)*vec3(-.643,.87,.51)+vec3(-.07,.14,.61));
 vec3 rim=normalize(mat3(viewMatrix)*vec3(.65,.62,-.71));
 vec3 H=normalize(V+light);
 float melanin=pow(rng.x,1.4),glint=pow(rng.y,1.65);
 vec3 base=mix(vec3(.009,.0038,.0026),vec3(.091,.031,.0136),melanin);
 base=mix(base,vec3(.107,.043,.022),fuzz*.38);
 float lift=smoothstep(.02,.23,t);
 float diff=.64+.33*dot(N,light);
 float along=dot(H,A)+.033+.075*(rng.z-.5);
 float returnLight=dot(H,A)-.165+.079*(rng.x-.4);
 float back=dot(normalize(rim+V),A)-.018;
 float lobe=exp(-along*along*(127.+131.*rng.x));
 float inner=exp(-returnLight*returnLight*38.);
 float shine=exp(-back*back*88.);
 float edge=pow(1.-abs(orientation),2.4);
 vec3 c=base*diff*(.57+.69*lift);
 c+=vec3(1.,.922,.866)*(.019+.132*glint)*lobe*(.36+.73*diff);
 c+=tint*(.008+.068*melanin)*inner;
 c+=tint*max(0.,dot(N,rim))*(.04+.145*shine)*(.18+edge+.23*loose);
 c*=.75+.28*rng.z+.26*loose;
 #ifdef PAPER
 c=vec3(.11,.094,.076)+.57*sqrt(max(c,vec3(0.)));
 #endif
 #ifdef WASH
 c=vec3(.013,.017,.021)+.86*vec3(dot(c,vec3(.27,.54,.19)));
 #endif
 #ifdef NEON
 c=c*vec3(.93,.68,1.25)+tint*(.026+shine*.12)*edge;
 #endif
 pigment=c;
 float root=smoothstep(.0,.047,t);
 float tip=1.-smoothstep(.695,1.,t);
 float diameter=(.000064+.000051*rng.y)*(.83+.17*root)*(.115+.885*tip)*(1.-.29*fuzz);
 float span=diameter*viewport.y*.5*projectionMatrix[1][1]/max(.066,-view.z);
 float halfWidth=max(.81,.5*span+.47);
 vec2 angle=normalize(A.xy*view.z-A.z*view.xy+vec2(.0000001,0.));
 gl_Position=projectionMatrix*view;
 gl_Position.xy+=vec2(-angle.y,angle.x)*position.y*halfWidth*(2./viewport)*gl_Position.w;
 float enabled=smoothstep(0.,max(1.,.071*density),density-float(gl_InstanceID));
 float strength=(.22+.78*root)*(.23+.77*tip)*opacity*enabled*(1.02-.13*fuzz);
 lens=vec4(position.y*halfWidth,span,strength,rng.z);
}`
const fragment=`
varying vec3 pigment;
varying vec4 lens;
void main(){
 float x=abs(lens.x);
 float width=.5*lens.y;
 // Integral of a subpixel line over a unit pixel, with tapered ends.
 float coverage=clamp(.5+width-x,0.,min(1.,2.*width));
 float alpha=lens.z*coverage;
 if(alpha<.004)discard;
 gl_FragColor=vec4(pigment,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function lineGeometry(){
 const g=new T.InstancedBufferGeometry()
 const p:number[]=[],ix:number[]=[]
 for(let j=0;j<64;j++){
   p.push(j,-1,0,j,1,0)
   if(j){const n=j*2;ix.push(n-2,n-1,n,n,n-1,n+1)}
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix)
 g.instanceCount=0
 return g
}
const screen=new T.Vector2()
function layer(i:number,curl:boolean,motion:Tresses,parent:T.Group){
 const count=curl?longCount:crownCount
 const m=new T.ShaderMaterial({
   name:curl?'Velours · wave fibres':'Velours · fine hair',
   uniforms:{fibres:{value:field},first:{value:curl?crownCount:0},guideField:{value:motion.field},density:{value:count},
     viewport:{value:new T.Vector2(1280,720)},opacity:{value:1},
     tint:{value:new T.Color(i===10?0xe562c4:i===1?0xffc27c:i===5?0xaaaaa4:0xf9ba73)}},
   defines:{CURL:curl?1:0,...(i===10?{NEON:1}:i===11?{PAPER:1}:i===5?{WASH:1}:{})},
   vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,transparent:true,
   depthWrite:false,forceSinglePass:true
 })
 const g=lineGeometry(),mesh=new T.Mesh(g,m)
 mesh.frustumCulled=false
 mesh.name=curl?'Individual wave filaments':'Individual crown filaments'
 mesh.renderOrder=2;parent.add(mesh)
 mesh.onBeforeRender=(gl,_scene,camera)=>{
   g.instanceCount=camera.position.y<0?0:Math.floor(m.uniforms.density.value)
   const rt=gl.getRenderTarget()
   const s=rt?screen.set(rt.viewport.z,rt.viewport.w):gl.getDrawingBufferSize(screen)
   m.uniforms.viewport.value.copy(s)
 }
 return {g,m,count,mesh}
}
export function filamentLayers(i:number,root:T.Group,crown:T.Group,motion:Tresses){
 if(!field)return ()=>0
 const layers=[layer(i,false,motion,crown),layer(i,true,motion,root)]
 const max=[0,.36,.84,1.]
 let fill=0
 root.userData.fibreReport=()=>({crown:layers[0].g.instanceCount,curls:layers[1].g.instanceCount,total:crownCount+longCount,fill})
 return (cam:T.Camera,distance:number)=>{
   const fov=(cam as T.PerspectiveCamera).fov||61
   const half=distance*Math.tan(fov*Math.PI/360)
   fill=active&&cam.position.y>0?max[detail]*(1-T.MathUtils.smootherstep(half,.207,.778)):0
   for(const {mesh,g,m,count} of layers){
     const visible=count*fill
     mesh.visible=visible>2
     g.instanceCount=Math.floor(visible)
     m.uniforms.density.value=visible
     m.uniforms.opacity.value=T.MathUtils.smoothstep(fill,0,.19)
   }
   return fill
 }
}
