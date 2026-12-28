/** Bake attributes from the original high-resolution portrait onto a
 * neutral (unposed) front chart. The rest-space chart follows all expressions.
 * RGB565 holds skin detail. A separate 4-bit channel holds the groom atlas.
 */
import {vector,uv,ease,clamp,encoded,linear,sampler} from './mesh.mjs'
const bell=(x,c,d)=>Math.exp(-(((x-c)/d)**2))
export function plane(point){return [.5+point[0]/.172,(point[1]-1.499)/.225]}
export async function complexion(face,groom,skin,colors,size=256){
 const coords=Array.from({length:face.n},(_,i)=>{
   const p=vector(face.p,i),[u,v]=plane(p)
   return [u*size-.5,v*size-.5,p[2],...uv(face.a.TEXCOORD_1,i),...colors[i]]
 })
 const rgb=new Uint16Array(size*size)
 const depth=new Float32Array(size*size).fill(-1)
 const indices=face.indices
 for(let off=0;off<indices.length;off+=3){
   const a=coords[indices[off]],b=coords[indices[off+1]],c=coords[indices[off+2]]
   if(Math.max(a[2],b[2],c[2])<.016)continue
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex
   if(Math.abs(det)<1.e-7)continue
   const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),x1=Math.min(size-1,Math.floor(Math.max(a[0],b[0],c[0])))
   const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),y1=Math.min(size-1,Math.floor(Math.max(a[1],b[1],c[1])))
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const l=((x-a[0])*ey-(y-a[1])*ex)/det,m=(dx*(y-a[1])-dy*(x-a[0]))/det,k=1-l-m
      if(l<-.000001||m<-.000001||k<-.000001)continue
      const i=x+y*size,z=k*a[2]+l*b[2]+m*c[2]
      if(depth[i]>=z)continue
      depth[i]=z
      const at=j=>a[j]*k+b[j]*l+c[j]*m
      const sample=skin(at(3),at(4))
      const mmx=((x+.5)/size-.5)*172,mmY=1499+(y+.5)/size*225,X=Math.abs(mmx)
      const pigment=sample.map((tone,d)=>{
         const na=face.a._TINT[indices[off]*3+d],nb=face.a._TINT[indices[off+1]*3+d],nc=face.a._TINT[indices[off+2]*3+d]
         return encoded(linear(tone)*(k*na+l*nb+m*nc))
      })
      const cheek=bell(X,38,24)*bell(mmY,1606,19)
      const eye=bell(X,33,20)*bell(mmY,1635,9.7)
      const under=bell(X,33,16)*bell(mmY,1624,3.3)
      const blush=bell(X,8,11)*bell(mmY,1598,6.8)
      const mouth=bell(X,7,16)*bell(mmY,1566,7.5)
      const center=1565.3+1.12*bell(X,8,5.1)+1.8*ease(X,11.,23.)
      const seal=bell(mmY,center,.82)*(1-ease(X,16,23))
      const nostril=bell(X,8,2.4)*bell(mmY,1590.,1.47)
      const offBrow=clamp((X-12.4)/42.)
      const arch=1645.7+5.63*Math.sin(offBrow*2.98)-1.74*offBrow+Math.sign(mmx)*.48
      const width=(1.8+.97*Math.sin(4.2*offBrow)-.79*offBrow)
      const hairs=bell(mmY,arch,width)*ease(X,10,16)*(1-ease(X,46,55))
      const hairline=mmx<0?1685-.0157*Math.min(mmx+24,0)**2:1686-.565*mmx
      const shade=1.-.49*ease(mmY,hairline-8.,hairline+2.)-.17*ease(X,51.,75.)*ease(mmY,1580.,1680.)
      const grain=Math.sin(x*12.9898+y*78.233)*43758.545312
      const spots=grain-Math.floor(grain)
      const freckles=(cheek+blush)*(spots>.974?.074:0)
      const rough=(spots-.5)*.019
      const grade=[1.042+.055*cheek+.055*mouth-.028*eye,1.012-.081*cheek-.103*mouth-.053*eye,1.017-.055*cheek-.036*mouth-.052*eye]
      const c0=pigment.map((v,j)=>clamp((.39*at(5+j)+.61*v*grade[j])*shade*(1.-.29*seal-.265*nostril-.42*hairs+.086*under)-freckles*[.66,1.,1.08][j]+rough))
      rgb[i]=(Math.round(c0[0]*31)<<11)|(Math.round(c0[1]*63)<<5)|Math.round(c0[2]*31)
   }
 }
 // Pad uncovered eye and lip boundaries in texture space before mip generation.
 for(let j=0;j<7;j++){
    const q=rgb.slice()
    for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
       const i=x+y*size
       if(!q[i])rgb[i]=q[i-1]||q[i+1]||q[i-size]||q[i+size]
    }
 }
 for(let i=0;i<rgb.length;i++)if(!rgb[i])rgb[i]=0xd42f
 const source=await sampler(groom.image('face4_silk'),size)
 const fibers=new Uint8Array(size*size/2)
 const radiance=[]
 for(let i=0;i<size*size;i++){
   const [r,g,b]=source((i%size+.5)/size,(Math.floor(i/size)+.5)/size)
   radiance.push(.56*r+.32*g+.12*b)
 }
 const sorted=radiance.slice().sort((a,b)=>a-b)
 const lo=sorted[Math.floor(.008*sorted.length)],hi=sorted[Math.floor(.994*sorted.length)]
 for(let i=0;i<radiance.length;i++){
   const v=Math.round(15*clamp((radiance[i]-lo)/(hi-lo)))
   fibers[i>>>1]|=v<<((i&1)*4)
 }
 return Buffer.concat([Buffer.from(rgb.buffer),Buffer.from(fibers.buffer)])
}
