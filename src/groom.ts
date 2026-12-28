import * as T from 'three'
import {loadModel} from './glb'
import {portraitEnv} from './visage'
import {BIND,type BodyPose} from './rig'
import {Tresses} from './groom4Dynamics'
import {filamentLayers,fibreData} from './fibre5.ts'

// Two texels per joint, four joints per vertex. No per-frame hair position
// buffers or CPU mesh copies. Guide membership is authored in Blender.
const fibreVertex=`
attribute vec4 tangent;
attribute vec3 _strand;
varying vec3 strandView,strandNormal,strandAxis,strandData;
varying vec2 fibreUV;
#if MOVING == 0
 varying vec3 scalpPoint;
#endif
#if MOVING == 1
 attribute vec3 _chain;
 uniform highp sampler2D guideField;
 uniform int links;
 mat3 asMatrix(vec4 q){
  vec3 doubled=q.xyz*2.;
  vec3 x=doubled*q.x,y=doubled*q.y,z=doubled*q.z,w=doubled*q.w;
  return mat3(1.-y.y-z.z, x.y+w.z, x.z-w.y,
              x.y-w.z, 1.-x.x-z.z, y.z+w.x,
              x.z+w.y, y.z-w.x, 1.-x.x-y.y);
 }
#endif
void main(){
 vec3 point=position;
 vec3 N=normal;
 vec3 axis=cross(normal,tangent.xyz)*tangent.w;
 if(dot(axis,axis)<1.e-8)axis=vec3(.0,.998,.012);
 #if MOVING == 1
  float u=clamp(_chain.y,0.,1.)*float(links-1);
  int j=min(int(floor(u)),links-2);
  float w=u-float(j);
  int count=links-1;
  ivec2 ij=ivec2(j,2*int(_chain.x+.5));
  ivec2 jm=ivec2(max(j-1,0),ij.y);
  ivec2 jp=ivec2(min(j+2,count),ij.y);
  // Cubic B-spline blending does not kick at a node boundary. Transfer
  // the first/last basis functions to their anchors at pinned endpoints.
  float w2=w*w,w3=w2*w;
  vec4 beta=vec4((1.-w)*(1.-w)*(1.-w),4.-6.*w2+3.*w3,
                1.+3.*w+3.*w2-3.*w3,w3)/6.;
  if(j==0){float k=beta.z*(1.-smoothstep(.0,1.,w));beta.y+=k;beta.z-=k;}
  if(j==links-2){float k=beta.y*smoothstep(.0,1.,w);beta.y-=k;beta.z+=k;}
  vec4 before=texelFetch(guideField,jm,0);
  vec4 a=texelFetch(guideField,ij,0);
  vec4 b=texelFetch(guideField,ij+ivec2(1,0),0);
  vec4 after=texelFetch(guideField,jp,0);
  vec3 translation=beta.x*texelFetch(guideField,jm+ivec2(0,1),0).xyz
       +beta.y*texelFetch(guideField,ij+ivec2(0,1),0).xyz
       +beta.z*texelFetch(guideField,ij+ivec2(1,1),0).xyz
       +beta.w*texelFetch(guideField,jp+ivec2(0,1),0).xyz;
  // Reuse one affine matrix for the point, normal and strand tangent.
  mat3 F=beta.x*asMatrix(before)+beta.y*asMatrix(a)+beta.z*asMatrix(b)+beta.w*asMatrix(after);
  point=F*position+translation;
  axis=F*axis;
  N=F*N;
 #endif
 vec4 view=modelViewMatrix*vec4(point,1.);
 strandView=-view.xyz;
 strandNormal=normalMatrix*N;
 strandAxis=normalMatrix*axis;
 strandData=_strand;
 fibreUV=uv;
 #if MOVING == 0
   scalpPoint=position*1000.;
 #endif
 gl_Position=projectionMatrix*view;
}
`
const fibreFragment=`
uniform sampler2D atlas;
uniform float underlay;
uniform vec3 amber;
uniform int world;
varying vec3 strandView,strandNormal,strandAxis,strandData;
varying vec2 fibreUV;
#if MOVING == 0
 varying vec3 scalpPoint;
#endif
void main(){
 vec2 along=fibreUV;
 along.x*=strandData.y;
 #if FINE == 0
   along.x+=strandData.z*.71;
 #endif
 vec4 fibre=texture2D(atlas,along);
 float coverage=1.;
 #if FINE == 1
   float opacity=fibre.a*smoothstep(0.,.071,fibreUV.y)*(1.-smoothstep(.849,1.,fibreUV.y));
   coverage=smoothstep(.08,.82,opacity)*underlay;
   if(coverage<.014)discard;
 #endif
 vec3 V=normalize(strandView);
 vec3 N=normalize(strandNormal);
 if(dot(N,V)<0.)N=-N;
 vec3 A=normalize(strandAxis);
 vec3 K=normalize(mat3(viewMatrix)*vec3(-.24,.69,.79)+vec3(-.41,.41,.58));
 vec3 edge=normalize(mat3(viewMatrix)*vec3(.81,.67,-.47)+vec3(.33,.21,-.37));
 vec3 H=normalize(K+V);
 float angle=dot(N,K);
 float facing=clamp(dot(N,V),0.,1.);
 float edgeLight=max(0.,dot(N,edge));
 float velvet=pow(1.-facing,2.2);
 // Separate colour scales keep small fibres visible without a regular
 // zebra pattern in silhouettes. Texture gradients suppress moiré at distance.
 float seed=strandData.z;
 float ambient=clamp((fibre.r-.036)*17.,-.47,.66);
 vec2 flow=vec2(along.x*.31+seed*.251,fibreUV.y*.87+.06);
 float knot=smoothstep(.017,.056,texture2D(atlas,flow).r);
 float f=along.x*7.142+seed*11.97+sin(fibreUV.y*4.9+seed)*.34;
 float grain=(.5-.5*cos(2.73*f+1.1*sin(1.52*f+seed)))*(1.-smoothstep(.4,1.66,fwidth(f)));
 float w=along.x*26.37+seed*7.991+.17*sin(fibreUV.y*8.63+seed);
 float aa=1.-smoothstep(.14,1.26,fwidth(w));
 float inner=fract((floor(w)*.1031+seed)*19.13);
 float strand=aa*((inner-.5)*1.55+cos(6.283*w)*.284);
 float streak=ambient+.17*(knot-.5)+.143*strand;
 float depth=mix(.803,1.24,knot)*(.801+.268*grain+.306*strand);
 // Longer locks are grouped in soft bundles. The tonal offset follows
 // curvature while the thin glints below follow individual fibres.
 float clump=sin(5.411*along.x+seed*.964+1.13*sin(.851*f+1.52*fibreUV.y));
 float grainScale=1.-smoothstep(.31,1.49,fwidth(along.x*3.17));
 depth*=1.+.114*grainScale*clump;
 // The cuticle and internal reflection lobes are offset in opposite
 // directions along the strand. Width varies with the tonal fibre atlas.
 float primary=dot(H,normalize(A+N*(.062+streak*.187+.019*clump*grainScale)));
 float secondary=dot(H,normalize(A-N*(.172+.118*streak)));
 float edgeHalf=dot(normalize(edge+V),normalize(A+N*.056));
 float R=exp(-primary*primary*129.);
 float TRT=exp(-secondary*secondary*25.);
 float rim=exp(-edgeHalf*edgeHalf*82.);
 vec3 panel=normalize(vec3(-.71,.13,.67));
 float portrait=dot(normalize(V+panel),normalize(A+N*(.042+.13*streak)));
 float softbox=exp(-portrait*portrait*82.)*(.32+.68*max(0.,dot(N,panel)));
 float facingLight=clamp(.54+.46*angle,0.,1.);
 float thickness=clamp(.71+streak*.57,.42,1.25);
 vec3 albedo=fibre.rgb*vec3(.669,.619,.641)*strandData.x;
 float rootShade=smoothstep(.015,.22,fibreUV.y);
 float towardTips=smoothstep(.42,1.,fibreUV.y);
 albedo*=mix(vec3(.76,.81,.84),vec3(1.14,1.058,.994),.62*rootShade+.38*towardTips);
 vec3 soft=albedo*(.51+.70*facingLight);
 vec3 sheen=(vec3(.818,.774,.736)*(.077*R)+amber*(.078*TRT))*thickness*facingLight;
 vec3 back=amber*(.028+.081*rim)*edgeLight*(.22+.78*velvet);
 vec3 c=(soft+sheen+back)*depth;
 c+=vec3(.18,.142,.123)*.131*softbox*depth;
 c*=.923+.109*sin(3.14*fibreUV.y);
 // A cool broad return separates adjacent warm locks from the background.
 float ambientEdge=max(0.,dot(normalize(vec3(.49,.64,-.54)),N));
 c+=vec3(.018,.021,.029)*ambientEdge*velvet*(.34+.66*depth);
 #if FINE == 1
   c*=1.185+.31*streak;
   c+=vec3(.012,.006,.003)*grain*depth;
   c+=amber*.041*rim*edgeLight;
   if(seed>15.)c=mix(vec3(.224,.102,.065),c,smoothstep(.096,.56,fibreUV.y));
 #endif
 #if MOVING == 0
   // Vary the tint of the undercoat close to its actual meeting point
   // with the forehead. The noise is anchored in the hair's bind frame.
   vec3 mm=scalpPoint;
   float outer=abs(mm.x);
   float leftEdge=1685.-.0157*pow(abs(min(mm.x+24.,0.)),2.);
   float rightEdge=1686.-.57*mm.x;
   float line=mix(leftEdge,rightEdge,smoothstep(-5.,2.,mm.x));
   float rise=mm.y-line;
   float closeToScalp=1.-.478*smoothstep(63.,87.,mm.z);
   float forehead=smoothstep(13.,45.,mm.z)*closeToScalp;
   float temple=smoothstep(55.,73.,outer)*smoothstep(-17.,-5.,mm.z)*(1.-smoothstep(11.,39.,mm.z));
   float contactY=mix(rise,mm.y-1633.-.37*mm.z,temple);
   float hatEdge=max(forehead,temple)*(1.-smoothstep(0.,7.4,contactY));
   float parting=clamp(.46+.32*(knot-.5)+.24*streak+.14*strand,0.,1.);
   #if FINE == 0
    float under=1.-smoothstep(-1.2,6.9,contactY);
    float up=smoothstep(1630.,1651.,mm.y);
    float foot=hatEdge*mix(.66,1.,up);
    float rolled=(1.-smoothstep(-.1,3.57,rise))*smoothstep(53.,73.,mm.z);
    vec3 scalpBounce=mix(vec3(.073,.031,.018),vec3(.19,.101,.067),parting);
    c=mix(c,scalpBounce,foot*(.159+.377*under));
    // Reflected skin colour underneath the rolled fringe follows the
    // sampled fibres, avoiding a second crosswise pattern at close range.
    c+=vec3(.029,.014,.008)*rolled*(.38+.62*parting);
   #else
    if(seed<15.)c=mix(c,vec3(.114,.061,.042),.43*hatEdge*parting);
   #endif
 #endif
 if(world==10)c=c*vec3(.82,.72,1.09)+vec3(.11,.013,.19)*edgeLight*(.21+.75*velvet);
 if(world==11)c=vec3(.055,.048,.041)+sqrt(max(vec3(0.),c))*vec3(.73,.77,.76);
 if(world==5)c=mix(c,vec3(.015,.021,.027),.65);
 #if FINE == 1
 gl_FragColor=vec4(c,coverage);
 #else
 gl_FragColor=vec4(c,1.);
 #endif
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`

