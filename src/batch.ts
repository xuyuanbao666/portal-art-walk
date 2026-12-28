import * as T from 'three'
import {cullArcs} from './cull'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Small static props are baked per material. No draw call per moulding or bead.
export class Batch {
  private parts=new Map<T.Material,T.BufferGeometry[]>()
  put(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))).translate(x,y,z)
    if(!this.parts.has(m))this.parts.set(m,[])
    // Preserve welds, normals and UV splits authored on the source shapes.
    // Expanding every bead and sphere multiplied memory and vertex work.
    const part=g.index?new T.BufferGeometry().copy(g):g
    if(!part.index){
      const n=part.attributes.position.count
      const id=n>65534?new Uint32Array(n):new Uint16Array(n)
      for(let i=0;i<n;i++)id[i]=i
      part.setIndex(new T.BufferAttribute(id,1))
    }
    this.parts.get(m)!.push(part)
  }
  box(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,ry=0){
    this.put(new T.BoxGeometry(w,h,d),m,x,y,z,0,ry,rz)
  }
  bead(m:T.Material,x:number,y:number,z:number,r:number){
    this.put(new T.SphereGeometry(r,8,6),m,x,y,z)
  }
  flush(s:T.Object3D){
    this.parts.forEach((gs,m)=>{
      const g=mergeGeometries(gs,false)
      g.computeBoundingSphere()
      const mesh=new T.Mesh(g,m)
      if(!m.transparent)cullArcs(mesh)
      s.add(mesh)
      gs.forEach(g=>g.dispose())
    }); this.parts.clear()
  }
}
let shade:T.CanvasTexture
export function shadow(s:T.Object3D,x:number,z:number,w:number,h:number,opacity=.6,color=0x251622,y=.009){
  if(!shade){
    const cv=document.createElement('canvas');cv.width=cv.height=128
    const c=cv.getContext('2d')!,g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#fff');g.addColorStop(.34,'#ffffff9c');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,128,128);shade=new T.CanvasTexture(cv)
  }
  const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,map:shade,opacity}))
  p.position.set(x,y,z);p.rotation.x=-Math.PI/2;s.add(p);return p
}
