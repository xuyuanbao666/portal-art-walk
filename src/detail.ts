import * as T from 'three'
import {MeshoptSimplifier} from 'meshoptimizer'
import {weave5Indices} from './weave5Lod.ts'

// Reduce only the index buffer. UV seams, shape-key deltas, cloth cage bindings
// and tangents all keep their original vertex IDs. No remeshing on a crossing.
const stores=[new WeakMap<T.BufferGeometry,T.BufferGeometry>(),new WeakMap<T.BufferGeometry,T.BufferGeometry>()]
function proxy(g:T.BufferGeometry,far:boolean){
 const cache=stores[+far]
 if(cache.has(g))return cache.get(g)!
 const data=g.getAttribute('position')
 if(!g.index||g.index.count<3600||!data||!(data instanceof T.BufferAttribute))return g
 const cloth=!!g.getAttribute('_dart')
 // Keep both sides of an embroidered seam pinned to the same original
 // edge. The outer range represents a figure in an inner doorway.
 const rate=far?(cloth?.174:.136):.39
 const [simple]=MeshoptSimplifier.simplify(
   new Uint32Array(g.index.array),new Float32Array(data.array),3,
   3*Math.round(g.index.count*rate/3),far?.004:.00225,cloth?['LockBorder']:[])
 const indices=cloth?weave5Indices(g,simple,far):simple
 if(indices.length>.92*g.index.count)return g
 const coarse=new T.BufferGeometry()
 for(const [key,attr] of Object.entries(g.attributes))coarse.setAttribute(key,attr)
 coarse.morphAttributes=g.morphAttributes;coarse.morphTargetsRelative=g.morphTargetsRelative
 coarse.boundingBox=g.boundingBox;coarse.boundingSphere=g.boundingSphere
 coarse.setIndex(new T.BufferAttribute(data.count>65534?indices:new Uint16Array(indices),1))
 cache.set(g,coarse);return coarse
}

export async function detail(root:T.Group){
 if(!MeshoptSimplifier.supported)return (_distance:number)=>{}
 await MeshoptSimplifier.ready
 const parts:{m:T.Mesh,high:T.BufferGeometry,low:T.BufferGeometry,tiny:T.BufferGeometry}[]=[]
 const still:T.Mesh[]=[]
 root.traverse(obj=>{
  const m=obj as T.Mesh
  if(!m.isMesh||(!m.geometry.getAttribute('_dart')&&['Silk','Wisps','Satin'].includes(m.name)))return
  if(['Lashes','Lacrimal_Caruncle','EyeL_glaze','EyeR_glaze','MouthInterior'].includes(m.name))still.push(m)
  const low=proxy(m.geometry,false),tiny=proxy(m.geometry,true)
  if(low!==m.geometry||tiny!==m.geometry)parts.push({m,high:m.geometry,low,tiny})
 })
 let level=0
 root.userData.detailReport=()=>({distant:level>0,level,meshes:parts.length,
   remote:parts.reduce((n,v)=>n+v.tiny.index!.count/3,0),
   high:parts.reduce((n,v)=>n+v.high.index!.count/3,0),far:parts.reduce((n,v)=>n+v.low.index!.count/3,0)})
 return (d:number)=>{
  const next=d>(level===2?8.01:8.52)?2:d>(level===0?6.35:5.7)?1:0
  if(next===level)return
  level=next
  for(const {m,low,high,tiny} of parts)m.geometry=next===2?tiny:next===1?low:high
  for(const mesh of still)mesh.visible=level===0
 }
}
