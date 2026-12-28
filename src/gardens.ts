import * as T from 'three'
import {footlight,litter} from './gardens/thresholds'
import {paints,type Frame,type Maps} from './gardens/atelier'
import {saintRemy} from './gardens/saintRemy'
import {giverny} from './gardens/giverny'
import {shan} from './gardens/shan'
import {ukiyo} from './gardens/ukiyo'

export async function gardens(i:number,s:T.Scene):Promise<Frame> {
  const build=(create:(scene:T.Scene,maps:Maps)=>Frame,maps:Maps,style:1|2|5|6):Frame=>{
    const update=create(s,maps)
    const glow=footlight(s,style,maps)
    litter(s,style)
    return (t,c)=>{update(t,c);glow(t)}
  }
  if(i===1)return build(saintRemy,await paints('nuit','paint','cypress'),1)
  if(i===2)return build(giverny,await paints('giverny','paint','leaves','blossom'),2)
  if(i===5)return build(shan,await paints('paper','wood','wash','ink'),5)
  if(i===6)return build(ukiyo,await paints('print','wood','sakura'),6)
  throw new RangeError('Unsupported garden world '+i)
}
