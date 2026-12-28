import * as T from 'three'
import {grip5} from './hands5GripData.ts'
import {nailTable,skinTable} from './tailor4DigitData.ts'

/** Apply once, only on the renderer's clone of a held morph. The brush
 * cylinder and the cutout of the palette need different soft pads. The
 * matching Blender shape keys read the same sparse offsets from DIG4.
 */
export function fitGrip5(o:T.Mesh,g:T.BufferGeometry){
 const {zone,pigment}=o.userData
 if(zone!=='LeftHand'&&zone!=='RightHand')return
 if(pigment!=='Dermis'&&pigment!=='Nail')return
 const row=grip5[zone as keyof typeof grip5][pigment as 'Dermis'|'Nail']
 const table=pigment==='Dermis'?skinTable:nailTable
 const p=g.getAttribute('position'),uv=g.getAttribute('uv'),n=g.getAttribute('normal')
 if(!row.offsets||p.count!==row.count||!uv||
   !table.uv.every(([i,u,v])=>Math.abs(uv.getX(i)-u)<1e-5&&Math.abs(uv.getY(i)-v)<1e-5))return
 // Transport the authored normals by the change of the area-weighted
 // geometric normals. This preserves smoothness at the nail / skin seam.
 const ref=new T.BufferGeometry()
 ref.setIndex(g.index);ref.setAttribute('position',p)
 ref.computeVertexNormals()
 const old=ref.getAttribute('normal').clone()
 const str=atob(row.offsets)
 const s16=(i:number)=>(str.charCodeAt(i)|(str.charCodeAt(i+1)<<8))<<16>>16
 for(let i=0;i<str.length;i+=8){
   const k=s16(i)
   p.setXYZ(k,p.getX(k)+1e-6*s16(i+2),p.getY(k)+1e-6*s16(i+4),p.getZ(k)+1e-6*s16(i+6))
 }
 if(n){
   ref.computeVertexNormals()
   const current=ref.getAttribute('normal')
   const a=new T.Vector3(),b=new T.Vector3(),q=new T.Quaternion()
   for(let k=0;k<n.count;k++){
     a.fromBufferAttribute(old,k);b.fromBufferAttribute(current,k)
     if(a.lengthSq()<.5||b.lengthSq()<.5||a.distanceToSquared(b)<1e-12)continue
     q.setFromUnitVectors(a,b)
     a.fromBufferAttribute(n,k).applyQuaternion(q).normalize()
     n.setXYZ(k,a.x,a.y,a.z)
   }
   n.needsUpdate=true
 }
 p.needsUpdate=true
 ref.dispose()
}
