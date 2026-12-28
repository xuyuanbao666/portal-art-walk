// Each epoch is a small stage set built at load time. Static repeated pieces are
// batched by geometry & surface, moving pieces alone need per-frame updates.
import * as T from 'three'
import {wind,flames,terraces} from './epochs-close'
import {flock,sundial,koi} from './epochs-kinetic'
import {bubbles,smile,stillLife} from './epochs-collage'
import {loggia,roseWindow} from './epochs-lantern'
import {bake,shadowCode,vellum} from './epochs-depth'
import {horology,epilogue} from './epochs-orbits'
import {collage,posters} from './epochs-print'
import {shops} from './epochs-alley'
import {duomo,regalia,velvet as weave,tapestry} from './epochs-atelier'
import {fresco,theatre,cityDetail} from './epochs-details'

type V = T.Vector3
type C = T.ColorRepresentation
type Tick = (time:number, camera:T.Camera)=>void
type G = T.BufferGeometry
const v = (x = 0,y = 0,z = 0)=>new T.Vector3(x,y,z)
const {PI, sin, cos, max, abs, pow} = Math
const tau=2*PI, up=v(0,1,0)
const noise = `
float hash(vec2 p) {
 vec3 p3 = fract(vec3(p.xyx) * .1031);
 p3 += dot(p3, p3.yzx + 33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float n(vec2 p) {
 vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){return .53*n(p)+.27*n(2.11*p)+.13*n(4.3*p)+.07*n(9.1*p);}
float grid(vec2 p,float sz){
 vec2 d = abs(fract(p+.5)-.5);
 vec2 a = smoothstep(vec2(sz),vec2(sz)+fwidth(p),d);
 return 1.-min(a.x,a.y);
}
`
const paper = `

float grain = fract(52.982*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
outgoingLight *= .96+.08*grain;
`

// Reusable profile pieces with arbitrary transforms and per-instance color
export class SetDesign {
  time={value:0}
  ground?:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  animate:Tick[]=[]
  seed:number
  rnd=()=>{this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
  pick=<A>(a:A[])=>a[Math.floor(this.rnd()*a.length)]
  plain=new T.MeshPhongMaterial({shininess:10,specular:0x151215})
  brass=new T.MeshPhongMaterial({shininess:26,specular:0xffde8b,emissive:0x2f1803})
  flat=new T.MeshBasicMaterial()
  boxG=new T.BoxGeometry()
  ballG=new T.SphereGeometry(1,16,12)
  dotG=new T.SphereGeometry(1,8,6)
  cylG=new T.CylinderGeometry(1,1,1,16)
  rodG=new T.CylinderGeometry(1,1,1,5,1,true)
  fineG=new T.CylinderGeometry(1,1,1,8)
  torG=new T.TorusGeometry(1,.023,4,42)
  icoG=new T.IcosahedronGeometry(1,0)
  planeG=new T.PlaneGeometry()
  private batch=new Map<string,{g:G,m:T.Material,mat:T.Matrix4[],col:C[]}>()
  private tr=new T.Object3D()
  private printed=new WeakMap<T.Material,{index:number,surface:T.MeshBasicMaterial}>()
  // Signs and shop prints use the same geometry. Fold identical-size canvases
  // into one padded texture, and pass the cell through the instance color.
  atlas(sheets:T.MeshBasicMaterial[],columns:number){
    const first=sheets[0].map!.image as HTMLCanvasElement,rows=Math.ceil(sheets.length/columns)
    const w=first.width+8,h=first.height+8
    const sheet=this.paint(columns*w,rows*h,b=>{
      sheets.forEach((m,i)=>{
        let x=i%columns*w,y=Math.floor(i/columns)*h
        b.drawImage(m.map!.image as HTMLCanvasElement,x,y,w,h)
        b.drawImage(m.map!.image as HTMLCanvasElement,x+4,y+4)
      })
    })
    const surface=new T.MeshBasicMaterial({map:sheet,side:sheets[0].side})
    const dims='vec2('+columns+'.0,'+rows+'.0)'
    surface.customProgramCacheKey=()=>'prints-'+dims+w+'-'+h
    surface.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec2 cell = vec2(mod(instanceColor.r,${columns}.0),floor(instanceColor.r/${columns}.0));
        vec2 edge = 4. / vec2(${w}.0,${h}.0);
        vMapUv=(edge+vMapUv*(1.-2.*edge)+vec2(cell.x,${rows-1}.0-cell.y))/${dims};
      `).replace('#include <color_vertex>','#include <color_vertex>\n vColor.r=1.;')
    }
    sheets.forEach((m,index)=>this.printed.set(m,{index,surface}))
  }
  private stack=new T.Matrix4()
  constructor(public s:T.Scene, public id:number){
    this.seed=3315+id
    if(id===9){
      this.plain.specular.set(0)
      this.plain.onBeforeCompile=sh=>{
        sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>', `
          vec2 st = mod(mat2(.8,.6,-.6,.8)*gl_FragCoord.xy,5.)/5.-.5;
          float g = smoothstep(.21,.36,length(st));
          float f = dot(normalize(normal),normalize(vec3(-1.,1.,.1)));
          outgoingLight = diffuseColor.rgb*mix(.32+.50*g,1.,step(.32,f));
          #include <opaque_fragment>`)
      }
    } else if(id!==10) {
      this.plain.onBeforeCompile=sh=>{
        sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>', paper+'\n#include <opaque_fragment>')
      }
    }
  }
  light(sky:C, ground:C, ambient:number, sun:C, power:number, vec:V, fog:C, density:number){
    this.s.background=new T.Color(fog)
    this.s.fog=new T.FogExp2(fog,density)
    const dl=new T.DirectionalLight(sun,power)
    dl.position.copy(vec)
    this.s.add(dl,new T.HemisphereLight(sky,ground,ambient))
  }
  point(x:number,y:number,z:number,color:C,power:number,range:number){
    let p=new T.PointLight(color,power,range,1.7)
    p.position.set(x,y,z)
    this.s.add(p)
    return p
  }
  local(p:V,ang:number,fn:()=>void,rx=0,rz=0,scale=1){
    const base=this.stack
    const rot=new T.Quaternion().setFromEuler(new T.Euler(rx,ang,rz,'YXZ'))
    this.stack=base.clone().multiply(new T.Matrix4().compose(p,rot,v(scale,scale,scale)))
    fn()
    this.stack=base
  }
  add(g:G,c:C,x:number,y:number,z:number,w=1,h=1,d=1,rx=0,ry=0,rz=0,m:T.Material=this.plain,q?:T.Quaternion){
    this.tr.position.set(x,y,z)
    if(q)this.tr.quaternion.copy(q)
    else this.tr.rotation.set(rx,ry,rz,'YXZ')
    this.tr.scale.set(w,h,d)
    this.tr.updateMatrix()
    const plate=this.printed.get(m)
    if(plate){m=plate.surface;c=new T.Color(plate.index,1,1)}
    const key=g.id+'-'+m.uuid
    if(!this.batch.has(key)) this.batch.set(key,{g,m,mat:[],col:[]})
    const sub=this.batch.get(key)!
    sub.mat.push(this.tr.matrix.clone().premultiply(this.stack))
    sub.col.push(c)
  }
  box(c:C,x:number,y:number,z:number,w:number,h:number,d:number,m?:T.Material,rx=0,ry=0,rz=0){
    this.add(this.boxG,c,x,y,z,w,h,d,rx,ry,rz,m)
  }
  ball(c:C,x:number,y:number,z:number,a:number,b=a,f=a,m?:T.Material){
    this.add(max(a,b,f)<.185?this.dotG:this.ballG,c,x,y,z,a,b,f,0,0,0,m)
  }
  cyl(c:C,x:number,y:number,z:number,r:number,h:number,m?:T.Material){
    this.add(r<.115?this.fineG:this.cylG,c,x,y,z,r,h,r,0,0,0,m)
  }
  beam(c:C,p:V,q:V,r:number,m?:T.Material,box=false){
    const axis=q.clone().sub(p)
    this.add(box?this.boxG:this.rodG,c,(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2,r,axis.length(),r,0,0,0,m,new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
  }
  path(c:C,points:V[],r:number,m?:T.Material){
    for(let i=1;i<points.length;i++)this.beam(c,points[i-1],points[i],r,m)
  }
  finish(root:T.Object3D=this.s){
    for(const {g,m,mat,col} of this.batch.values()){
      const mesh=new T.InstancedMesh(g,m,mat.length)
      for(let a=0;a<mat.length;a++){
        mesh.setMatrixAt(a,mat[a])
        mesh.setColorAt(a,new T.Color(col[a]))
      }
      mesh.computeBoundingSphere()
      mesh.matrixAutoUpdate=false
      if(root===this.s)mesh.matrixWorldAutoUpdate=false
      root.add(mesh)
    }
    this.batch.clear()
  }
  paint(w:number,h:number,fn:(ctx:CanvasRenderingContext2D)=>void){
    const a=document.createElement('canvas')
    a.width=w;a.height=h
    fn(a.getContext('2d')!)
    const map=new T.CanvasTexture(a)
    map.colorSpace=T.SRGBColorSpace; map.anisotropy=4
    return map
  }
  // Share a single halo texture among all glow and contact-shadow decals.
  private glow?:T.MeshBasicMaterial
  private dark?:T.MeshBasicMaterial
  soft(c:C,x:number,y:number,z:number,w:number,h:number,shadow=false,angle=0){
    if(!this.glow){
      const map=this.paint(128,128,b=>{
        let g=b.createRadialGradient(64,64,0,64,64,64)
        ;[1,.63,.40,.24,.135,.076,.039,.017,.005,0].forEach((a,i)=>g.addColorStop(i/9,'rgba(255,255,255,'+a+')'))
        b.fillStyle=g;b.fillRect(0,0,128,128)
      })
      this.glow=new T.MeshBasicMaterial({map,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.64,side:T.DoubleSide})
      this.dark=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.92,side:T.DoubleSide})
    }
    this.add(this.planeG,c,x,y,z,w,h,1,shadow?-PI/2:0,angle,0,shadow?this.dark:this.glow)
  }
  shader(code:string,sky=false,geom?:G){
    const sh=new T.ShaderMaterial({
      uniforms:{t:this.time,reflectTex:{value:null},mirror:{value:0}},
      vertexShader:`
      varying vec3 wp;
      varying vec4 clip;
      void main(){wp=(modelMatrix * vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); clip=gl_Position;
      }`,
      fragmentShader:`
      varying vec3 wp;
      uniform float t;
      varying vec4 clip;
      uniform float mirror;
      uniform sampler2D reflectTex;
      uniform sampler2D rug;
      uniform sampler2D groundMask;
      ${noise}
      void main(){
       vec3 rd = normalize(wp-cameraPosition);
       vec2 p = wp.xz;
       vec3 col=vec3(0.);
       ${code}
       ${sky?"":shadowCode}
       gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
      }`,
      side:sky?T.BackSide:T.DoubleSide,depthWrite:!sky
    })
    const o=new T.Mesh(geom??(sky?new T.SphereGeometry(150,32,18):new T.PlaneGeometry(160,160).rotateX(-PI/2)),sh)
    this.s.add(o)
    if(!sky)this.ground=o
    return o
  }
  dust(amount:number,col:C,y0:number,h:number,drift=.065,size=.025){
    const pos=new Float32Array(amount*3)
    for(let i=0;i<amount;i++)pos.set([this.rnd()*16-8,this.rnd()*h+y0,this.rnd()*26-13],i*3)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    const m=new T.PointsMaterial({color:col,size,transparent:true,opacity:.65,blending:T.AdditiveBlending,depthWrite:false})
    const cloud=new T.Points(g,m)
    this.s.add(cloud)
    this.animate.push(t=>{
      cloud.position.set(sin(.3*t)*.5, sin(t*drift)*.54,.31*cos(.4*t))
      cloud.rotation.y=drift*t
    })
  }
}

