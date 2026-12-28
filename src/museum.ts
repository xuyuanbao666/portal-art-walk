import * as T from 'three'
import {Batch,shadow} from './batch'
import {carveGallery} from './galleryCraft'
import {commission} from './camellia'
import {fanlight,centre} from './fanlight'
import {studioCorner} from './cabinet'

const PI=Math.PI
const sun=`
float band(float d,float b,float a){
 return 1.-smoothstep(b-a,b+a,abs(d));
}
float sun(vec3 p){
 vec2 q=vec2(p.x+.71*p.y,p.z+.391*p.y-p.x*.48);
 float broad=band(mod(q.y+1.9,4.6)-2.3,1.75,.09);
 float mid=band(mod(q.y+1.9,2.3)-1.15,.045,.042);
 float rib=band(mod(q.x+3.18,2.55)-1.275,.069,.052);
 return broad*(1.-.86*mid)*(1.-rib*.93)*band(q.x-3.,6.4,.22);
}
`
// Project only opaque silhouettes below the cornice. The pierced skylight is
// evaluated analytically, so glass never makes the entire gallery go dark.
export function bakeSun(gl:T.WebGLRenderer,s:T.Scene){
  const rt=new T.WebGLRenderTarget(2048,2048,{depthBuffer:false,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
  const original=s.background
  const mask=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying float h;
      void main(){
        vec3 p=(modelMatrix*vec4(position,1.)).xyz;
        h=p.y;
        gl_Position=vec4((p.xz-p.y*vec2(.71,.391))/vec2(8.5,13.5),0.,1.);
      }`,
    fragmentShader:'varying float h;void main(){if(h<.025||h>5.04)discard;gl_FragColor=vec4(0.,0.,0.,1.);}'
  })
  const hide:T.Object3D[]=[]
  s.traverseVisible(o=>{
    if(o instanceof T.Points||o instanceof T.Mesh&&(o.material.transparent||o.material.uniforms?.view||o.material.uniforms?.signZ)){
      hide.push(o);o.visible=false
    }
  })
  s.background=new T.Color(0xffffff);s.overrideMaterial=mask
  const camera=new T.OrthographicCamera(-16,16,16,-16,.02,50)
  camera.position.set(0,20,0);camera.lookAt(0,0,0)
  gl.setRenderTarget(rt);gl.render(s,camera);gl.setRenderTarget(null)
  s.overrideMaterial=null;s.background=original;hide.forEach(o=>o.visible=true);mask.dispose()
  s.userData.reflector.material.uniforms.occluders.value=rt.texture
}
function floor(s:T.Scene,tex:T.Texture){
 const m=new T.ShaderMaterial({
   uniforms:{stone:{value:tex},reflectTex:{value:null},mirror:{value:0},occluders:{value:null}},
   vertexShader:`
     varying vec3 p; varying vec4 screen;
     void main(){
       p=(modelMatrix*vec4(position,1.)).xyz;
       screen=projectionMatrix*viewMatrix*vec4(p,1.);
       gl_Position=screen;
     }`,
   fragmentShader:sun+`
     varying vec3 p;varying vec4 screen;
     uniform sampler2D stone,reflectTex,occluders;
     uniform float mirror;
     float line(float x,float w){float aa=max(fwidth(x)*.65,.0001);return 1.-smoothstep(w-aa,w+aa,abs(x));}
     void main(){
       vec2 xy=p.xz;
       vec2 square=xy/1.32;
       vec2 uv=abs(fract(square+.5)-.5);
       float edge=max(uv.x,uv.y)*1.32;
       vec3 tile=texture2D(stone,xy*.26+.128*floor(square+.5)).rgb;
       vec3 mar=pow(max(tile,vec3(.01)),vec3(1.45))*vec3(.92,.98,1.05);
       vec3 warm=vec3(.66,.39,.144);
       vec3 navy=vec3(.044,.056,.063);
       float spec=.18;
       float r=length(p.xz+vec2(0.,3.35));
       float a=atan(p.z+3.35,p.x);
       float border=abs(abs(p.x)-3.94);
       vec3 col=mar*(1.-.34*line(edge-.66,.0024));
       col=mix(col,navy+mar*.066,max(line(border,.116),line(r-2.51,.084)));
       float trim=max(max(line(border-.134,.013),line(border+.05,.022)),max(line(r-2.623,.009),line(r-2.39,.012)));
       trim=max(trim,line(r-2.88,.008));
       float d=abs(fract(a*15.27887+.5)-.5);
       trim=max(trim,line(r-2.51,.046)*line(d,.052));
       float star=abs(fract(a*2.546479+.5)-.5);
       trim=max(trim,line(r-(1.88-.78*star),.007));
       col=mix(col,warm,trim);
       vec3 view=normalize(cameraPosition-p);
       float pass=textureLod(occluders,xy/vec2(17.,27.)+.5,1.32).r;
       vec3 light=vec3(.42,.455,.535)*(.78+.22*pass)+vec3(1.,.83,.60)*sun(p)*.78*pass;
       light*=.64+.36*smoothstep(0.,2.5,7.6-abs(p.x));
       float falloff=exp(-abs(p.z+3.35)*1.6)*band(p.x,1.64,.5);
       col*=light;
       col+=falloff*vec3(.018,.06,.18);
       vec2 st=screen.xy/screen.w*.5+.5;
       st.y=1.-st.y;
       float fres=pow(1.-abs(view.y),4.);
       vec3 ref=vec3(.51,.57,.65);
       if(mirror>.001){
         vec2 shift=vec2(.0013,.0024)*(1.+tile.g*.65);
         st+=(tile.rg-.63)*.004;
         ref=texture2D(reflectTex,st).rgb*.42;
         ref+=texture2D(reflectTex,st+shift).rgb*.145;
         ref+=texture2D(reflectTex,st-shift).rgb*.145;
         shift.y*=-1.;
         ref+=texture2D(reflectTex,st+shift).rgb*.145;
         ref+=texture2D(reflectTex,st-shift).rgb*.145;
         ref=mix(vec3(.51,.57,.65),ref,mirror);
       }
       col=mix(col,ref,spec+.4*fres);
       gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
     }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(17,27),m);mesh.rotation.x=-PI/2
 s.add(mesh);s.userData.reflector=mesh
}
function ribbon(mat:T.Material,k:number){
  const g=new T.PlaneGeometry(1,1,256,36)
  const pa=g.attributes.position
  for(let i=0;i<pa.count;i++){
    const u=(pa.getX(i)+.5)*PI*2,v=pa.getY(i),twist=1.5*u,rr=.84+.21*Math.cos(u*3)+v*.56*Math.cos(twist)
    const emboss=.009*Math.sin(v*92)*Math.pow(Math.abs(v*2),3)
    pa.setXYZ(i,k*Math.cos(u)*rr*.92,Math.sin(u)*rr*1.37,.29*Math.sin(3*u)+v*.69*Math.sin(twist)+emboss)
  }
  g.computeVertexNormals()
  return new T.Mesh(g,mat)
}
let gallery:Promise<T.Texture[]>|undefined
export function preloadGallery(){
  const loader=new T.TextureLoader()
  return gallery??=Promise.all(['stone',0,1,2,3,4,5,6,7].map(async n=>{
    const t=await loader.loadAsync('./gallery/'+n+'.jpg')
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
  }))
}
export async function museum(s:T.Scene){
  s.userData.walkBounds=[-7.39,7.39,-11.83,11.83]
  const [tex,...art]=await preloadGallery()
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  s.background=new T.Color(0xfbf1dd);s.fog=new T.FogExp2(0xfff2dc,.021)
  floor(s,tex)
  const b=new Batch()
  const polished:T.MeshStandardMaterial[]=s.userData.polished=[]
  const alabaster=(color:number,mult=1)=>{
    const m=new T.MeshStandardMaterial({color,roughness:.55})
    m.onBeforeCompile=sh=>{
      sh.uniforms.stone={value:tex}
      sh.vertexShader='varying vec3 wp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;')
      sh.fragmentShader='varying vec3 wp;uniform sampler2D stone;\n'+sun+sh.fragmentShader.replace('#include <opaque_fragment>',`
        float castLevel=sun(wp);
        vec3 marble=texture2D(stone,vec2(wp.x+wp.z*.82,wp.y-wp.z*.4)/3.).rgb;
        float occlusion=.63+.37*smoothstep(0.,.69,wp.y);
        vec3 ambient=vec3(.48,.51,.59)*(.9+.1*cos(.55*wp.z));
        outgoingLight*=(ambient+vec3(.64,.52,.36)*castLevel)*occlusion*(.57+.66*marble)*${mult.toFixed(2)};
        #include <opaque_fragment>`)
    };m.customProgramCacheKey=()=>'travertine'+mult
    return m
  }
  const white=alabaster(0xf3ebd7,1.03),tan=alabaster(0xc9bdaf),wall=alabaster(0x938c7d)
  const brass=new T.MeshStandardMaterial({color:0xb68039,roughness:.32,metalness:.18})
  const ink=new T.MeshStandardMaterial({color:0x302f2b,metalness:.15})
  const bright=new T.MeshBasicMaterial({color:0xfff8df})
  const blue=new T.MeshBasicMaterial({color:0xc7dce7})
  const gold=new T.MeshBasicMaterial({color:0xffdd9a})
  const glaze=fanlight(b,brass,ink)
  const coords:number[][]=[]
  s.userData.blocks=coords
  const trim=(x:number,z:number,y:number,r:number,h:number,m:T.Material)=>{
    b.put(new T.CylinderGeometry(r,r,h,44),m,x,y,z)
  }
  function column(x:number,z:number){
    const g=new T.CylinderGeometry(.382,.487,6.44,128,4)
    const p=g.attributes.position
    for(let j=0;j<p.count;j++){
      const a=Math.atan2(p.getX(j),p.getZ(j))
      const r=.965+.035*Math.cos(32*a)
      p.setXYZ(j,p.getX(j)*r,p.getY(j),p.getZ(j)*r)
    }
    g.computeVertexNormals()
    b.put(g,white,x,3.75,z)
    for(const a of [0,1]){
      const y=a?7.5:0,sign=a?-1:1
      b.box(white,x,y+sign*.16,z,1.29,.32,1.29)
      b.box(tan,x,y+sign*.35,z,1.21,.07,1.21)
      for(let n=0;n<5;n++)trim(x,z,y+sign*(.405+n*.066),.586-n*.023,.071,n===3?brass:n===1?tan:white)
      for(let n=0;n<2;n++)trim(x,z,y+sign*(.73+n*.069),a?.413:.49,.022,brass)
    }
    shadow(s,x,z,3.8,3.65,.66);coords.push([x,z,.68,.68])
  }
  for(const k of [-1,1]){
    b.box(tan,8.05*k,4,0,.42,8,26)
    for(let j=-3;j<=3;j++){
      const z=j*4
      column(6.42*k,z)
      b.box(white,k*7.76,3.83,z,.38,7.66,.32)
      for(let l=-1;l<=1;l+=2)b.box(brass,7.72*k,3.83,z+l*.256,.056,7.66,.043)
      if(j===3)continue
      const arc=new T.TorusGeometry(1.84,.12,10,40,PI)
      b.put(arc,white,7.71*k,4.74,z+2,0,PI/2)
      b.put(new T.TorusGeometry(1.66,.018,6,40,PI),brass,7.7*k,4.74,z+2,0,PI/2)
      for(let a=0;a<9;a++){
        let dy=Math.cos((a-4)*.244)*1.29,dz=Math.sin((a-4)*.244)*1.29
        b.box(brass,7.69*k,4.74+dy,z+2+dz,.03,.06,.06)
      }
      if(j===0||j===-1)continue
      const image=art[(k===-1?0:4)+[-3,-2,1,2].indexOf(j)]
      const w=2.66,h=w*image.image.height/image.image.width
      const piece=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:image,color:0xfff9ec}))
      piece.position.set(k*7.677,2.78,z+2);piece.rotation.y=-k*PI/2;s.add(piece)
      for(const [d,m] of [[.35,wall],[.29,ink],[.24,brass],[.069,ink],[.043,gold]] as const){
        b.box(m,k*(7.686+d*.45),2.78,z+2,.015,h+d,w+d)
      }
    }
    for(const [y,r,w,d] of [[.19,.38,.39,0],[.4,.04,.52,1],[6.92,.21,.54,0],[7.25,.29,.82,0],[7.52,.1,.94,1],[7.75,.35,1.28,0],[8,.15,1.51,0]]){
      b.box(d?brass:white,(y<1?7.83:6.85)*k,y,0,w+(y<1?.25:1.31),r,25.5)
    }
    b.box(tan,0,5.7,k*12.47,16,11.4,.36)
    for(const side of [-1,1]){
      column(side*3.55,k*11.28)
      b.box(wall,side*4.55,4.39,k*12.18,1.92,8.78,.32)
      b.box(brass,side*4.55,4.17,k*11.96,1.31,8.34,.04)
      b.box(ink,side*4.55,4.17,k*11.92,1.24,8.34,.05)
    }
    glaze(k)
    for(let j=0;j<4;j++)b.put(new T.TorusGeometry(3.35+j*.125,.068,9,68,PI),j===2?brass:white,0,centre,k*11.91)
    for(const side of [-1,1]){
      const x=side*3.94,z=k*6.57
      b.box(wall,x,.64,z,1.19,1.28,1.19);b.box(brass,x,.073,z,1.34,.146,1.34);b.box(white,x,1.28,z,1.27,.1,1.27)
      b.box(brass,x,1,z-k*.61,.36,.12,.02)
      const alloy=new T.MeshStandardMaterial({color:k===-1?0xe4c180:0x84ab9c,side:T.DoubleSide,metalness:.2,roughness:.32})
      polished.push(alloy)
      const statue=ribbon(alloy,side)
      statue.position.set(x,2.69,z);s.add(statue);shadow(s,x,z,3.3,3.3)
      coords.push([x,z,.67,.67])
    }
  }
  // Barrel vault, thin bronze ribs and illuminated skylights
  for(let j=-6;j<=6;j++){
    const z=j*2
    b.put(new T.TorusGeometry(5.84,.082,9,72,PI).scale(1,.67,1),ink,0,8.03,z)
    if(j%2===0)b.put(new T.TorusGeometry(5.69,.05,10,72,PI).scale(1,.67,1),brass,0,8.03,z)
  }
  for(let j=0;j<=26;j++){
    const a=j*PI/26,x=5.83*Math.cos(a),y=8.04+3.9*Math.sin(a)
    b.box(ink,x,y,0,.032,.041,25)
    if(j!==26){
      const a1=a+PI/52
      b.box(j%3?blue:bright,5.91*Math.cos(a1),8.13+3.92*Math.sin(a1),0,.77,.026,25,Math.atan2(-3.92*Math.cos(a1),5.91*Math.sin(a1)))
    }
  }
  // The suspended astrolabe above the first painting
  const rings=new T.Group(),orb=new Batch()
  for(const r of [2.97,3.07,3.35,3.386]){
    orb.put(new T.TorusGeometry(r,r===3.07?.029:.012,8,156),r===3.35?gold:brass)
  }
  for(let j=0;j<120;j++){
    const a=j*PI/60
    orb.box(brass,Math.cos(a)*3.18,Math.sin(a)*3.18,0,j%5===0?.213:.086,.016,.027,a)
    if(j%10===0)orb.bead(gold,Math.cos(a)*3.18,Math.sin(a)*3.18,0,.061)
  }
  orb.flush(rings);rings.position.set(0,5.29,-3.35);rings.rotation.x=PI*.485;s.add(rings)
  for(let k=0;k<6;k++){
    let a=k*PI/3
    b.box(brass,3.31*Math.cos(a),8.61,3.31*Math.sin(a)-3.35,.011,6.63,.011)
  }
  carveGallery(s,b,brass,white,ink,bright)
  const mobile=studioCorner(s,art,brass,ink),finish=commission(s)
  b.flush(s)
  const hemi=new T.HemisphereLight(0xfff8ee,0xe0d4c8,1.52)
  const key=new T.DirectionalLight(0xffefca,2.07);key.position.set(6,9,4)
  const fill=new T.DirectionalLight(0xcbdffa,.82);fill.position.set(-6,2,-3);s.add(hemi,key,fill)
  const dust=new T.BufferGeometry(),particles=new Float32Array(2300*3)
  let seed=14197
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<particles.length;i+=3){particles[i]=random()*15-7.5;particles[i+1]=random()*9;particles[i+2]=random()*24-12}
  dust.setAttribute('position',new T.BufferAttribute(particles,3))
  const motes=new T.Points(dust,new T.PointsMaterial({size:.012,opacity:.53,color:0xffefc3,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
  s.add(motes)
  return (t:number)=>{
    mobile(t);finish(t)
    rings.rotation.z=t*.036
    motes.position.set(Math.sin(t*.18)*.44,Math.sin(t*.23)*.23,Math.cos(t*.144)*.45)
  }
}