function jewellery(m:T.MeshStandardMaterial,flower:boolean,i:number){
 m.envMap=portraitEnv()
 m.envMapIntensity=flower?.29:.661
 m.side=T.DoubleSide
 if(!flower)return m
 m.roughness=.66
 m.customProgramCacheKey=()=> 'camellia-v4'
 m.onBeforeCompile=sh=>{
  sh.uniforms.salon={value:i}
  sh.vertexShader='attribute vec3 _petal; varying vec3 tint; varying vec2 petalUV;\n'+sh.vertexShader.replace('#include <project_vertex>','tint=_petal;petalUV=uv;\n#include <project_vertex>')
  sh.fragmentShader='varying vec3 tint;varying vec2 petalUV;uniform int salon;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 v=normalize(vViewPosition);
    float n=max(0.,dot(normal,normalize(vec3(-.49,.82,.62))));
    float roll=pow(1.-abs(dot(v,normal)),2.4);
    vec3 petalLight=diffuseColor.rgb*(.23+.45*n)+.285*outgoingLight;
    float veins=sin(79.*petalUV.x+2.7*sin(14.*petalUV.x+petalUV.y*3.51));
    float velvet=1.+.062*veins*(1.-smoothstep(.014,.084,fwidth(petalUV.x)));
    float margin=smoothstep(.80,1.,petalUV.y);
    outgoingLight=petalLight*tint*tint*velvet+vec3(.032,.007,.004)*roll;
    outgoingLight+=margin*vec3(.039,.023,.017)*(.36+.64*n);
    if(salon==5||salon==11)outgoingLight=mix(vec3(.08,.063,.067),vec3(.78,.68,.57),outgoingLight.r);
    #include <opaque_fragment>`)
 }
 return m
}