const arc=(x:number,y:number,z:number,r:number,a=0,b=PI,n=32)=>Array.from({length:n+1},(_,j)=>{
  const th=a+(b-a)*j/n
  return v(x+r*cos(th),y+r*sin(th),z)
})

function paving(d:SetDesign,palace=false){
  const ground=d.shader(`
    vec2 pos=p;
    float stone=fbm(p*3.);
    float vein=smoothstep(.83,1.,sin(6.*stone+5.*p.x-p.y+n(23.*p)*.62));
    float glow = 0.;
    vec2 q=mat2(.7071,.7071,-.7071,.7071)*p;
    ${palace?`
    vec2 tile=q*1.1;
    col = mix(vec3(.037,.015,.022),vec3(.32,.175,.096),mod(floor(tile.x)+floor(tile.y),2.));
    col*= (.77+.37*stone+.12*vein)*(1.-.50*grid(tile,.004));
    float arch=abs(sin(p.y*.74+p.x*.02));
    col+=vec3(1.,.49,.18)*pow(arch,24.)*.044*abs(p.x);
    float x=abs(p.x-1.);
    if(x<2.95){
     vec2 uv=vec2((p.x-1.)/5.9+.5,p.y/5.9);
     col=texture2D(rug,uv).rgb*(.82+.51*n(p*18.)+.28*stone)*vec3(1.,.81,.71);
     col*=.86+.14*cos(70.*x)*exp(-length(wp-cameraPosition)*.2);
    }
    glow=.8*exp(-.7*abs(p.x+3.5))+.4*exp(-.66*abs(p.x-3.5));
    col+= vec3(.20,.075,.019)*glow*(.65+.45*sin(1.4*p.y));
    col*=.42+.52*smoothstep(.1,6.,7.-abs(p.x));
    vec2 gobo=vec2(p.x,(p.y-6.1)*.62);
    float radius=length(gobo);
    float spokes=pow(abs(sin(8.*atan(gobo.y,gobo.x))),.66);
    float stained=exp(-.21*radius*radius)*spokes*(.65+.33*sin(11.*radius))*smoothstep(.1,.58,radius);
    col+=mix(vec3(.012,.076,.22),vec3(.27,.044,.027),.5+.5*sin(radius*5.7))*stained;
    float candleBounce=exp(-2.8*abs(abs(p.x)-4.93))*pow(abs(sin(p.y*.6283)),17.);
    col+=vec3(.39,.142,.023)*candleBounce;
    `:`
    vec2 tile=q*.95;
    col = mix(vec3(.58,.421,.285),vec3(.95,.77,.52),.25+hash(floor(tile))*.55);
    col*=.80+.34*stone+.115*vein;
    if(abs(mod(p.x+4.5,9.)-4.5)>4.22 || abs(mod(p.y+5.,10.)-5.)>4.88)
      col=vec3(.265,.137,.079)*(.75+.64*stone);
    col*= 1.-.44*grid(tile,.006);
    float wave = sin(p.y*.965+p.x*.7);
    float treeShade=fbm(p*1.67+vec2(.014*t,.08*sin(.76*t)));
    float shade=smoothstep(-.08,.18,p.x+2.6+max(0.,wave)*.82+.21*p.y-.18*stone);
    shade*=mix(.66+.43*treeShade,1.,smoothstep(1.1,4.,5.41-abs(p.x)));
    shade*=smoothstep(.1,.76,6.3-abs(p.x));
    float projected=abs(mod(p.y-.44*p.x,4.)-2.);
    shade*=.55+.45*smoothstep(.19,.33,projected);
    if(abs(p.x)>6.4){shade+=.12*(1.-smoothstep(6.4,10.,abs(p.x)));}
    col*=mix(vec3(.33,.42,.60),vec3(1.15,1.02,.87),shade);
    `}
    col*=.96+.08*hash(floor(p*320.));
    col=mix(col,${palace?'vec3(.023,.006,.004)':'vec3(.9,.68,.45)'},smoothstep(12.,43.,length(p)));
  `)
  if(palace)ground.material.uniforms.rug={value:tapestry(d)}
}


