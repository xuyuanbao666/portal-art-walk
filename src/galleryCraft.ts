import * as T from 'three'
import {Batch} from './batch'
import {centre} from './fanlight'

const {PI,sin,cos}=Math
const path=(list:number[][],d:number,s=24)=>new T.TubeGeometry(new T.CatmullRomCurve3(list.map(x=>new T.Vector3(x[0],x[1],x[2]))),s,d,6,false)
const ledger=[
 ['The Starry Night','VINCENT VAN GOGH'],['Girl with a Pearl Earring','JOHANNES VERMEER'],
 ['The Great Wave off Kanagawa','KATSUSHIKA HOKUSAI'],['Water Lilies','CLAUDE MONET'],
 ['Wanderer above the Sea of Fog','CASPAR DAVID FRIEDRICH'],['The Milkmaid','JOHANNES VERMEER'],
 ['Impression, Sunrise','CLAUDE MONET'],['Almond Blossom','VINCENT VAN GOGH']
]
// Legible physical wall labels, with a shared print atlas so the whole room uses one draw.
function cards(){
 const tex=document.createElement('canvas')
 tex.width=1024;tex.height=2048
 const c=tex.getContext('2d')!
 ledger.forEach(([art,by],k)=>{
  const y=k*256
  c.fillStyle='#2b2822';c.fillRect(0,y,1024,256)
  c.strokeStyle='#ceae73';c.lineWidth=3;c.strokeRect(10,y+10,1004,236)
  c.fillStyle='#e9cd98';c.font='42px Georgia';c.fillText('0'+(k+1),54,y+144)
  c.fillRect(137,y+52,2,152)
  c.fillStyle='#ddc38d';c.font='30px Georgia';c.fillText(by.split('').join(' '),193,y+93,765)
  c.fillStyle='#fff4dd';c.font='italic 53px Georgia';c.fillText(art,190,y+173,772)
 })
 const atlas=new T.CanvasTexture(tex);atlas.anisotropy=4;atlas.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map:atlas})
}
export function carveGallery(s:T.Scene,b:Batch,brass:T.Material,stone:T.Material,black:T.Material,ivory:T.Material){
 const plaques=cards()
 const gold=new T.MeshStandardMaterial({color:0xfccd78,metalness:.48,roughness:.26})
 const jade=new T.MeshStandardMaterial({color:0x1c4a45,metalness:.34,roughness:.33})
 const cornice=new T.MeshStandardMaterial({color:0xd6ba8f,metalness:.27,roughness:.49})
 for(const k of [-1,1]){
   // Cast ornament and slender ribs pick up grazing light underneath the dome.
   for(let j=-3;j<=3;j++){
     const z=j*4,x=k*6.42
     for(let i=0;i<12;i++){
       const phi=i*PI/6
       const leaf=new T.SphereGeometry(.11,8,6).scale(.72,2.36,.38)
       b.put(leaf,stone,x+.443*cos(phi),6.72,z+.443*sin(phi),0,-phi-PI/2,-.21)
       b.bead(brass,x+.49*cos(phi),6.94,z+.49*sin(phi),.055)
     }
     for(const sign of [-1,1]){
       const p=x-.47*k,q=z+.434*sign
       b.put(new T.TorusGeometry(.156,.049,6,22),stone,p,7.14,q,0,PI/2)
       b.put(new T.TorusGeometry(.084,.017,5,22),brass,p-.047*k,7.14,q,0,PI/2)
     }
     for(let i=0;i<8;i++){
       const f=i*PI/4
       b.box(brass,x+.56*sin(f),.21,z+.56*cos(f),.13,.114,.026,PI/4,f)
     }
   }
   for(const [j,dx] of [-3,-2,1,2].entries()){
     const id=j+(k===1?4:0),z=dx*4+2
     const panel=new T.PlaneGeometry(.77,.1925),uv=panel.attributes.uv
     for(let n=0;n<uv.count;n++)uv.setY(n,(7-id+uv.getY(n))/8)
     b.put(panel,plaques,k*7.588,1.018,z,0,-k*PI/2)
     b.box(brass,k*7.64,1.018,z,.095,.207,.799)
     b.box(black,k*7.55,4.6,z,.28,.095,1.86)
     b.box(ivory,k*7.54,4.54,z,.175,.031,1.77)
     for(const m of [-1,1])b.box(brass,k*7.536,4.604,z+.934*m,.32,.114,.077)
   }
   // Behind the central nave: a celestial dial in front of the tall windows.
   const clock=new T.Group(),parts=new Batch()
   clock.position.set(0,centre,k*11.76);clock.rotation.y=k>0?PI:0
   for(const [r,d,mat] of [[2.79,.068,black],[2.71,.021,gold],[2.35,.033,black],[2.27,.018,brass],[1.77,.017,brass],[.55,.028,black],[.42,.016,gold]] as const){
     parts.put(new T.TorusGeometry(r,d,8,120),mat)
   }
   for(let i=0;i<60;i++){
     const f=i*PI/30,dx=sin(f),dy=cos(f)
     parts.box(i%5===0?brass:black,2.53*dx,2.53*dy,.014,i%5?.025:.064,i%5?.15:.348,.047,-f)
     if(i%5===0){
       parts.put(new T.TorusGeometry(.77,.015,5,48).scale(.63,1,1),brass,1.32*dx,1.32*dy,.035,0,0,-f)
       parts.put(new T.SphereGeometry(.113,8,6).scale(.56,1.7,.48),gold,.63*dx,.63*dy,.058,0,0,-f)
       parts.bead(brass,2.122*dx,2.122*dy,.05,.071)
     }
   }
   parts.put(new T.CylinderGeometry(.335,.335,.134,48),jade,0,0,.041,PI/2)
   parts.bead(brass,0,0,.155,.136);parts.flush(clock)
   for(const q of [-.87,1.07]){
      const pointer=new T.Group(),L=q<0?1.45:2.09
      const needle=new T.Mesh(new T.ConeGeometry(.1,L,6),black)
      needle.position.y=L/2
      pointer.position.z=.139;pointer.rotation.z=q;pointer.add(needle)
      clock.add(pointer)
   }
   s.add(clock)
   for(const dir of [-1,1]){
     const x=dir*4.55,z=k*11.87
     for(const sign of [-1,1])b.box(gold,x+sign*.53,4.22,z,.018,8.04,.034)
     for(let level=0;level<4;level++){
       const y=1.31+level*1.93
       b.put(new T.TorusGeometry(.441,.012,5,48).scale(1,1.92,1),cornice,x,y,z)
       b.put(new T.TorusGeometry(.325,.018,6,46),brass,x,y,z)
       for(let j=0;j<8;j++){
         const f=PI*j*.25
         b.put(new T.SphereGeometry(.066,6,5).scale(.55,1.95,.35),gold,x+.148*sin(f),y+.148*cos(f),z-k*.026,0,0,-f)
       }
       b.bead(jade,x,y,z-k*.036,.092)
     }
     // Recessed fluted bases and inlaid identification marks for the two bronzes.
     const px=dir*3.94,pz=k*6.57
     for(let j=0;j<21;j++){
       const x=px+(j-10)*.054
       b.box(cornice,x,.556,pz-k*.597,.016,.65,.017)
     }
     for(const y of [.215,.85,1.169])b.box(brass,px,y,pz,1.22,.022,1.22)
     b.box(jade,px,1.003,pz-k*.626,.334,.095,.01)
     for(let j=0;j<5;j++)b.box(gold,px+(j-2)*.052,1.003,pz-k*.635,.013,.044,.008,j%2?.52:-.52)
   }
   for(let i=-58;i<=58;i++)b.box(stone,5.81*k,7.344,i*.199,.27,.14,.122)
   for(const z of [-8,-4,0,4,8]){
    for(const side of [-1,1]){
     b.put(path([[k*5.84,8.029,z],[k*5.4,8.48,z+side*.92],[k*5.07,9.56,z+side*1.43],[k*4.15,10.68,z+side*2.02]],.036),brass)
    }
   }
 }
}
// A local cubemap supplies the reflection of the gallery windows on its two bronze sculptures.
export function captureBrass(gl:T.WebGLRenderer,scene:T.Scene){
 const materials=scene.userData.polished as T.MeshStandardMaterial[]
 const cube=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,colorSpace:T.SRGBColorSpace})
 const capture=new T.CubeCamera(.12,52,cube)
 capture.position.set(.1,2.98,-5.46)
 const hidden:T.Object3D[]=[]
 scene.traverseVisible(o=>{
  if(o instanceof T.Mesh&&(materials.includes(o.material)||o.material.uniforms?.view)){o.visible=false;hidden.push(o)}
 })
 capture.update(gl,scene)
 hidden.forEach(o=>o.visible=true)
 for(const m of materials){
   m.envMap=cube.texture;m.metalness=.84;m.envMapIntensity=1.33;m.roughness=.196;m.needsUpdate=true
 }
}