export async function groom(i:number,pivot:T.Group,root:T.Group){
 const [model]=await Promise.all([loadModel('groom.glb'),fibreData()])
 const waves=model.getObjectByName('Waves') as T.Mesh
 const motion=new Tresses(i,waves)
 const crown=new T.Group()
 crown.name='Camellia · swept tresses';crown.position.copy(BIND.head).negate();pivot.add(crown)
 const lod:T.Mesh[]=[]
 const underlay={value:1}
 for(const part of [...model.children]){
  const mesh=part as T.Mesh
  const loose=mesh.name==='Waves'||mesh.name==='Wisps'
  const fine=mesh.name==='Wisps'||mesh.name==='Silk'
  if(fine)lod.push(mesh)
  if(loose)root.add(mesh);else crown.add(mesh)
  const original=mesh.material as T.MeshStandardMaterial
  if(!(loose||fine||mesh.name==='Crown')){
   mesh.material=jewellery(original.clone(),['Petal','Camellia'].includes(mesh.name),i)
   continue
  }
  const atlas=original.map!
  if(atlas.anisotropy!==4){atlas.anisotropy=4;atlas.needsUpdate=true}
  const geometry=mesh.geometry
  if(!geometry.hasAttribute('tangent')){
    geometry.computeTangents()
    if(loose){geometry.computeBoundingSphere();geometry.boundingSphere!.radius+=.61}
  }
  const m=new T.ShaderMaterial({
   name:fine?'SableSilk':'Sable',
   uniforms:{underlay,atlas:{value:atlas},guideField:{value:motion.field},
    amber:{value:new T.Color(i===10?0xb768d4:0xe59c6d)},world:{value:i},links:{value:motion.links}},
   defines:{MOVING:loose?1:0,FINE:fine?1:0},
   vertexShader:fibreVertex,fragmentShader:fibreFragment,side:T.DoubleSide,
   alphaToCoverage:false,transparent:fine,depthWrite:!fine,forceSinglePass:true
  })
  if(fine)mesh.renderOrder=1
  mesh.material=m
 }
 const filaments=filamentLayers(i,root,crown,motion)
 const report=()=>motion.report(),state=()=>motion.state()
 root.userData.hairReport=report
 root.userData.hairState=state
 const headWorld=new T.Vector3(),observer=new T.Vector3()
 const refresh=(cam:T.Camera)=>{
  const d=pivot.getWorldPosition(headWorld).distanceTo(cam.getWorldPosition(observer))
  const fov=(cam as T.PerspectiveCamera).fov??60
  const near=d*Math.min(1,fov/57)<3.97
  const fill=filaments(cam,d)
  underlay.value=.91-.815*T.MathUtils.smoothstep(fill,0,.59)
  for(const mesh of lod)mesh.visible=near
  return near||d<7.1
 }
 return {state,report,refresh,update(t:number,cam:T.Camera,pose?:BodyPose){
  motion.update(t,pivot,pose,refresh(cam))
 }}
}