function italian(d:SetDesign){
 d.light(0xe2ebff,0xc7af93,1.13,0xffebc2,2.56,v(6,8,-3),0xffdeb1,.019)
 paving(d)
 d.shader(`
  vec2 uv=rd.xz/max(.042,rd.y+.13);
  float cl=fbm(uv*1.8+t*.009)+.17*(fbm(uv*4.2-t*.016)-.5);
  float sun=max(0.,dot(rd,normalize(vec3(.5,.36,-1.))));
  col=mix(vec3(1.,.77,.476),vec3(.038,.286,.629),smoothstep(.002,.46,rd.y));
  col+=vec3(1.,.835,.64)*smoothstep(.51,.71,cl)*.71;
  col+=vec3(1.,.79,.44)*( .31*pow(sun,18.)+.72*pow(sun,95.)+3.*pow(sun,1050.));
 `,true)
 const trim=0xf7d49d, clay=0xa44527, dark=0x37242a
 const rect=new T.CylinderGeometry(1,1,1,8)
 // Tuscan palazzi
 for(let k=0;k<44;k++){
   let a=tau*k/44,rad=21+d.rnd()*11,w=4.3+d.rnd()*3,h=4+d.rnd()*6
   if(cos(a)>.8)h*=.64
   d.local(v(rad*sin(a),0,-rad*cos(a)),-a,()=>{
      d.box(d.pick([0xd48956,0xca6542,0xedbe83,0xe2ad68,0xd1b496]),0,h/2,0,w,h,4)
      d.box(clay,0,h+.03,0,w+.48,.19,4.56)
      d.box(trim,0,h-.2,0,w+.24,.18,4.32)
      for(let b=-1;b<=1;b++)for(let y=h-1.5;y>.5;y-=2.25){
        let x=b*w*.3
        d.box(dark,x,y,2.01,.57,1.23,.04)
        d.box(trim,x,y-.66,2.08,.9,.096,.26)
        d.box(0x335050,x+.47,y,2.06,.22,1.14,.07)
        d.box(0x335050,x-.47,y,2.06,.22,1.14,.07)
      }
   })
 }
 // Duomo with lantern and fluted ribs
 d.local(v(-3.4,0,-25),0,()=>{
    const verde=0x43575a
    d.add(rect,0xe5d3ac,0,4,0,6.9,8,6.9)
    d.add(rect,trim,0,8.84,0,5.43,2.4,5.43)
    for(let j=0;j<8;j++){
      const a=tau*j/8
      d.local(v(),a+PI/8,()=>{
        for(let k=-1;k<=1;k++){
          d.box(verde,k*1.59,4,6.39,1.38,7.96,.13)
          d.box(trim,k*1.59,4,6.48,1.19,7.96,.12)
          d.box(dark,k*1.59,5.47,6.57,.49,2,.08)
        }
        for(let h=1;h<8;h+=1.4)d.box(verde,0,h,6.66,5.28,.095,.08)
        d.ball(verde,0,9,5.04,.68,.68,.09)
        d.ball(dark,0,9,5.09,.52,.52,.1)
      })
    }
    for(let j=0;j<=4;j++)d.add(rect,j%2?verde:trim,0,7.58+.13*j,0,7.13,.14,7.13)
    d.add(rect,verde,0,10,0,5.65,.32,5.65)
    let r=5.54
    const profile=[new T.Vector2(r,10.15)]
    for(let j=0;j<19;j++){
      let t=(j+1)/19,h=10.15+.342*j
      let r2=5.55-4.68*pow(t,1.98)
      profile.push(new T.Vector2(r2,h+.342))
      for(let f=0;f<8;f++){
        let a=f*tau/8
        d.beam(trim,v(sin(a)*r,h,cos(a)*r),v(sin(a)*r2,h+.36,cos(a)*r2),.105)
      }
      r=r2
    }
    d.add(new T.LatheGeometry(profile,8),0xc85232,0,0,0)
    d.cyl(0xf9cd8e,0,17.47,0,.81,1.9)
    d.cyl(trim,0,18.4,0,1,.32)
    d.add(new T.ConeGeometry(.91,1.3,8),0xac8451,0,19,0)
    d.ball(0xffcd4b,0,19.74,0,.27,.27,.27,d.brass)
    d.cyl(dark,0,20,0,.045,1.3)
    d.box(dark,0,20.31,0,.65,.08,.08)
 })
 for(const x of [-11.1,9.75]){
   d.local(v(x,0,x<0?-22:21),0,()=>{
     d.box(trim,0,7.2,0,3.6,14.4,3.6)
     for(let k=0;k<4;k++)d.local(v(),k*PI/2,()=>{
       for(let u=0;u<5;u++){
         let y=2.8+2.46*u
         d.box(0x52655c,0,y+.91,1.83,3.7,.086,.12)
         d.box(trim,0,y+1.1,1.86,3.85,.17,.25)
         for(let j=-1;j<=1;j++){
           d.box(dark,j*.9,y,1.82,.62,1.38,.09)
           d.ball(dark,j*.9,y+.69,1.82,.31,.31,.042)
         }
       }
     })
     d.box(0x736054,0,14.46,0,4.1,.23,4.1)
     d.add(new T.ConeGeometry(2.91,3,4),clay,0,16,0,1,1,1,0,PI/4)
   })
 }
 // Two receding vaulted colonnades, warm limestone, layered mouldings
 const archShape=new T.Shape()
 archShape.moveTo(-2,0);archShape.lineTo(-2,2.46);archShape.lineTo(2,2.46);archShape.lineTo(2,0)
 archShape.absarc(0,0,1.79,0,PI,false)
 const arch=new T.ExtrudeGeometry(archShape,{depth:.75,bevelEnabled:false})
 for(let side of [-1,1])d.local(v(side*6.25,0,0),-PI/2*side,()=>{
   d.box(0xc88d53,0,4,-4.4,31,8,.29)
   for(let i=-3;i<=3;i++){
     let x=i*4
     d.add(arch,0xf0cd93,x,3.54,-.62)
     d.path(trim,arc(x,3.54,.135,1.86),.088)
     for(let k=0;k<=16;k++){
       let a=PI*k/16
       d.box(0xe1b579,x+2*cos(a),3.54+2*sin(a),.123,.33,.041,.057,undefined,0,0,a)
     }
     d.box(0xdba969,x,6.86,-.24,4,1.76,.75)
     d.box(trim,x,6,.01,4,.22,.94)
     d.box(0xca6b42,x,7.8,.01,4,.17,1.56)
     for(let w of [-.84,.84]){
      d.box(dark,x+w,6.86,.18,.68,1.21,.09)
      d.box(trim,x+w,6.24,.22,.93,.12,.22)
     }
     const cx=x-2
     d.cyl(trim,cx,1.9,-.18,.235,3.3)
     d.box(0xb6906d,cx,.28,-.18,.83,.56,.83)
     d.box(trim,cx,.54,-.18,.86,.11,.86)
     d.box(trim,cx,3.51,-.18,.87,.24,.87)
     for(let h of [.64,.71,3.1,3.22,3.34])d.cyl(trim,cx,h,-.18,.31+.046*sin(h*26),.13)
     d.soft(0x201018,cx,.006,-.18,3.66,3.45,true)
   }
 })
 for(let side of [-1,1]){
   for(let z of [-10.1,9.21]){
    for(let k=0;k<=11;k++){
      let x=side*(1+k*.38)
      d.cyl(trim,x,.5,z,.065,.89)
      d.ball(0xddbb8e,x,.46,z,.105,.18,.105)
    }
    for(let y of [.14,1])d.box(trim,side*3.12,y,z,4.69,.21,.49)
   }
   for(let z of [-8.7,-3.5,3.5,8.7]){
    let x=side*5.43
    d.cyl(clay,x,.44,z,.54,.95)
    d.cyl(trim,x,.84,z,.61,.13)
    d.soft(0x251e1c,x,.006,z,3.88,3.28,true)
    for(let k=0;k<65;k++){
      let t=d.rnd(),a=k*3.84,r=.33*(1-t)
      d.add(d.icoG,d.pick([0x556e3f,0x243d33,0x778049]),x+r*cos(a),1+t*2.81,z+r*sin(a),.3*(1-t)+.092,.38,.3*(1-t)+.11,0,a)
    }
   }
 }
 const birds=new T.Group()
 d.finish()
 for(let j=0;j<14;j++){
   let x=d.rnd()*7-3,y=d.rnd()*1.6,z=d.rnd()*3
   for(let k of [-1,1])d.path(0x473226,[v(x,y,z),v(x+.16*k,y+.08,z),v(x+.28*k,y+.04,z-.06)],.018,d.flat)
 }
 d.finish(birds);d.s.add(birds)
 d.animate.push(t=>birds.position.set(18*sin(.146*t),6+.7*sin(.7*t),-14+4*sin(.27*t)))
 d.dust(375,0xffdb94,.1,5)
}



export async function epochs(i:number,s:T.Scene):Promise<Tick> {
 const d=new SetDesign(s,i)
 if(i===3){ italian(d); fresco(d);duomo(d);loggia(d);terraces(d) }
 if(i===4){ palace(d); theatre(d);regalia(d);roseWindow(d) }
 if(i===7){cubism(d);collage(d);stillLife(d)}
 if(i===8){surreal(d);horology(d);sundial(d)}
 if(i===9){pop(d);posters(d);smile(d);bubbles(d)}
 if(i===10){ neon(d); cityDetail(d);shops(d);koi(d) }
 if(i===11){finale(d);epilogue(d);flock(d)}
 d.finish()
 if(d.ground)bake(d,d.ground)
 wind(d)
 return (t,cam)=>{
   d.time.value=t
   for(const tick of d.animate) tick(t,cam)
 }
}


