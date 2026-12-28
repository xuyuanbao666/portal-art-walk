import {glb,Batch,write,qa,src} from './mesh.mjs'
import {reduceOutfit,wearPoint,weave} from './wardrobe.mjs'
import path from 'node:path'
import assert from 'node:assert/strict'
const stats=[]
for(const [id,key] of ['Atelier','Night','Court','Ink','Ion'].entries()){
  const model=glb('wardrobe'+(id?'-'+key.toLowerCase():''))
  const mesh=new Batch()
  for(const node of model.info.nodes){
    const {zone,pigment}=node.extras
    if(zone.endsWith('Hand')||zone==='Brush'||zone==='Palette')continue
    const shape=model.mesh(node.name)
    const faces=reduceOutfit(shape,key)
    if(!faces.length)continue
    mesh.submit('dress',shape.name,faces,i=>wearPoint(shape,i))
  }
  const texture=await weave(model,key)
  stats.push({input:model.sha,...mesh.bake('dress'+id+'.bin',{size:256,style:id},texture)})
}
write(path.join(qa,'costumes.json'),stats)
