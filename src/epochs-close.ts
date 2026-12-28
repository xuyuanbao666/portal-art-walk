import * as T from 'three'
import type {SetDesign} from './epochs'

const {PI,cos,sin}=Math,tau=2*PI,v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// One articulated shape for all 103 flames; no point light per candle.
// The wick stays fixed while hotter gas drifts into a tapered tongue.
export function flames(d:SetDesign){
 const fire=new T.ShaderMaterial({
   uniforms:{t:d.time},side:T.DoubleSide,
   vertexShader:`
    varying float y; varying float heat; uniform float t;
    void main(){
      vec3 tip=position;
      float seed=dot(instanceMatrix[3].xz,vec2(8.07,6.37));
      float flicker=sin(9.*t+seed)+.61*sin(15.2*t+7.*seed);
      y=.5+.5*tip.y;
      tip.xz*=1.-.59*y;
      tip.y+=y*(.39+.24*flicker);
      tip.x+=y*y*.426*flicker;
      tip.z+=y*y*.21*cos(t*2.8+seed);
      heat=.9+.063*flicker;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(tip,1.);
    }`,
   fragmentShader:`
    varying float y; varying float heat;
    void main(){
      vec3 core=mix(vec3(.49,.25,1.),vec3(1.,.99,.73),smoothstep(0.,.35,y));
      gl_FragColor=vec4(mix(core,vec3(1.,.36,.027),smoothstep(.52,1.,y))*heat,1.);
      #include <colorspace_fragment>
    }`
 })
 return fire
}

export function wind(d:SetDesign){
  const id=d.id
  if(![3,4,7,8,9,10,11].includes(id))return
  const count=({3:142,4:112,7:74,8:432,9:106,10:381,11:196} as Record<number,number>)[id]
  const span=({3:15,4:13,7:11,8:13,9:12,10:14,11:12} as Record<number,number>)[id]
  const mat=new T.ShaderMaterial({
    defines:{EPOCH:id},uniforms:{t:d.time,len:{value:span}},
    transparent:true,side:T.DoubleSide,depthWrite:false,blending:[4,8,9,10].includes(id)?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`
     uniform float t;uniform float len;
     varying vec2 patchUv;varying vec3 pigment;varying float fade;
     void main(){
       float a=float(gl_InstanceID);
       float q=fract(a*.38197),k=fract(a*.644271);
       float theta=a*2.4;
       vec3 mid=instanceMatrix[3].xyz;
       float u=fract(a*.427401+.105*t);
       float w=.57*sin(.84*t+theta);
       float fn=sin(3.14159*u);
       float size=.046;
       float tilt=theta+t;
       vec3 p;
       pigment=instanceColor;
       fade=.9*fn;
       #if EPOCH == 3
         mid.x+=.46*sin(t+2.*theta)+2.38*(u-.5);
         mid.y=.042+5.21*(1.-u);
         mid.z+=1.76*(u-.5)+w;
         size=.039+.07*k;
         tilt+=cos(t*.31)*2.;
         fade=.74*smoothstep(0.,.12,fn);
       #elif EPOCH == 4
         size=.067+.16*k;
         float pulse=.5+.5*sin(theta+t*(.81+k));
         fade=.68*pow(pulse,9.);
         mid.y+=.31*cos(.16*t+theta);
       #elif EPOCH == 7
         size=.086+.104*k;
         mid.x+=.44*sin(.67*t+theta);
         mid.y+=.52*sin(.92*t+theta);
         mid.z+=.91*w;
         tilt+=3.*w;
       #elif EPOCH == 8
         size=.042+.11*k;
         mid.y=.17+.35*k+.27*sin(.67*t+theta);
         mid.x=8.8*(fract(.19*t+q)-.5);
         mid.z+=.31*w;
         fade=.74*sin(3.14159*fract(.19*t+q));
         tilt=.11;
       #elif EPOCH == 9
         size=.14+.12*k;
         tilt=.17*sin(theta+1.2*t);
         fade=pow(.5+.5*cos(a+2.7*t),7.);
       #elif EPOCH == 10
         u=fract(a*.8337+1.4*t);
         mid.y=.02+.123*sin(u*3.14159);
         mid.x+=.12*u*(k-.5);
         size=.014+.072*(1.-u);
         tilt=.42*u;
         fade=.49*pow(1.-u,2.);
       #elif EPOCH == 11
         size=.036+.094*k;
         float rr=1.22+q*5.;
         mid=vec3(cos(theta+.23*t)*rr,.025+.32*fn+1.62*pow(fn,4.),sin(theta+.23*t)*rr*1.29);
         tilt=theta+.23*t;
         fade=.66*fn;
       #endif
       fade*=smoothstep(.64,1.61,distance(cameraPosition,mid));
       vec2 f=uv-.5;
       patchUv=f*2.;
       f=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*f*size;
       vec4 view=viewMatrix*vec4(mid,1.);
       view.xy+=f;
       gl_Position=projectionMatrix*view;
     }`,
    fragmentShader:`
      varying vec2 patchUv;varying vec3 pigment;varying float fade;
      void main(){
       vec2 q=patchUv;
       float a=fade;
       #if EPOCH == 3
        float rib=abs(q.x+.18*q.y*q.y);
        a*=1.-smoothstep(.40,.46,rib+.45*q.y*q.y);
        vec3 col=pigment*(.81+.31*step(.03,q.x)+.26*step(rib,.035));
       #elif EPOCH == 7
        a*=step(q.x+.45*q.y,.45)*step(-q.x+.73*q.y,.47);
        vec3 col=pigment;
       #elif EPOCH == 8 || EPOCH == 11
        a*=1.-smoothstep(.28,.91,abs(q.x)*.85+abs(q.y)*4.9);
        vec3 col=pigment;
       #elif EPOCH == 10
        a*=max(0.,1.-length(q));
        vec3 col=pigment;
       #else
        float diamond=pow(abs(q.x),.5)+pow(abs(q.y),.5);
        a*=1.-smoothstep(.75,1.,diamond);
        vec3 col=pigment;
       #endif
       gl_FragColor=vec4(col,a);
       #include <colorspace_fragment>
      }`
  })
  mat.forceSinglePass=true
  const fragments=new T.InstancedMesh(d.planeG,mat,count)
  const palette:Record<number,number[]>={
    3:[0xd79228,0xdbab46,0xda4227,0xe5b837],4:[0xffde79,0xffedb1,0xffbe7b],
    7:[0xeec067,0xaa4523,0xf2d0af,0x506d70],8:[0xffdf8d,0xffefbd,0xffd788],
    9:[0xfffdb4,0xffbed3,0xbfffff],10:[0x26b7ff,0x8afaff,0xda71ff],
    11:[0x1e6562,0xb45124,0x512c27,0x152a47]
  }
  const transform=new T.Matrix4()
  for(let j=0;j<count;j++){
     let x=(d.rnd()-.5)*10,y=d.rnd()*4+.42,z=(d.rnd()-.5)*span*1.64
     if(id===9||id===4)x=(3.1+d.rnd()*2.15)*(x<0?-1:1)
     if(id===9)y=1.3+d.rnd()*3.1
     if(id===7&&Math.abs(x)<1.4)x*=3.8
     fragments.setMatrixAt(j,transform.makeTranslation(x,y,z))
     fragments.setColorAt(j,new T.Color(d.pick(palette[id])))
  }
  fragments.frustumCulled=false
  d.s.add(fragments)
}