function palace(d:SetDesign){
 const gold=0xe8a848, bronze=0x71402b, silk=0x951221, drk=0x270e15, candle=0xffce70, lit=d.flat, g=d.brass
 d.light(0xffd597,0x59222a,.64,0xffdfa2,1.49,v(-5,5,4),0x391010,.042)
 paving(d,true)
 const p=d.point(.2,3,-1.5,candle,21,9)
 d.point(-4,4,-7,0xff8c39,53,10)
 d.point(4,3,6,0xffa341,32,11)
 d.animate.push(t=>p.intensity=22+.77*sin(t*13)+.5*sin(7*t))
 const flame=flames(d)
 const fire=(x:number,y:number,z:number,r=.12)=>{
   d.add(d.dotG,0xfff3c5,x,y,z,r*.65,r,r*.65,0,0,0,flame)
   d.soft(candle,x,y,z+.018,10*r,10*r)
   d.cyl(0xffe4bd,x,y-2*r,z,r*.41,2.65*r)
   d.cyl(gold,x,y-3.4*r,z,r*1.18,r*.51,g)
 }
 // Construct a pleated drape that gathers at waist height
 const pleat=new T.PlaneGeometry(1,1,56,17)
 const pos=pleat.getAttribute('position')
 for(let j=0;j<pos.count;j++){
    const a=pos.getX(j)+.5,t=pos.getY(j)+.5
    const pull=Math.exp(-31*(t-.32)**2)
    pos.setXYZ(j,a*(1.-.65*pull)-.32*pull,t+.023*sin(a*22)*(1.-t),.54*sin(34*a+1.2*t)+.18*cos(63*a)+.42*sin(6*t))
 }
 pleat.computeVertexNormals()
 const velvet=weave(d)
 const gild=(x:number,y:number,z:number,r:number)=>{
   for(let j=0;j<10;j++){
      let a=tau*j/10
      d.add(d.icoG,gold,x+r*cos(a),y+r*sin(a),z,r*.69,r*.29,r*.27,0,0,a,g)
   }
   d.add(d.dotG,bronze,x,y,z+.04,r*.67,r*.67,r*.35,0,0,0,g)
 }
 for(let side of [-1,1]){
   d.local(v(6.5*side,0,0),-PI/2*side,()=>{
     d.box(drk,0,5,-1,27,10,.4)
     for(let k=-2;k<=2;k++){
      let x=k*4.98
      d.box(0x60201b,x,4.55,-.6,4.37,8.2,.51)
      d.box(0x311727,x,4.55,-.31,3.82,7.72,.19)
      d.path(gold,arc(x,5.2,-.09,1.76),.093,g)
      d.path(bronze,arc(x,5.2,0,1.61),.042,g)
      d.box(0x371b18,x,3.2,-.11,3.26,4.13,.14)
      d.add(d.torG,gold,x,4.33,.06,1.27,2.13,2,0,0,0,g)
      for(let j=0;j<18;j++){
        let a=j*tau/18
        d.beam(gold,v(x,4,.09),v(x+cos(a),4+1.65*sin(a),.09),.018,g)
      }
      d.ball(0xda6522,x,4,.16,.71,.71,.12,g)
      gild(x,6.97,.08,.26)
      for(let w of [-1,1]){
        d.box(gold,x+1.74*w,3.2,.05,.091,4.1,.12,g)
        d.add(pleat,silk,x-1.9*w,0,.31,1.31,7.6,.24,0,w===1?0:PI,0,velvet)
      }
      for(let h of [.15,.9,1.12,7.29,7.61,8.15,8.5]){
        d.box(gold,x,h,.37,5,.131,.22,g)
      }
      const j=x-2.47
      d.cyl(0xda9363,j,4,.46,.345,7.08)
      for(let b=0;b<12;b++){
        let a=tau*b/12
        d.cyl(gold,j+.34*sin(a),4,.46+.34*cos(a),.035,6.24,g)
      }
      for(let h of [.21,.41,.72,.91,1.09,6.92,7.13,7.27,7.61]){
        d.cyl(gold,j,h,.46,.455+.1*cos(15*h),.17,g)
      }
      d.box(bronze,j,.38,.46,1.05,.76,1.05)
      d.box(bronze,j,7.6,.46,1.2,.45,1.2)
      gild(j,7.34,.94,.29)
      d.soft(0x100007,j,.004,.49,4.7,5.4,true)
     }
   })
   // Pipe organ framed with a proscenium arch, inlaid doors and gold pipes
   d.local(v(0,0,-side*12.6),side===1?0:PI,()=>{
     d.box(0x410d19,0,5,-1,14,10,1.4)
     d.box(0x231016,0,3,-.15,7.4,6,.3)
     if(side===1)for(let k=-25;k<=25;k++){
       let x=k*.14,h=1.99+2.3*(1+cos(x*3.4))*.52+.8*cos(x*1.74)
       d.cyl(0xf3be6b,x,1.64+h/2,0,.062,h,g)
       d.cyl(drk,x,2.18,.003,.068,.16)
       d.cyl(gold,x,1.7+h,.01,.081,.1,g)
     }
     for(let h of [.69,1.2,1.4,1.55])d.box(gold,0,h,.4,8,.1,.42,g)
     for(let x of [-4.27,4.27]){
       d.cyl(gold,x,2.41,.2,.36,4.91,g)
       d.add(pleat,silk,x,0,.62,1.92,8.38,.5,0,x<0?PI:0,0,velvet)
       for(let b=0;b<6;b++)gild(x,b*.78+.52,.66,.18)
     }
     for(let r of [3.97,4.27,4.51]) d.path(gold,arc(0,4.4,.31,r),.1,g)
     for(let k=0;k<19;k++){
       let a=PI*k/18
       gild(4.25*cos(a),4.4+4.25*sin(a),.39,.174)
     }
     gild(0,7,.19,.54)
     for(let k=0;k<5;k++)d.box(0x4a2021,0,.15*k,.6-.23*k,9,.28,1.8)
   })
   for(let z of [-7.6,-2.5,2.5,7.6]){
      const x=4.98*side
      d.cyl(gold,x,1.03,z,.066,1.9,g)
      d.cyl(gold,x,.099,z,.34,.19,g)
      d.soft(0x0d0101,x,.007,z,4,3,true)
      for(let k=-2;k<=2;k++){
        let r=.24*k
        d.beam(gold,v(x,1.21,z),v(x+r,1.78-.18*abs(r),z+r*.63),.035,g)
        fire(x+r,2.3-.31*abs(k),z+r*.63,.131)
      }
      d.soft(0xe35713,x,2,z-.17,5,5)
   }
 }
 d.box(0x30170f,0,9.4,0,16,.38,27)
 for(let j=-6;j<=6;j++)d.box(gold,0,9.11,j*2,14,.19,.14,g)
 for(let j=-3;j<=3;j++)d.box(gold,j*2,9.1,0,.13,.16,26,g)
 // Tiered brass & crystal chandeliers
 for(let z of [-6.7,.6,7.9]){
   d.cyl(gold,0,7,z,.052,4.57,g)
   for(let j=0;j<3;j++){
     const y=4.1+j*.84,r=1.18-j*.28
     d.add(d.torG,gold,0,y,z,r,r,2,PI/2,0,0,g)
     d.ball(gold,0,y,z,.29,.57,.29,g)
     for(let k=0;k<14;k++){
       const a=k*tau/14,x=cos(a),w=sin(a)
       d.beam(gold,v(0,y-.4,z),v(x*r,y,z+w*r),.024,g)
       d.beam(gold,v(0,y+1.2,z),v(x*r,y,z+w*r),.019,g)
       if(k%2===0)fire(x*r,y+.38,z+w*r,.104)
       for(let t=0;t<5;t++){
         let b=a+t*tau/70
         if(t===0)d.add(d.icoG,0xffde9d,x*r,y-.18,z+w*r,.065,.22,.065,0,b,0,g)
         d.add(d.icoG,0xffc073,r*cos(b),y-.061-.21*sin(PI*t/5),z+r*sin(b),.041,.061,.041,0,0,0,lit)
       }
     }
   }
   d.soft(0xff9a39,0,5,z,5.4,4.5)
 }
 d.dust(695,0xffd692,.2,7)
}



function cubism(d:SetDesign){
 const ink=0x292326,cream=0xf7deab,clay=0xdb5a32
 const colors=[0x232734,0x9eb0ad,0xefd7ab,0xc69a5c,0xd7802a,0xeeb241,0xd86b37,0x807258,0x38647a]
 const tri=new T.BufferGeometry()
 tri.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.28,1,0],3))
 tri.computeVertexNormals()
 const cut=new T.MeshBasicMaterial({side:T.DoubleSide})
 vellum(d,cut)
 d.light(0xffe9ca,0x45647b,1.45,0xffebc2,2.63,v(-5,7,3),0xe9b375,.031)
 d.shader(`
   vec2 st=rd.xy / max(.25,abs(rd.z));
   float sun=step(length(st-vec2(-.22,.49)),.23);
   col=mix(vec3(.81,.61,.38),vec3(.164,.32,.41),smoothstep(.02,.84,rd.y));
   col=mix(col,vec3(.98,.31,.04),sun);
   float s=sin(7.*atan(st.x+.22,st.y-.39));
   col*=.83+.10*sign(s)+.081*hash(floor(gl_FragCoord.xy));
 `,true)
 d.shader(`
   p=mat2(.85,-.43,.76,.94)*p;
   vec2 uv=p*vec2(.48,.83);
   vec2 cell=floor(uv);
   float card=hash(cell+step(fract(uv).x,fract(uv).y)*9.);
   col=mix(vec3(.027,.043,.057),vec3(.78,.55,.235),card);
   col=mix(col,vec3(.38,.22,.12),.13*sin(p.y*94.+sin(p.x*43.))+.15);
   col*=.9+.162*hash(floor(321.*p));
   col*=1.-.69*grid(uv,.005);
   col*=1.-.47*smoothstep(2.6,6.,abs(wp.x));
   float s=sin(2.8*atan(wp.x+1.,wp.z)+length(wp.xz)*8.3);
   col*=mix(1.,.56,step(.977,s)*step(.66,card));
   col=mix(col,vec3(.62,.4,.19),smoothstep(14.,37.,length(p)));
 `)
 // Torn newsprint cut out of the large collage
 const news=new T.MeshBasicMaterial({map:d.paint(512,768,b=>{
   b.fillStyle='#e7ce98';b.fillRect(0,0,512,768)
   b.fillStyle='#34251c';b.font='bold 68px Georgia'
   b.fillText('LE  JOURNAL',17,80)
   b.fillRect(12,94,480,5)
   b.font='italic 31px Georgia';b.fillText('Des arts et des lettres    ·   1912',28,139)
   b.fillRect(12,163,480,2)
   for(let j=0;j<3;j++){
     const x=14+j*164
     for(let row=0;row<48;row++){
       let y=180+row*12
       for(let k=0;k<39;k++)if(d.rnd()>.22)b.fillRect(x+k*3.8,y,1+d.rnd()*3,5+d.rnd()*4)
     }
   }
 }),side:T.DoubleSide})
 for(let k=0;k<74;k++){
   let a=tau*k/74,r=13+d.rnd()*10,w=2+d.rnd()*5,h=3+d.rnd()*13
   d.local(v(sin(a)*r,0,-cos(a)*r),-a,()=>{
     let c=d.pick(colors),tau=.5*(d.rnd()-.5)
     d.box(c,0,h*.43,0,w,h,2,undefined,0,0,tau)
     d.add(tri,d.pick(colors),0,h*.06,1.05,w,h,1,0,0,tau,cut)
     d.box(ink,0,h*.46,1.1,.04,h,.08,undefined,0,0,tau)
     if(k%4===0)d.add(d.planeG,cream,0,h*.62,1.14,w*.56,w*.85,1,0,0,tau,news)
     for(let j=1;j<7;j++)d.box(k%5===0?cream:ink,.4,j*h*.117,1.13,w*.29,.22,.05,d.flat,0,0,tau)
   })
 }
 // A fractured profile, and a cello with the paper torn back over its body.
 d.local(v(0,0,-10.8),0,()=>{
   d.local(v(-2,.46,0),.18,()=>{
     d.box(0xd18948,0,3,0,4.3,6.33,.25,undefined,0,0,.092)
     d.add(tri,cream,.21,.29,.23,4.6,6.4,1,0,0,-.14,cut)
     d.add(tri,0x24495b,.35,5.8,.27,4.05,3.3,1,0,0,2.93,cut)
     d.add(tri,0xfeaf2b,-.73,1.31,.34,3.18,2.6,1,0,0,-.15,cut)
     d.add(tri,0x802626,-1.6,2.7,.27,1.9,3.26,1,0,0,.37,cut)
     for(let j of [-1,1]){
       let x=j*.98,y=j<0?3.46:4.26
       d.local(v(x,y,.64),.12,()=>{
         d.ball(ink,0,0,0,.87,.48,.09,d.flat)
         d.ball(cream,0,0,.06,.77,.4,.12,d.flat)
         d.ball(0x20758a,j*.11,0,.24,.405,.405,.08)
         d.ball(ink,j*.11,0,.39,.26,.26,.05,d.flat)
         d.ball(cream,j*.11+.09,.1,.44,.085,.085,.05,d.flat)
         d.path(ink,[v(-1,.61,0),v(.35,.83,.02),v(.86,.57,0)],.083,d.flat)
       },0,j<0?-.39:.18)
     }
     d.path(ink,[v(.08,4.49,.8),v(.53,2.01,.84),v(-.68,2.24,.93),v(-.48,2.07,.98)],.073,d.flat)
     d.path(ink,[v(-1,1.65,.62),v(-.21,1.27,.73),v(.14,1.51,.78),v(.89,1.32,.87)],.14,d.flat)
     d.box(0xd23b20,-.19,1.14,1.02,1.39,.21,.11,d.flat,0,0,-.17)
     d.add(d.planeG,cream,1.71,.77,.81,1.58,2.4,1,.02,0,-.35,news)
     for(let j=0;j<11;j++)d.box(ink,-2.2+.17*j,5.52,.56,.062,1.7,.06,d.flat,0,0,-.46)
   })
   d.local(v(5,.33,0),-.34,()=>{
      d.ball(ink,0,1.3,0,1.51,1.38,.51)
      d.ball(clay,0,1.39,.13,1.38,1.24,.53)
      d.ball(0xffb13a,0,3,.01,1.12,1.29,.36)
      d.box(ink,0,4.71,.25,.34,4.81,.33)
      d.box(ink,0,1.21,.81,1.01,.14,.12)
      for(let j=-2;j<=2;j++){
        d.beam(cream,v(.06*j,1.2,.88),v(.039*j,6.86,.41),.015)
        d.ball(clay,.34*(j%2===0?1:-1),6.57+j*.23,.39,.16)
      }
      for(let j of [-1,1])d.path(ink,[v(.62*j,2.53,.61),v(.83*j,2.61,.61),v(.46*j,1.61,.66),v(.61*j,1.75,.66)],.061)
   },0,.21)
 })
 for(let i of [-1,1])for(let j=0;j<14;j++){
   let x=(6.8+d.rnd()*1.3)*i,z=j*1.71-11
   d.box(d.pick(colors),x,1.7,z,1.67,4+3*d.rnd(),1.58,undefined,.2,d.rnd()*2,.26*i)
   if(j%3===0)d.add(d.planeG,cream,x-1.26*i,.9+d.rnd(),z,1.15,1.8,1,.1,-1.3*i,d.rnd()-.5,news)
   d.soft(0x221b22,x,.009,z,6,4,true)
 }
 d.finish()
 const floating=new T.Group()
 for(let j=0;j<72;j++){
   const a=j*2.399
   d.add(tri,d.pick(colors),6*cos(a),4.34+3.1*d.rnd(),10*sin(a),d.rnd()*2,2*d.rnd(),1,d.rnd(),d.rnd()*4,a,cut)
 }
 d.finish(floating);d.s.add(floating)
 d.animate.push(t=>{floating.rotation.y=.12*sin(.42*t);floating.position.y=.35*sin(.72*t)})
}


