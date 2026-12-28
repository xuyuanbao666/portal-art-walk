// Static shade field in world space. It is sampled by every ground material,
// including reflections and portal cameras. No frame-dependent shadow-map pass.
import * as T from 'three'
import type {SetDesign} from './epochs'

const {PI,sin,cos}=Math,tau=2*PI
export const shadowCode=`
 vec2 mask=wp.xz/36.+.5;
 if(max(abs(mask.x-.5),abs(mask.y-.5))<.5){
    vec4 bake=texture2D(groundMask,mask);
    col*=mix(vec3(.36,.42,.53),vec3(1.),bake.r);
    col*=mix(vec3(.55,.68,.79),vec3(1.),bake.g);
    col*=mix(vec3(.34,.34,.35),vec3(1.),bake.b);
 }
`

export function bake(d:SetDesign,grass:T.Mesh<T.BufferGeometry,T.ShaderMaterial>){
  // RGB stores penumbra, cast shadows, and ambient contact respectively.
  const id=d.id
  const field=d.paint(1024,1024,b=>{
    b.fillStyle='white';b.fillRect(0,0,1024,1024)
    b.translate(512,512);b.scale(1024/36,1024/36)
    const oval=(x:number,z:number,w:number,h:number,ang:number,channel:number,strength:number)=>{
       const rgb=['0,255,255','255,0,255','255,255,0'][channel]
       b.save();b.translate(x,z);b.rotate(ang);b.scale(w,h)
       const g=b.createRadialGradient(0,0,0,0,0,1)
       g.addColorStop(0,'rgba('+rgb+','+strength+')')
       g.addColorStop(.34,'rgba('+rgb+','+strength*.87+')')
       g.addColorStop(.62,'rgba('+rgb+','+strength*.37+')')
       g.addColorStop(.83,'rgba('+rgb+','+strength*.113+')')
       g.addColorStop(1,'rgba('+rgb+',0)')
       b.fillStyle=g;b.fillRect(-1,-1,2,2)
       b.restore()
    }
    b.globalCompositeOperation='multiply'
    for(const [x,z,a,c] of d.s.userData.blocks??[]){
      oval(x,z,a*2.5+.46,c*2.5+.46,0,2,.77)
      if(id===3||id===7||id===11||id===9){
        const stretch=id===3?2.1:1.35
        oval(x-.5*stretch,z+.32*stretch,1.44*stretch+a,c+.12,-.53,1,.94)
      }
    }
    // Soft occlusion at the base of the three objects which can be approached
    // from every direction. The painter's broad shadow tapers into a head and shoulders.
    for(const [x,z] of [[0,5],[2.5,-5]]){
      for(let u of [-1,1])oval(x+1.51*u,z,.88,.68,0,2,.70)
      oval(x,z,3.1,.74,0,2,.29)
    }
    oval(-.95,2.1,.68,.44,.23,2,.82)
    const dir=id===3?-1:1
    if(id!==4&&id!==10){
      const k=id===8?1.88:id===3?1.23:1.09
      const h=id===11?.49:.85
      oval(-.95+.34*k*dir,2.1+.17*k,.67*k,.249,.48*dir,0,h)
      oval(-.95+.78*k*dir,2.1+.39*k,.35*k,.189,.48*dir,0,h*.79)
      oval(-.95+.95*k*dir,2.1+.47*k,.19,.135,.48*dir,0,h*.74)
      for(const [x,z] of [[0,5],[2.5,-5]]){
        const shadow=1.8*k
        b.strokeStyle='rgba(253,54,255,'+(id===11?.23:.52)+')'
        b.lineWidth=.265;b.lineJoin='round';b.lineCap='round'
        b.beginPath()
        b.moveTo(x-1.56,z);b.lineTo(x-1.56+dir*shadow,z+.51*shadow)
        b.lineTo(x+1.56+dir*shadow,z+.51*shadow);b.lineTo(x+1.56,z)
        b.stroke()
      }
    } else{
      oval(-1.47,2.34,.98,.235,-.45,2,.48)
      oval(-.59,2.66,.96,.255,1.07,2,.67)
    }
    for(let i of [-1,1]){
      if(id===3){
        for(let k=-3;k<=3;k++)oval(8.6*i,4*k,3.6,2.64,0,0,.61)
        // Shadow of the covered loggia. The arched bays repeat, but the light
        // spilling between them is progressively offset by the low sun.
        for(let k=-3;k<=3;k++){
          const z=k*4-2+.64
          oval(i*5.2,z,2.17,.49,-.51,1,.96)
          oval(i*4.59,z+.42,2.86,.44,-.51,1,.67)
        }
      }
      if(id===7||id===9||id===10){
        for(let k=-3;k<=3;k++){
          oval(5.32*i,4.48*k,2.26,5,0,2,.71)
          oval(4.27*i,4.48*k,1.55,.64,.5,1,.53)
        }
      }
      if(id===4){
        for(let k=-2;k<=2;k++){
          oval(6.4*i,k*5,2.03,4.18,0,2,.78)
          oval(4.92*i,k*5+1.96,.98,2.55,.17*i,2,.31)
        }
      }
      if(id===11){
        for(let k=-2;k<=2;k++)oval(8.91*i,k*4.23,3.42,2.72,0,2,.48)
      }
    }
  })
  field.flipY=false;field.colorSpace=T.NoColorSpace;field.anisotropy=2
  grass.material.uniforms.groundMask={value:field}
}

// Texture with a small handful of different line densities used on the
// oblique cut-paper planes. Mipmapping keeps the print stable on a portal.
export function vellum(d:SetDesign,mat:T.Material){
 const map=d.paint(512,512,b=>{
   b.fillStyle='#d1c3ae';b.fillRect(0,0,512,512)
   let s=31947
   const next=()=>{s=(s*48271)%2147483647;return s/2147483647}
   for(let i=0;i<19000;i++){
     b.fillStyle=next()>.5?'#9c6d3840':'#fff9e54d'
     let x=next()*512,y=next()*512
     b.fillRect(x,y,next()*16+.4,next()*1.4+.28)
   }
   for(let i=0;i<9;i++){
     b.save();b.translate(next()*512,next()*512);b.rotate(.26+next()*3.4)
     b.fillStyle=next()>.5?'#50321360':'#fcf6e673'
     for(let j=0;j<36;j++)b.fillRect(j*3,0,1,114+next()*9)
     b.restore()
   }
 })
 map.wrapT=map.wrapS=T.RepeatWrapping;map.colorSpace=T.NoColorSpace
 mat.customProgramCacheKey=()=>'vellum-v3'
 mat.onBeforeCompile=s=>{
   s.uniforms.paperFibre={value:map}
   s.vertexShader='varying vec3 canvasP;\n'+s.vertexShader.replace('#include <project_vertex>',`
     canvasP=(instanceMatrix*vec4(position,1.)).xyz;
     #include <project_vertex>
   `)
   s.fragmentShader='uniform sampler2D paperFibre; varying vec3 canvasP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 uv=vec2(canvasP.x+canvasP.z,canvasP.y+.21*canvasP.x)*.282;
     vec3 dry=texture2D(paperFibre,uv).rgb;
     outgoingLight*=.27+dry*vec3(.88,.904,.99);
     #include <opaque_fragment>`)
 }
}

