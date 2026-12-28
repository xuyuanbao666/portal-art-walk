import * as T from 'three'
const tau=2*Math.PI

// Sort solid batches by azimuth once. A circular index buffer lets an oblique
// portal camera skip the longest hidden arc without splitting a single draw.
// Bounds cover the actual triangles, including triangles crossing sector edges.
export function cullArcs(mesh:T.Mesh){
  const g=mesh.geometry, index=g.getIndex()
  if(!index||index.count<24000)return
  g.computeBoundingBox()
  const box=g.boundingBox!
  if(box.min.x>-3||box.max.x<3||box.min.z>-3||box.max.z<3)return
  const pos=g.getAttribute('position'),count=index.count, n=28
  const boxes=Array.from({length:n},()=>new T.Box3())
  const groups=Array.from({length:n},()=>[] as number[])
  const p=new T.Vector3()
  for(let i=0;i<count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    const bucket=Math.floor((Math.atan2(pos.getX(a),-pos.getZ(a))/tau+1)*n)%n
    const bounds=boxes[bucket]
    bounds.expandByPoint(p.fromBufferAttribute(pos,a))
    bounds.expandByPoint(p.fromBufferAttribute(pos,b))
    bounds.expandByPoint(p.fromBufferAttribute(pos,c))
    groups[bucket].push(a,b,c)
  }
  const flat=index.array instanceof Uint16Array?new Uint16Array(count*2):new Uint32Array(count*2)
  const ends:number[]=[]
  let off=0
  for(let j=0;j<n;j++){
    flat.set(groups[j],off)
    off+=groups[j].length
    ends.push(off)
    boxes[j].expandByScalar(.32)
  }
  flat.set(flat.subarray(0,count),count)
  g.setIndex(new T.BufferAttribute(flat,1))
  g.setDrawRange(0,count)
  const frustum=new T.Frustum(), m=new T.Matrix4()
  mesh.onBeforeRender=(_r,_s,cam)=>{
    m.multiplyMatrices(cam.matrixWorldInverse,mesh.matrixWorld)
    frustum.setFromProjectionMatrix(m.premultiply(cam.userData.apertureProjection??cam.projectionMatrix))
    let run=0,cut=0,start=0,first=0
    for(let i=0;i<n;i++){
      const a=i===0?0:ends[i-1]
      if(ends[i]===a)continue
      if(frustum.intersectsBox(boxes[i]))run=0
      else{
        run+=ends[i]-a
        if(run===ends[i])first=run
        if(run>cut){cut=run;start=ends[i]}
      }
    }
    if(first<count&&run+first>cut){cut=run+first;start=first}
    g.setDrawRange(start===count?0:start,count-cut)
  }
}