function surreal(d:SetDesign){
 d.s.userData.blocks=[[-5.49,-7.1,1.92,1.29],[5.49,7.1,1.92,1.29]]
 const rock=0x412941,bronze=0xcf863d,glass=0x98e3ce
 d.light(0xc0e2fa,0xffad74,1.04,0xffdb8e,3.7,v(-8,5,-6),0xffb45d,.022)
 const eclipse=`
   vec3 moon=normalize(vec3(-.209,.303,-1.));
   float a=distance(rd,moon);
   float cloud=fbm((rd.xy+rd.z*.11)*vec2(1.5,12.)-vec2(t*.006,0));
   col=mix(vec3(.96,.34,.102),vec3(.035,.24,.291),smoothstep(-.03,.28,rd.y));
   col=mix(col,vec3(.015,.022,.092),smoothstep(.19,.66,rd.y));
   col+=vec3(.56,.35,.24)*smoothstep(.59,.84,cloud)*.5;
   float west=smoothstep(.0,.86,rd.z);
   col=mix(col,col*vec3(.58,.70,.92)+vec3(.032,.009,.088),west);
   float aur=sin(7.*rd.x+t*.19+sin(4.*rd.x+t*.3))*.04+.37;
   col+=vec3(.032,.42,.39)*exp(-12.*abs(rd.y-aur-.019*sin(28.*rd.x)))*west*(.88+.12*sin(84.*rd.x+t));
   col+=vec3(1.,.46,.18)*.25*exp(-6.*abs(a-.245));
   col+=vec3(1.,.46,.18)*.98*exp(-154.*abs(a-.245));
   if(a<.246){
     float craters=fbm((rd.xy+rd.z*.19)*22.)*.87+.13*n(rd.xy*413.);
     col=vec3(1.,.815,.48)*(.68+.55*craters);
     float sh=distance(rd,normalize(vec3(-.128,.391,-1.)));
     col*=mix(vec3(.16,.21,.28),vec3(1.),smoothstep(.19,.29,sh));
     col+=vec3(1.,.76,.35)*exp(-149.*abs(a-.244));
   }
   float saturn=length(vec2(rd.x-moon.x,(rd.y-moon.y-(rd.x-moon.x)*.236)*7.));
   if(rd.z<0.&&(a>.246||rd.y<moon.y+(rd.x-moon.x)*.236)&&saturn>.33&&saturn<.486)
     col+=vec3(1.,.68,.38)*(.38+.21*sin(614.*saturn)+.14*sin(42.*saturn));
   float star=hash(floor(vec2(atan(rd.x,rd.z),asin(clamp(rd.y,-1.,1.)))*451.));
   col+=vec3(step(.997,star)*smoothstep(.23,.72,rd.y)*step(.247,a));
 `
 d.shader(eclipse,true)
 const dunes=new T.PlaneGeometry(180,180,116,116).rotateX(-PI/2)
 const pos=dunes.getAttribute('position')
 for(let j=0;j<pos.count;j++){
    let x=pos.getX(j),z=pos.getZ(j)
    let k=max(0,abs(x)-6.7,abs(z)-12.5)
    let h=(1+.31*sin(x*.36+sin(z*.15))+.7*cos(z*.38+x*.24)+.23*sin(z*.16))*.19*k
    pos.setY(j,h)
 }
 d.shader(`
    vec2 q=p;
    float r=n(q*.72);
    float ripples=sin(q.y*21.+3.*r+3.*sin(.89*q.x+q.y*.68));
    float light=dot(normalize(cross(dFdx(wp),dFdy(wp))),normalize(vec3(-.84,.61,-.4)));
    vec3 day=mix(vec3(.81,.263,.071),vec3(.98,.534,.173),fbm(p*.35));
    col=mix(vec3(.27,.068,.064),day,smoothstep(-.56,.67,light));
    col*=.944+.086*hash(floor(p*318.))+.065*ripples*(1.-smoothstep(4.,23.,length(p)));
    col*=mix(vec3(1.),vec3(.72,.57,.78),smoothstep(3.,17.,q.y));
    float delta=abs(q.x)-5.31-.17*sin(q.y)-.14*r;
    float lake=1.97-length(vec2(delta,1.81*max(0.,abs(q.y)-10.82)*.744));
    if(lake>0.){
       rd.y=-rd.y+.025*sin(q.y*27.+t)*sin(q.x*4.+t);
       ${eclipse}
       col=mix(col,vec3(.028,.171,.210),.45);
       col+=vec3(.88,.65,.34)*exp(-25.*lake)+vec3(.27,.18,.1)*exp(-12.*abs(lake-.12-.042*sin(q.y*18.+t)));
       float lightBand=exp(-3.21*abs(abs(q.x)-4.39+.036*sin(24.*q.y+t)));
       col+=vec3(.197,.126,.041)*lightBand*(.51+.42*sin(q.y*38.+t*.94));
    }
    vec2 a1=p-vec2(-4.39,3.04),a2=p-vec2(4.39,-3.04);
    vec2 castA=vec2(a1.x-.97,a1.y-.43*a1.x);
    vec2 castB=vec2(a2.x-.97,a2.y-.43*a2.x);
    float umbra=exp(-min(dot(castA,castA*vec2(.33,2.)),dot(castB,castB*vec2(.33,2.))));
    col*=1.-.54*umbra;
    col=mix(col,vec3(.97,.31,.112),smoothstep(15.,78.,length(p)));
 `,false,dunes)
 // Bending face of an engraved astronomical pocket watch
 const dial=d.paint(1024,1024,b=>{
    b.translate(512,512)
    b.fillStyle='#ffe5a6';b.beginPath();b.arc(0,0,510,0,tau);b.fill()
    b.textAlign='center';b.textBaseline='middle';b.fillStyle='#34262a'
    const row=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
    b.font='75px Georgia'
    for(let k=0;k<60;k++){
      if(k%5===0)b.fillText(row[k/5],0,-350)
      b.fillRect(-2,-450,k%5===0?8:3,k%5===0?43:19)
      b.rotate(tau/60)
    }
    b.font='italic 32px Georgia';b.fillText('Tempus fugit',0,-176)
    b.strokeStyle='#733d2a';b.lineWidth=14
    for(let r of [487,463,282,47]){
      b.beginPath();b.arc(0,0,r,0,tau);b.stroke();b.lineWidth=3
    }
    b.fillStyle='#57292b';b.rotate(.84);b.fillRect(-9,-335,18,403)
    b.rotate(-1.95);b.fillRect(-15,-257,30,318)
    b.beginPath();b.arc(0,0,24,0,tau);b.fill()
 })
 const face=new T.MeshBasicMaterial({map:dial,side:T.DoubleSide})

 // CircleGeometry has a fan topology. Replace it by concentric rings
 // for a smooth fold around the support.
 const rings=new T.RingGeometry(.0001,1,84,24)
 const edge=new T.TorusGeometry(1,.055,10,96)
 const bend=(a:G)=>{
   let p=a.getAttribute('position')
   for(let k=0;k<p.count;k++){
     let x=p.getX(k),y=p.getY(k),z=p.getZ(k)
     let arch=Math.tanh(6.*(y-.07))
     p.setXYZ(k,x*(1+.084*sin(7*y))-.11*arch,y-.48*max(y,0)-.34*(1.-x*x),z-.45*arch-.64*max(y,0))
   }
   a.computeVertexNormals()
 }
 bend(rings);bend(edge)

 for(let side of [-1,1]){
   d.local(v(-side*5.54,0,-7.1*side),.35+(side===1?0:PI),()=>{
     d.box(rock,0,1.06,-.31,2.6,2.12,1.28)
     d.box(bronze,0,2.07,-.31,2.7,.11,1.34,d.brass)
     d.add(rings,0xffffff,0,2.59,.59,1.74,1.86,.96,-.22,0,-.29,face)
     d.add(edge,bronze,0,2.59,.59,1.74,1.86,.96,-.22,0,-.29,d.brass)
   })
   for(let j=0;j<3;j++)d.local(v((11+j*7)*side,.15,(-14+j*9)*side),.3*j+side*.84,()=>{
      for(let k=0;k<34;k++){
       d.box(0xe8ab78,0,k*.277,-k*.49,2,.27,.51)
       d.box(0xfcd892,0,k*.277+.133,-k*.49+.22,2,.024,.054,d.flat)
      }
      d.box(rock,0,11.53,-16.34,2.8,4.58,.49)
      d.box(glass,0,11.54,-16.08,2.55,4.31,.032,d.flat)
      d.soft(0x559e8f,0,11.55,-16.03,8,7)
   })
 }
 for(let j=0;j<58;j++){
   let a=2.4*j,r=16+d.rnd()*13,h=2+d.rnd()*8
   if(!(cos(a)>.56&&abs(sin(a)*r+2.7)<6.4))d.add(d.icoG,rock,sin(a)*r,.05,cos(a)*r,1.18,h,1,.051,a,.17*sin(a*3.5))
 }
 d.finish()
 let islands=new T.Group()
 for(let j=0;j<85;j++){
   const a=j*2.4,r=9+d.rnd()*14,x=sin(a)*r,z=cos(a)*r,y=d.rnd()*11+5.6,f=.09+d.rnd()**3*.86
   d.add(d.icoG,d.pick([rock,rock,rock,bronze]),x,y,z,f,f*1.17,f,d.rnd(),a,j*.71)
   if(j%3===0)d.add(d.torG,bronze,x,y,z,f*1.56,f*1.56,f,1.34,j*.83,.4,d.brass)
 }
 d.finish(islands);d.s.add(islands)
 d.animate.push(t=>{islands.position.y=.61*sin(.5*t);islands.rotation.y=t*.028})
 d.dust(320,0xffb225,.7,3,.042,.016)
}




