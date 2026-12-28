import {read,tmp,src,out,qa,write,glb,sampler,encoded,linear,vector,uv,part,one,packed,rgb,kinds,grid,smoothIndices,subsampleStrips,ease,clamp,lerp,Batch} from './mesh.mjs'
import * as T from 'three'
import {handChannel} from '../../../Portal/src/tailor4Digits.ts'
import {fitGrip5} from '../../../Portal/src/hands5Grip.ts'
import path from 'node:path'
import {complexion,plane} from './skin.mjs'
import {reduceOutfit,wearPoint} from './wardrobe.mjs'

const rig=read(path.join(tmp,'rig.json'))
const batch=new Batch()
const portrait=glb('portrait'),groom=glb('groom')
const skin=await sampler(portrait.image('face_bc'),1024)
const face=portrait.mesh('Portrait')
const actorStats={inputs:{portrait:portrait.sha,groom:groom.sha}}
const bell=(x,y,w)=>Math.exp(-(((x-y)/w)**2))
function colourAt(i){
 const [x0,y0,z0]=vector(face.p,i),x=Math.abs(x0)*1000,y=y0*1000,z=z0*1000
 const base=skin(...uv(face.a.TEXCOORD_1,i)),pigment=vector(face.a._TINT,i)
 const front=ease(z,25,48)
 const cheek=bell(x,38,24)*bell(y,1608,18)*front
 const nose=bell(x,6,11)*bell(y,1593,7)*front
 const mouth=bell(x,5,18)*bell(y,1565,7.5)*front
 const eye=bell(x,35,17)*bell(y,1635,8)*front
 const shadow=1-.177*ease(y,1670,1690)-.08*ease(x,51,78)*ease(y,1592,1661)
 const grade=[1.06+.04*cheek+.027*mouth,1.01-.09*cheek-.077*mouth-.026*eye-.034*nose,1.03-.062*cheek-.056*mouth-.034*nose]
 return [0,1,2].map(k=>encoded(linear(base[k])*pigment[k]*grade[k]*shadow))
}
function muscles(item,i,pt){
 const t=item.target
 const at=(name,c)=>t[name]?.[3*i+c]||0
 const y=pt.pos[1]*1000
 const lift=ease(y,1635,1643)
 const limited=1-ease(y,1612,1623)
 pt.move=[at('Blink',0),at('Blink',1),at('Blink',2),at('Squint',1)]
 pt.pose=[at('Warmth',0)*limited,at('Warmth',1)*limited,at('Warmth',2)*limited,(at('BrowL',1)+at('BrowR',1))*lift]
 pt.chart=[at('LookUp',1),at('LookDown',1)].map(x=>clamp(Math.round(x*1e6+32768),0,65535))
 pt.band=4
 return pt
}
const colours=Array.from({length:face.n},(_,i)=>colourAt(i))
const faceIndex=smoothIndices(face,5500,{weld:true,limit:.045,features:i=>{
 const [r,g,b]=colours[i]
 return [.053*r,.056*g,.041*b,28*face.target.Blink[i*3+1],23*face.target.Warmth[i*3+1],
          14*face.target.Squint[i*3+1],.005*face.normals[3*i],.005*face.normals[3*i+1]]
}})
batch.submit('head','Portrait',faceIndex,i=>{
 const pt=muscles(face,i,part(face,i,kinds.skin,colours[i],one(4),plane(vector(face.p,i))))
 const x=pt.pos[0]*1000,y=-pt.pos[2]*1000,z=pt.pos[1]*1000
 const r=Math.max(1.,Math.hypot(x,y-6.))
 const front=ease((6.-y)/r,.21,.74)
 const floor=41.0-.113*(z-1500.)-.77*Math.max(0.,1526.-z)-front*5.0
 const d=r-floor
 const shift=(Math.max(0.,-d)+.25*13.8*Math.max(0.,1.-Math.abs(d)/13.8)**2)*ease(z,1496.,1517.)*(1.-ease(z,1535.,1558.))*ease(r,11.,21.)
 pt.pos[0]+=.001*x/r*shift
 pt.pos[1]-=.000061*shift
 pt.pos[2]-=.001*(y-6.)/r*shift
 pt.col=pt.col.map((c,j)=>c*(1.-(1.-ease(z,1518.,1537.))*[.057,.073,.069][j]))
 return pt
})
for(let j=0;j<2;j++){
 const n=j?'EyeR':'EyeL',center=rig.eyeCenters[j]
 for(const [name,kind,rows] of [['Limbus',kinds.iris,[0,8,16,23,27]],['White',kinds.white,[0,1,2,3,5,7,11,16,25,34]]]){
   const m=portrait.mesh(n+'_'+name)
   const idx=grid(0,64,name==='White'?34:27,18,rows)
   batch.submit('head',n+name,idx,i=>{
     const v=part(m,i,kind,name==='White'?rgb(0xedded4):rgb(0x756337),one(19+j))
     if(kind===kinds.iris)v.uv=[v.pos[0]/.006086,v.pos[1]/.005886]
     v.pos=v.pos.map((x,k)=>x+center[k])
     return v
   })
 }
}
for(const [name,target,paint] of [['LidMargin',302,0x331c1b],['Meniscus',132,0x96514b],['Lacrimal_Caruncle',48,0xae6760]]){
 const m=portrait.mesh(name),index=smoothIndices(m,target,{limit:.1})
 batch.submit('head',name,index,i=>{
    const v=part(m,i,kinds.dark,rgb(paint))
    return m.target.Blink?muscles(m,i,v):v
 })
}
// Coalesce the rooted brow fibres into two shaped, lightly arched tapering
// ridges. Keep the original brow and eyelid keys on each source segment.
{
 const brow=portrait.mesh('Brows')
 for(const s of [-1,1]){
   const pts=[]
   const count=31
   for(let j=0;j<=count;j++){
      const t=j/count,x=s*(.013+.041*t)
      let depth=0,y=0,ws=0,mx=-1,src=0
      for(let i=0;i<brow.n;i++){
         const r=bell(brow.p[i*3],x,.00187)
         if(r<.024)continue
         depth+=r*brow.p[i*3+2];y+=r*brow.p[i*3+1];ws+=r
         if(r>mx){mx=r;src=i}
      }
      depth/=ws;y/=ws
      const extent=(.00134+.00044*Math.sin(4.7*t))*(.28+.72*Math.sin(Math.PI*(.041+.919*t))**.39)
      for(let k=0;k<3;k++){
        const p=part(brow,src,kinds.brow,rgb(0x4d302a))
        p.pos=[x,y+(k-1)*extent,depth+.00072+.00014*(1-Math.abs(k-1))]
        p.normal=[s*.28,.096,.951]
        pts.push(muscles(brow,src,p))
      }
   }
   batch.submit('head','Brow '+s,grid(0,2,count,2,count),i=>pts[i])
 }
}
{
 const m=portrait.mesh('Lashes'),indices=[]
 for(let start=0;start+20<m.n;start+=21*7){
    for(const [a,b] of [[0,2],[2,4],[4,6]]){
       const i=start+a*3,j=start+b*3
       indices.push(i,i+1,j+1,i,j+1,j)
    }
 }
 batch.submit('head','Lashes',indices,i=>muscles(m,i,part(m,i,kinds.brow,rgb(0x281b1b))))
}
{
 const m=portrait.mesh('MouthInterior')
 batch.submit('head','Mouth',smoothIndices(m,72,{weld:true}),i=>{
   const p=part(m,i,kinds.dark,rgb(0x2d1417))
   p.pos=p.pos.map((x,k)=>x*m.node.scale[k]+m.node.translation[k])
   return p
 })
}
function hairPoint(m,i){
 const strand=vector(m.a._STRAND,i)
 const tex=uv(m.tex,i)
 const g=clamp(Math.sqrt(strand[0])*(.92+.076*Math.cos(strand[2])),.59,1.0)
 const pt=part(m,i,kinds.hair,rgb(0x392222).map(x=>x*g),one(4),[tex[0]*strand[1],tex[1]])
 if(m.name==='Crown'&&i<2375){
    const w=ease(-pt.pos[2],.008,.067)*ease(pt.pos[1],1.58,1.645)
    pt.pos[0]*=1.+.039*w
    pt.pos[1]+=.0038*w
    pt.pos[2]-=.0059*w
 }
 if(m.a._CHAIN){
    const [chain,t]=vector(m.a._CHAIN,i)
    const value=t*11
    const knots=[0,...rig.knots]
    let j=0
    while(j<2&&value>knots[j+1])j++
    const weight=clamp((value-knots[j])/(knots[j+1]-knots[j]))
    const prev=j===0?0:1+Math.round(chain)*3+j-1,next=1+Math.round(chain)*3+j
    pt.bone=packed([[prev,1-weight],[next,weight]])
 }
 return pt
}
{
 const m=groom.mesh('Crown')
 const start=m.props.fibre_strips[0]
 const cap={...m,indices:Uint32Array.from(Array.from(m.indices).slice(0,Array.from(m.indices).findIndex(v=>v>=start)))}
 const first=smoothIndices(cap,435,{limit:.08})
 const strip=subsampleStrips(m,(i,n,s)=>{
   if(n>100)return [37,17]
   if(i<13)return [4,10]
   return i%2===0?[4,s>30?9:6]:null
 })
 batch.submit('head','Crown',[...first,...strip],i=>hairPoint(m,i))
}
for(const [name,amount,kind,paint]of [['Camellia',825,kinds.petal,0xbc2131],['Petal',715,kinds.petal,0xdf343f],['Eardrops',360,kinds.pearl,0xf5e6ce],['Hairpin',740,kinds.gold,0xd7aa58]]){
 const m=groom.mesh(name),indices=smoothIndices(m,amount,{weld:true,limit:.075})
 batch.submit('head',name,indices,i=>{
   let colour=rgb(paint)
   if(m.a._PETAL)colour=colour.map((v,k)=>encoded(linear(v)*m.a._PETAL[i*3+k]))
   return part(m,i,kind,colour)
 })
}
{
 const m=groom.mesh('Waves')
 const idx=subsampleStrips(m,(j,n,s)=>j%3===0?[5,18]:[3,13])
 batch.submit('hair','Waves',idx,i=>hairPoint(m,i))
}
const clothes=glb('wardrobe'),night=glb('wardrobe-night'),ion=glb('wardrobe-ion')
for(const [group,model,left,held] of [
 ['left',night,true,false],['right',night,false,false],['machine',ion,false,false],
 ['brush',clothes,true,true],['palette',clothes,false,true]]){
 for(const node of model.info.nodes){
   const {zone,pigment}=node.extras
   const tool=held&&zone===(left?'Brush':'Palette')
   if(!tool&&zone!==(left?'LeftHand':'RightHand'))continue
   const m=model.mesh(node.name)
   if(tool){
      const indices=reduceOutfit(m,'Atelier')
      if(indices.length)batch.submit(group,node.name,indices,i=>wearPoint(m,i))
      continue
   }
   let weights=null
   const obj=new T.Mesh(new T.BufferGeometry());obj.userData=node.extras
   const d=obj.geometry
   d.setAttribute('position',new T.BufferAttribute(m.p.slice(),3))
   d.setAttribute('normal',new T.BufferAttribute(m.normals.slice(),3))
   d.setAttribute('uv',new T.BufferAttribute(m.tex,2))
   d.setIndex(new T.BufferAttribute(m.indices,1))
   if(held){
     const grip=m.target[left?'BrushGrip':'PaletteGrip']
     for(let k=0;k<grip.length;k++)d.attributes.position.array[k]+=grip[k]
     fitGrip5(obj,d);d.computeVertexNormals()
   }else weights=handChannel([obj],false,false).array
   m.p=d.attributes.position.array;m.normals=d.attributes.normal.array
   const target=({Dermis:1150,Nail:180,Pearl:36,Gilt:118,Alloy:1150,Diode:180})[pigment]
   if(!target)throw Error('Unknown hand region '+pigment)
   const idx=smoothIndices(m,target,{weld:false,limit:.084})
   batch.submit(group,node.name,idx,i=>{
      const pt=wearPoint(m,i)
      if(weights){
         let rest=1023;const member=[]
         for(let k=0;k<3;k++){
            const code=weights[i*3+k],mask=code&1023
            if(mask){member.push([21+(code>>>10),mask]);rest-=mask}
         }
         if(member.length){
           if(rest>0)member.push([left?8:12,rest])
           pt.bone=packed(member)
         }
      }
      return pt
   })
 }
}
actorStats.asset=batch.bake('actor.bin',{rig,size:256,portrait:1},await complexion(face,groom,skin,colours))
write(path.join(qa,'actor.json'),actorStats)
