import path from 'node:path'
import {read,src,encoded,linear,kinds,part,packed,grid,clamp,smoothIndices,uv} from './mesh.mjs'
const types=['','Dermis','','','Gilt','Silk','Satin','Lace','Petal','Pearl','Paint','Diode','Ink','Nail','Alloy','Leather']
const patterns=new Map()
function shapeOf(style){
 if(!patterns.has(style)){
   const q=read(path.join(src,'atelier/wardrobe-build/'+style+'.json'))
   const groups=new Map()
   for(const x of q){
     if(x.chart?.[0]==='control')continue
     const key=x.zone+'_'+types[x.kind]
     if(!groups.has(key))groups.set(key,[])
     groups.get(key).push(x)
   }
   patterns.set(style,groups)
 }
 return patterns.get(style)
}
function resolve(zone,paint,i,n,m,style){
 if(zone==='Neck')return [26,12]
 if(zone==='Bodice'){
    if(paint==='Silk')return [40,22]
    if(paint==='Satin')return [3,15]
    if(paint==='Lace')return [48,3]
    if(paint==='Gilt'){
       if(m===88)return i===2?[3,36]:null
       if(m===36)return null
       if(m===220)return [3,49]
       if(m===24)return [3,9]
       return [4,2]
    }
    if(paint==='Diode')return m===50?[3,21]:m===18?[3,9]:[4,2]
    if(paint==='Alloy')return n===48?[22,4]:[4,3]
    if(paint==='Pearl')return [4,2]
 }
 if(zone==='Train'){
    if(paint==='Silk')return [34,23]
    if(paint==='Satin')return n===48?[12,23]:[3,10]
    if(paint==='Gilt')return m===72||m===256?null:[3,10]
    if(paint==='Lace')return null
    if(paint==='Diode')return null
 }
 if(zone==='Belt'){
   if(paint==='Satin')return [31,m===13?5:1]
   if(paint==='Silk')return [7,4]
   if(paint==='Petal')return [4,2]
 }
 if(zone==='Collier')return n===7?[4,2]:m===52?[3,24]:[5,4]
 if(zone.endsWith('Yoke'))return [9,6]
 if(zone.endsWith('Plate'))return paint==='Diode'?[3,5]:[7,4]
 if(zone.endsWith('Sleeve')){
    if(n===72&&m===48)return [20,26]
    if(paint==='Satin')return n===72&&m===3?[20,1]:null
    if(paint==='Lace')return null
    if(m===60)return null
    if(n===6&&m===4)return i%3===1?null:[3,2]
    return [4,3]
 }
 if(zone.endsWith('Leg'))return [10,12]
 if(zone.endsWith('Shoe')){
   if(paint==='Leather')return m===39?[14,12]:n===80?[14,2]:[9,Math.min(m,3)]
   if(paint==='Gilt'||paint==='Diode')return m===80?[3,15]:m===36?[3,9]:m===18?[3,4]:[5,3]
   if(paint==='Pearl'||paint==='Satin')return [4,3]
 }
 if(zone==='Brush'){
   if(paint==='Paint')return n===18?[7,11]:n===28?[7,7]:i%3===0?[3,3]:null
   return [7,m>2?2:1]
 }
 if(zone==='Palette'){
   if(paint==='Paint')return n===88?[32,m===12?3:m===6?2:1]:[7,1]
   if(paint==='Pearl')return [6,3]
   if(paint==='Gilt')return [3,32]
 }
 throw Error([style,zone,paint,i,n,m].join('/'))
}
export function reduceOutfit(part,style){
  const {zone,pigment}=part.props
  if(zone==='Belt'&&(pigment==='Gilt'||pigment==='Pearl')){
     return smoothIndices(part,pigment==='Gilt'?755:270,{weld:true,limit:.055})
  }
  const grids=shapeOf(style).get(zone+'_'+pigment)
  if(!grids)throw Error('No shape '+part.name)
  let at=0
  const result=[]
  for(const [i,{n,m}]of grids.entries()){
    const r=resolve(zone,pigment,i,n,m,style)
    if(r)result.push(...grid(at,n,m,r[0],r[1]))
    at+=(n+1)*(m+1)
  }
  if(at!==part.n)throw Error('Bad grid '+part.name+' '+at+'/'+part.n)
  return result
}
export function wearPoint(m,i){
 const {pigment,zone}=m.props
 const a=m.a._DART,band=a[4*i+3]
 const mix=[]
 for(let k=0;k<3;k++){
    const v=a[i*4+k],weight=v&2047
    if(weight)mix.push([v>>>11,weight])
 }
 const kind=kinds[pigment.toLowerCase()]??({Gilt:kinds.gold,Dermis:kinds.skin})[pigment]
 let col=[0,1,2].map(j=>encoded(m.a.COLOR_0[4*i+j]/255))
 const pt=part(m,i,kind,col,packed(mix),kind===7||kind===8?uv(m.tex,i):[0,0])
 if(zone==='Bodice'&&pigment==='Silk'){
    pt.band=6
    pt.chart=[Math.round((i%117)*65535/116),Math.round(Math.floor(i/117)*65535/60)]
 }
 if(zone==='Neck'){
    // Continue the face texture's warm undertones below the lower jaw.
    const [a,b,c]=pt.pos,x=a*1000,y=b*1000,z=c*1000
    const G=(u,v,w)=>Math.exp(-(((u-v)/w)**2))
    const near=clamp((z+7.)/32.)
    const centre=1425.+.128*Math.abs(x)-4.*Math.sin(Math.abs(x)/24.)
    const collar=near*G(y,centre,6.4)*G(Math.abs(x),59,47)
    const hollow=near*G(y,centre+11.,8.2)*G(Math.abs(x),58.,41.)
    const strap=near*G(Math.abs(x),8.+.272*(y-1424.),8.6)*G(y,1480.,54.)
    const under=clamp((y-1468.)/54.)
    pt.pos[2]+=.0011*collar-.0007*hollow+.00074*strap
    pt.pos[0]*=1.+.037*G(y,1481.,22.)
    pt.col=col.map((x,j)=>x*[1.,.95,.956][j]*(1.+.05*collar-.067*hollow+.038*strap-.207*under))
 }
 if(zone.endsWith('Shoe'))pt.band=5
 if(band){
    pt.band=band
    pt.chart=[m.a._DRAPE[2*i],m.a._DRAPE[2*i+1]]
    if(zone==='Train'&&m.props.style==='Ink'&&((pigment==='Gilt'&&i>=6670)||(pigment==='Satin'&&i>=3577))){
       const angle=(pt.chart[0]/65535-.5)*Math.PI*2
       const d=clamp((pt.chart[1]/65535-.025)/.22)*.009
       pt.pos[0]+=d*Math.sin(angle);pt.pos[2]+=d*Math.cos(angle)
    }
 }
 return pt
}
export async function weave(g,style,size=256){
 const planes=[]
 for(const name of ['Silk','Satin']){
    const {data,info}=await g.image(style+'-'+name).resize(size,size,{fit:'fill'}).raw().toBuffer({resolveWithObject:true})
    let value=Array.from({length:size*size},(_,i)=>{
      const k=i*info.channels
      return .28*data[k]+.61*data[k+1]+.11*data[k+2]
    })
    const sorted=value.slice().sort((a,b)=>a-b)
    const floor=sorted[Math.floor(value.length*.008)],high=sorted[Math.floor(value.length*.994)]
    planes.push(value.map(x=>Math.round(15*clamp((x-floor)/(high-floor)))))
 }
 return Buffer.from(planes[0].map((x,i)=>x|(planes[1][i]<<4)))
}