function pop(d:SetDesign){
 const blue=0x0d9de3,ink=0x171330,blush=0xff2c6e,red=0xff3034,yel=0xffdc14,wht=0xffefe8
 const tones=[0x180e4b,blue,blush,red,yel,0x0a56ad,0x15c2af]
 const outline=new T.MeshBasicMaterial({side:T.BackSide})
 const colored=(c:C,x:number,y:number,z:number,w:number,h:number,l:number,b=.072)=>{
   d.box(c,x,y,z,w,h,l)
   d.box(ink,x,y,z,w+b,h+b,l+b,outline)
 }
 d.light(0xffeed7,0x8455aa,1.24,0xfffcdd,2.27,v(5,7,5),0x5a89e6,.009)
 d.shader(`
    float ray=sign(sin(24.*atan(rd.y-.17,rd.x+.18)));
    col=mix(vec3(.01,.33,.84),vec3(.015,.58,.96),.5+.5*ray);
    vec2 body=fract(rd.xy*90.)-.5;
    col*=.73+.27*step(.22,length(body));
 `,true)
 d.shader(`
    float rim=abs(p.x);
    vec2 road=vec2(p.x*.74,p.y*.82);
    col=mix(vec3(.055,.03,.16),vec3(.016,.154,.42),smoothstep(.3,4.,rim));
    col*=1.-.36*grid(road,.014);
    if(rim>3.65||abs(p.y)>10.)col=vec3(1.,.38,.07)*(1.-.76*grid(road,.016));
    if((rim>3.08&&rim<3.18)||(rim>3.27&&rim<3.41)) col=vec3(1.,.69,.05);
    if(rim<2.9&&abs(p.y+1.68)<1.13&&fract(p.x*1.18+.04)<.57) col=vec3(.98,.81,.59);
    float halftoneDist=length(fract(mat2(.8,.6,-.6,.8)*p*20.)-.5);
    float dotmask = mix(.91,smoothstep(.11,.24,halftoneDist),1.-smoothstep(.24,.84,length(fwidth(p))*20.));
    col*=.85+.14*step(.3,fract(p.y*.56+p.x*.11));
    col*=.59+.41*dotmask;
 `)
 // Screen-printed sheets cut to a burst silhouette
 const burst=(word:string,fg:string,bg:string)=>new T.MeshBasicMaterial({
  map:d.paint(1024,768,b=>{
    b.translate(512,384)
    b.lineWidth=18;b.fillStyle=bg;b.strokeStyle='#17122e'
    b.beginPath()
    for(let j=0;j<40;j++){
      let a=tau*j/40,r=j%2? .59+.16*d.rnd():.77+.23*d.rnd()
      b.lineTo(480*cos(a)*r,360*sin(a)*r)
    }
    b.closePath();b.fill();b.stroke()
    b.save();b.clip();b.fillStyle='rgba(0,0,80,.25)'
    for(let j=-390;j<390;j+=16)for(let i=-490;i<490;i+=16){
      b.beginPath();b.arc(i,j,4.7,0,tau);b.fill()
    }
    b.restore()
    b.transform(1,-.08,-.14,1,0,0)
    b.font='bold 262px Impact, Arial Black, sans-serif';b.lineJoin='round';b.textAlign='center'
    b.fillStyle='#16122a';b.lineWidth=27
    for(let a=0;a<2;a++){
      b.strokeText(word,17-17*a,123-30*a,703)
      b.fillStyle=a?fg:'#16122a';b.fillText(word,17-17*a,123-30*a,703)
    }
  }),alphaTest:.4,side:T.DoubleSide
 })
 const wow=burst('WOW!','#ff3029','#ffdf1d')
 const pop=burst('POP!','#ffee11','#e80562')
 const zip=burst('ZIP!','#fffbea','#20c6cc')
 const eye=new T.MeshBasicMaterial({map:d.paint(1024,512,b=>{
    b.fillStyle='#ffc2a3';b.fillRect(0,0,1024,512);b.fillStyle='#f54b76'
    for(let y=0;y<512;y+=17)for(let x=0;x<1024;x+=17){b.beginPath();b.arc(x,y,4,0,tau);b.fill()}
    b.strokeStyle='#17112d';b.fillStyle='white'
    b.beginPath();b.moveTo(35,295);b.quadraticCurveTo(461,-71,961,238);b.quadraticCurveTo(500,532,35,295)
    b.lineWidth=26;b.closePath();b.fill();b.stroke();b.save();b.clip()
    for(let j of [193,151,94,45,24]){
      b.fillStyle=j===151?'#18c5e3':j<90?'white':'#16132b';b.beginPath()
      b.arc(j===45?577:j===24?459:508,j===45?183:j===24?225:216,j,0,tau);b.fill()
    }
    b.restore();b.lineWidth=19
    for(let k=0;k<12;k++){
      let x=k*60+214,y=116+(x-516)**2*.001
      b.beginPath();b.moveTo(x,y);b.quadraticCurveTo(x+22,y-13,x+44,y-69);b.stroke()
    }
 }),side:T.DoubleSide})
 for(let j=0;j<40;j++){
    let a=tau*j/40,r=21+d.rnd()*8,h=4+12*d.rnd(),w=3+3*d.rnd()
    d.local(v(sin(a)*r,0,-cos(a)*r),-a,()=>{
      colored(d.pick(tones),0,h/2,0,w,h,4,.18)
      let c=d.pick([wht,yel,ink])
      for(let y=1;y<h-.8;y+=1.3)for(let i of [-1,0,1]){
        d.box(ink,i*w*.3,y,2.019,.67,.86,.04,d.flat)
        d.box(c,i*w*.3,y,2.06,.52,.71,.06,d.flat)
      }
      colored(0x113366,0,h+.42,0,w*.76,.75,3)
    })
 }
 for(let side of [-1,1]){
   d.local(v(-1,0,-side*12.9),side===1?0:PI,()=>{
     for(let k of [-1,1])colored(ink,k*2,2.4,0,.19,4.8,.2)
     colored(ink,0,3,.1,7.73,4.03,.09)
     if(side===1)d.add(d.planeG,0xffffff,0,3,.19,7.51,3.77,1,0,0,0,eye)

   })
   for(let j=-2;j<=2;j++)d.local(v(6.61*side,0,j*5.33),-PI/2*side,()=>{
      let h=3+4*d.rnd()
      colored(d.pick(tones),0,h*.5,0,4.5,h,2.34,.16)
      colored(ink,0,1.18,1.2,3.61,2.16,.13)
      for(let k=-3;k<=3;k++){
        d.box(k%2===0?wht:red,k*.59,2.57,1.75,.59,.21,1.35,undefined,.35)
        d.ball(k%2===0?wht:red,k*.59,2.32,2.33,.294,.32,.13)
      }
      for(let k=0;k<4;k++)colored(d.pick(tones),-1.3+k*.86,1.03,1.32,.7,1.65,.064)
      d.soft(ink,0,.01,1,7,8,true)
      if (j%2===0)d.add(d.planeG,wht,0,h+.39,.92,4.37,3.27,1,0,.21,d.rnd()*.38-.19,j===0?zip:pop)
   })
 }
 const hero=new T.Mesh(d.planeG,wow)
 hero.scale.set(7.67,5.75,1)
 hero.position.set(-1.46,5.32,-9.11);d.s.add(hero)
 d.animate.push(t=>{hero.position.y=6.28+.15*sin(t*2.6);hero.rotation.z=.11+.054*sin(t*2.6)})
 d.add(d.planeG,0xffffff,2.1,5.5,9,7.8,5.84,1,0,PI,-.12,pop)
}