export function terraces(d:SetDesign){
 // Introduce a cool edge to the light-washed portico. The shadows are in
 // masonry space, so oblique views and the side entrance show the same image.
 const bronze=0x90592e
 const foliage=new T.MeshLambertMaterial({side:T.DoubleSide})
 foliage.onBeforeCompile=s=>{
    s.uniforms.t=d.time
    s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       vec3 transformed=position;
       float phase=dot(instanceMatrix[3].xyz,vec3(.26,2.15,.43));
       transformed.z+=.25*uv.y*sin(t*1.87+phase);
       transformed.x+=.026*uv.y*sin(t*1.21+phase);
    `)
 }
 const leaf=new T.CircleGeometry(.5,5)
 const leaves=[0x738335,0x34432a,0x536725,0xa98b36,0x617c47]
 for(let sign of [-1,1])for(let k=-3;k<=3;k++){
    if((sign+k)%3===0)continue
    const z=k*4,y=5.9,x=6.14*sign
    for(let u=0;u<16;u++){
       const off=3.7*(d.rnd()-.5)
       const height=.21+Math.pow(d.rnd(),2)*1.38
       for(let j=0;j<13;j++){
         const q=j/12,p=x-sign*(.081+.15*cos(PI*q)+.061*d.rnd())
         const w=z+off+.12*sin(5*q+k)
         const size=.114+.102*d.rnd()
         d.add(leaf,d.pick(leaves),p,y-height*q,w,size,.19,.114,.41,-sign*1.18,1.1*sin(j*3.318),foliage)
         if(j===9&&u%3===0)d.add(d.icoG,d.pick([0xde5039,0xf9c583]),p-sign*.047,y-height*q,w,.091,.079,.078)
       }
    }
    for(let i of [-1,1])d.box(bronze,x,5.97,z+i*.93,.388,.083,1.86)
 }
}