function neon(d:SetDesign){
 const voidBlue=0x08122b,steel=0x203751, cyan=0x18e9ff,pink=0xff137e,orange=0xff7739
 d.light(0x6095ee,0x77539c,.86,0x9764fb,1.16,v(-6,7,-4),0x30224f,.054)
 d.point(-4,2.4,2.7,cyan,50,9)
 d.point(4,2.5,1,pink,53,11)
 d.point(1,4,-8,orange,44,8)
 d.shader(`
   col=mix(vec3(.13,.034,.23),vec3(.002,.004,.042),smoothstep(.0,.53,rd.y));
   col+=vec3(.06,.01,.084)*fbm(rd.xz*3.+t*.02);
 `,true)
 const boulevard=d.shader(`
   // Project the reflected view onto the two sign walls, perturbing the ray
   // by rain and microfacets of the asphalt.
   float far=smoothstep(3.,18.,length(wp-cameraPosition));
   float asphalt=n(p*72.)+.44*n(p*131.);
   float slab=grid(p*vec2(.89,.63),.004);
   float puddle=smoothstep(.44,.65,fbm(p*.99)+.091*asphalt);
   vec2 rain=p*2.3;
   float splash=hash(floor(rain));
   float age=fract(t*1.56+splash);
   float wave=length(fract(rain)-.5);
   float ring=exp(-172.*abs(wave-.49*age))*(1.-age)*step(.39,splash)*(1.-far);
   vec3 ref=reflect(rd,vec3(0.,1.,0.));
   float ripple=(n(p*vec2(28.,74.)+t*.15)+.28*n(p*11.)-.62)*mix(1.,.55,far);
   ref.y+=ripple*(.35-puddle*.26)+ring;
   ref.x+=ripple*.088;
   float depth=abs(5.45*sign(ref.x)-wp.x)/max(.001,abs(ref.x));
   vec2 uv=wp.zy+depth*ref.zy;
   vec2 tile=vec2(abs(mod(uv.x+2.5,5.)-2.5),uv.y-3.);
   vec3 neon=mix(vec3(.009,.81,1.),vec3(1.,.014,.27),step(.0,ref.x));
   vec3 light=neon*(.37*exp(-.57*abs(tile.x))+.61*exp(-1.51*abs(tile.x)))*exp(-.19*abs(tile.y));
   light*=mix(.32,1.,step(.42,hash(floor(vec2(uv.x*2.,uv.y*1.5)))));
   light+=vec3(.63,.18,.01)*smoothstep(.81,.99,sin(uv.x*.54))*exp(-.35*abs(tile.y));
   light+=vec3(.024,.135,.38)*exp(-2.3*abs(abs(p.x)-1.47));
   light+=vec3(.22,.034,.092)*exp(-3.1*abs(p.x+.18))*(.75+.41*ripple);
   vec3 base=vec3(.009,.011,.029);
   if((abs(abs(p.x)-3.)<.068)||(abs(p.x)<.037&&fract(p.y*.45)<.61))base+=vec3(.15,.133,.126);
   if(abs(p.y+1.03)<.96 && fract(p.x*1.4)<.48 && abs(p.x)<2.77)base+=vec3(.105);
   if(mirror>.001){
     vec2 q=clip.xy/clip.w*.5+.5;
     q.y=1.-q.y;
     float micro=(ripple*.005+.003*(asphalt-.6))*(1.2-.8*puddle);
     vec2 r=clamp(q+vec2(micro+ring*.02,.047*ripple*(1.08-.65*puddle)+.036*ring),.003,.997);
     vec2 b=vec2(.0015,.012)*(1.12-.91*puddle);
     vec3 refl=texture2D(reflectTex,r).rgb*.54
              +(texture2D(reflectTex,r-b).rgb+texture2D(reflectTex,r+b).rgb)*.23;
     float f=pow(1.-clamp(abs(rd.y),0.,1.),2.);
     light=mix(light,refl*(.40+.55*f+.29*puddle)+light*.31,mirror);
   }
   col=base*(asphalt+.28)+light*(.29+.73*puddle)*(.79+asphalt*.17)+ring*.41;
   col*=1.-.74*slab;
   col=mix(col,vec3(.036,.016,.078),smoothstep(10.,38.,length(p)));
 `)
 d.s.userData.reflector=boulevard
 const signs=['夜遊','深海','流光','幻境','萬象','電氣','雨街','都市','夢蝶','星河','魔方','霓虹']
 const tiles=signs.map((label,i)=>{
    const color=['#0efbff','#ff1587','#ffa331','#7258fa'][i%4]
    return new T.MeshBasicMaterial({
      map:d.paint(224,672,b=>{
        b.fillStyle='#081126';b.fillRect(0,0,224,672)
        b.shadowBlur=7;b.shadowColor=color;b.strokeStyle=color
        b.lineWidth=7;b.strokeRect(10,10,204,652);b.strokeRect(17,17,190,638)
        b.textAlign='center';b.textBaseline='middle'
        b.fillStyle=color;b.font='bold 155px SimHei, sans-serif'
        for(let j=0;j<2;j++){
          b.fillText(label[j],112,213+185*j)
        }
        b.font='bold 39px Arial';b.fillStyle='#fff2f8'
        b.fillText('NO. '+(21+i),112,68)
        b.font='bold 26px Arial';b.fillText('P O R T A L',112,534)
        for(let j=0;j<10;j++)b.fillRect(37+15*j,584,5+5*d.rnd(),34)
        b.shadowBlur=0;b.fillStyle='rgba(0,0,50,.21)'
        for(let y=0;y<672;y+=5)b.fillRect(0,y,224,2)
      }),side:T.DoubleSide
    })
 })
 d.atlas(tiles,4)
 const tower=new T.MeshBasicMaterial({map:d.paint(256,1024,b=>{
   b.fillStyle='#141734';b.fillRect(0,0,256,1024)
   for(let i=0;i<12;i++)for(let j=0;j<51;j++){
     b.fillStyle=d.rnd()<.69?'#131733':d.pick(['#315297','#0ff9fc','#fdb96f','#db4e91','#8cdbff'])
     b.fillRect(4+i*21,5+j*20,13,7+d.rnd()*6)
   }
 })})
 const cols=[cyan,pink,orange,0x8865fc]
 for(let j=0;j<85;j++){
   const a=tau*j/85,r=20+d.rnd()*20,h=7+35*d.rnd(),w=3+d.rnd()*4
   d.local(v(sin(a)*r,0,-cos(a)*r),-a,()=>{
     const c=d.pick(cols)
     d.box(0xffffff,0,h*.5,0,w,h,4.86,tower)
     d.box(c,w*.46,h*.5,2.46,.11,h,.1,d.flat)
     d.box(c,0,h-.31,2.47,w,.19,.09,d.flat)
     d.cyl(steel,0,h,0,.14,5)
     d.ball(pink,0,h+2.5,0,.19,.19,.19,d.flat)
     if(j%3===0)d.add(d.planeG,0xffffff,0,h*.61,2.51,2.66,8.03,1,0,0,0,d.pick(tiles))
   })
 }
 // Food stalls, utility conduits, lanterns and luminous vertical banners
 for(const side of [-1,1]){
   for(let j=-3;j<=3;j++){
    let z=j*5,x=side*6.65,c=side<0?cyan:pink, h=7+10*d.rnd()
    d.local(v(x,0,z),-side*PI/2,()=>{
      d.box(0xffffff,0,h*.52,-1.9,4.91,h,3.7,tower)
      d.box(steel,0,2,.24,4.96,4,.59)
      for(let a of [0,3.96,5.37])d.box(voidBlue,0,a,.32,5,.31,1.31)
      d.rnd() // retain the distinct seed sequence of each skyline
      d.box(steel,0,.84,.99,4.47,.09,.8)
      d.box(voidBlue,0,3.01,1,4.91,.22,1.73,undefined,.23)
      d.box(c,0,2.78,1.86,4.87,.08,.11,d.flat)
      d.soft(c,0,2.66,1.88,6.4,2.14)
      for(let k=0;k<4;k++){
        d.cyl(steel,2.02+k*.11,2.08,.83,.063,4.88)
        d.box(c,0,3.37+.138*k,.57,4.82,.042,.08,d.flat)
      }
      for(let k=0;k<3;k++){
        let xx=-1.48+1.48*k
        d.ball(0xffba5b,xx,2.39,1.5,.16,.282,.16,d.flat)
        for(let q of [-1,1])d.cyl(voidBlue,xx,2.39+q*.23,1.5,.11,.075)
        d.soft(0xff5e1e,xx,2.38,1.69,1.58,1.68)
      }
      for(let k of [-1,1]){
        d.box(steel,1.67*k,.4,1.28,.57,.76,.58)
        d.cyl(voidBlue,k*2,.48,1.62,.12,.99)
        d.cyl(c,k*2,.74,1.62,.122,.09,d.flat)
      }
    })
    for(let k=0;k<2;k++){
      let b=(side<0?0:1)+k*2+4*Math.floor(d.rnd()*3)
      let w=.92+d.rnd()*.61, y=4.88+4.21*k+d.rnd()*1.2, z0=z+.94*k
      d.local(v(4.82*side,y,z0),-.27*side,()=>{
         d.box(voidBlue,0,0,0,w+.13,3*w+.13,.16)
         for(let f of [-1,1]){
            d.add(d.planeG,0xffffff,0,0,.1*f,w,3*w,1,0,f===-1?PI:0,0,tiles[b])
            d.soft(cols[b%4],0,0,.178*f,3.74*w,6.7*w)
         }
      })
    }
   }
 }
 for(let i=0;i<21;i++){
   let y=5.32+d.rnd()*7,z=24*d.rnd()-12,tilt=d.rnd()-.5,sag=.01+d.rnd()*.06,pts=[]
   for(let k=-7;k<=7;k++)pts.push(v(k,y+sag*k*k,z+tilt*k))
   d.path(0x0a0612,pts,.028,d.flat)
 }
 for(let z of [-11.5,11.5]){
   d.box(steel,0,6.2,z,15,1.62,2)
   for(let a of [-1,1])d.box(cyan,0,6.38,z+1.03*a,15,.088,.03,d.flat)
   for(let x of [-3.2,-1.6,0,1.6,3.2])d.box(orange,x,5.37,z,1.1,.05,.06,d.flat)
   d.soft(0xc5205a,0,4.3,z,8.3,6)
 }
 d.finish()
 for(let k=0;k<4;k++){
   let car=new T.Group()
   d.box(steel,0,.06,0,2.68,.38,.92)
   d.box(voidBlue,.16,.35,0,1.79,.28,.83)
   d.box(cyan,0,-.16,0,2.4,.045,.77,d.flat)
   d.box(pink,1.46,.016,0,.38,.16,.93,d.flat)
   d.soft(pink,1.65,0,.14,2.7,.91)
   d.finish(car);d.s.add(car)
   d.animate.push(t=>car.position.set(19*sin(.35*t+2.21*k),8+.86*k+.27*sin(1.5*t),k%2?-13:12))
 }
 const rain=new Float32Array(3000*6)
 for(let j=0;j<rain.length;j+=6){
   let x=d.rnd()*12-6,y=d.rnd()*12,z=d.rnd()*28-14
   rain.set([x,y,z,x+.031,y-.325,z],j)
 }
 const gg=new T.BufferGeometry()
 gg.setAttribute('position',new T.BufferAttribute(rain,3))
 const mat=new T.LineBasicMaterial({color:0x93e2ff,transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false})
 mat.onBeforeCompile=sh=>{
   sh.uniforms.t=d.time
   sh.vertexShader='uniform float t;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    float s=fract(position.z*91.);
    transformed.y-=t*(6.+3.*s);
    transformed.y-=12.*floor((transformed.y+.325*(gl_VertexID%2==1?1.:0.))/12.);
    transformed.x-=.098*transformed.y;
   `)
 }
 d.s.add(new T.LineSegments(gg,mat))
}



function finale(d:SetDesign){
 const graphite=0x27232b,coal=0x57565d,chalk=0xfff7ea
 const palette=[0x197fa4,0xbf192b,0xf1a528,0x15225f,0x272430,0xd45020,0xf42894,0x289b92]
 d.light(0xfffffe,0xd3c4b0,1.67,0xfff8ea,1.82,v(-4,6,4),0xfffef6,.04)
 d.shader(`
   col=vec3(.97,.96,.93)*(.94+.056*hash(floor(gl_FragCoord.xy)));
 `,true)
 d.shader(`
   p+=.009*vec2(n(p*47.),n(p*31.));
   col=vec3(.955,.926,.886)*(.938+.073*hash(floor(p*218.)));
   float l=length(p);
   float atten=1.-smoothstep(5.,17.,l);
   float line=grid(p*.68,.004)*atten;
   float angle=atan(p.x,p.y);
   float ref=fract(l*1.68+.007);
   col*=1.-.21*line;
   col*=1.-.43*smoothstep(.984,1.,ref)*smoothstep(.38,.95,sin(angle*3.+l))*atten;
   col*=1.-.25*exp(-.79*pow(abs(p.x-5.1),2.))*atten;
   col*=1.-.25*exp(-.79*pow(abs(p.x+5.1),2.))*atten;
   vec2 label=p-vec2(-.95,2.1);
   float compass=length(label);
   float angle2=atan(label.x,label.y);
   float score=1.-smoothstep(.004,.013,min(abs(compass-1.23),abs(compass-1.323)));
   float hatch=(1.-smoothstep(.0,.034,abs(sin(angle2*35.))))*smoothstep(.95,1.08,compass)*(1.-smoothstep(1.32,1.4,compass));
   float ink=clamp(score+.64*hatch,0.,1.);
   col=mix(col,vec3(.168,.083,.051),ink*.72);
   col=mix(col,vec3(.97,.96,.93),smoothstep(11.,21.,l));
 `)
 // Unfinished perspective constructions, drafted in graphite and silverpoint.
 for(let sign of [-1,1])d.local(v(5.9*sign,0,0),-PI*.5*sign,()=>{
   for(let i=-3;i<=3;i++){
     let x=i*4.23,h=3.6,foreshorten=.76+d.rnd()*.25
     d.box(chalk,x,h*.5*foreshorten,0,.59,h*foreshorten,.61)
     d.box(0xe5e0d6,x,.16,.04,.86,.32,.85)
     d.soft(coal,x,.017,0,5.6,4.7,true)
     for(let j=0;j<5;j++){
       let u=x+.32-.16*j
       d.beam(j===4?graphite:coal,v(u,0,.329),v(u+.012,h+d.rnd()*.65,.33),.008)
       d.beam(coal,v(x+.32,0,u-x),v(x+.32,h+.24,u-x),.008)
     }
     for(let b of [0,.37,h*foreshorten,h,h+.2])d.box(coal,x,b,.34,1.16,.021,.018)
     if(i<3){
       for(let j=0;j<3;j++){
         const r=1.79+j*.16
         d.path(j===1?graphite:coal,arc(x+2.115,h,.31,r,-.17,PI+.17),.012,d.flat)
       }
       for(let j=0;j<2;j++){
         let y=h+1.77+.25*j
         d.beam(graphite,v(x-.38,y,.33),v(x+4.4,y,.33),.01)
       }
     }
   }
 })
 const wire=new T.MeshBasicMaterial({wireframe:true,color:0x272632})
 const smallRing=new T.TorusGeometry(1,.0035,3,85)
 for(let sign of [1]){
   d.local(v(-1.18*sign,4.3,-13.4*sign),0,()=>{
     for(let r of [.94,1.29,2.27,3.02,3.11,4.42,4.52]){
       d.add(smallRing,graphite,0,0,0,r,r,r,0,0,0,d.flat)
     }
     for(let k=0;k<58;k++){
       let a=tau*k/58
       d.local(v(),0,()=>{
          d.box(coal,0,3.94,0,.016,1.25,.023,d.flat)
          d.box(coal,0,1.69,0,.011,1.47,.016,d.flat)
          if(k%5===0)d.ball(d.pick(palette),0,3.39,0,.122,.122,.122,d.flat)
       },0,a)
     }
     for(let i=0;i<6;i++){
       let a=tau*i/6
       d.add(smallRing,graphite,1.51*cos(a),1.51*sin(a),0,1.51,1.51,1.51)
     }
     d.beam(coal,v(-6.6,0,0),v(6.6,0,0),.021)
     d.beam(coal,v(0,-6,0),v(0,5.2,0),.019)
     d.ball(0xe53318,0,0,.03,.87,.87,.87,d.flat)
   })
 }
 d.finish()
 // Fragments follow two distinct marble and pigment currents
 for(let k=0;k<2;k++){
   let root=new T.Group()
   for(let j=0;j<490;j++){
     const th=tau*j/490, h=4.42+2.1*sin(2*th+k*3.1),r=6.3+3.4*d.rnd()
     let x=cos(th)*r,y=h+1.63*d.rnd(),z=1.34*sin(th)*r
     let f=.038+.193*d.rnd()**4
     if(j%34===0){
       d.add(d.icoG,0xfffffe,x,y,z,.34,.38,.34,d.rnd(),.42,th,wire)
     }else d.box(d.pick(palette),x,y,z,.28*f,.66*f,3.2*f,d.flat,.34*cos(th),-th,d.rnd())
   }
   d.finish(root);d.s.add(root)
   d.animate.push(t=>{root.rotation.y=(1-2*k)*t*.091;root.position.y=.21*sin(t*.97+k)})
 }
 d.dust(360,0xd8dbc9,.05,6,.03,.027)
}
