import type * as T from 'three'

type Stripe={start:number,width:number,rows:number[],court:boolean}
const tags=new WeakMap<T.BufferGeometry,Stripe[]>()
type Group={zone:string,pigment:string,count:number,style:string}
const range=(n:number)=>Array.from({length:n+1},(_,i)=>i)

/** Remember panel boundaries before material merging discards them. Only
 * the index buffers of these parametric sheets need a different reduction.
 * Other triangles continue through the ordinary meshoptimizer pass. */
export function markWeave5Geometry(geometry:T.BufferGeometry,parts:Group[]){
 let offset=0
 const patches:Stripe[]=[]
 for(const {zone,pigment,count,style} of parts){
   const grid=(start:number,width:number,height:number)=>{
     patches.push({start:offset+start,width,rows:range(height),court:style==='Court'})
   }
   if(zone==='Train'){
     if(pigment==='Silk'&&count===12994){
       grid(0,88,72);grid(6497,88,72)
     }
     if(pigment==='Satin'&&(count===3577||count===4117))grid(0,48,72)
   }else if(zone==='LeftSleeve'||zone==='RightSleeve'){
     if((pigment==='Silk'||pigment==='Alloy')&&(count===3577||count===6139))grid(0,72,48)
     if(pigment==='Satin'&&[803,1022,1462].includes(count)){
       grid(0,72,6)
       if(count!==803)grid(511,72,2)
       if(count===1462)for(let i=0;i<8;i++)grid(730+i*55,4,10)
       grid(count-292,72,3)
     }
   }
   offset+=count
 }
 if(patches.length&&offset===geometry.getAttribute('position').count)tags.set(geometry,patches)
}

/** A material-space decimation keeps sleeve rings on their own transport
 * rows, aligns the cuff with its facing, and samples all three skirt panels
 * at the exact same heights. No extra draw calls or runtime remeshing. */
export function weave5Indices(geometry:T.BufferGeometry,indices:Uint32Array,far:boolean){
 const patches=tags.get(geometry)
 if(!patches)return indices
 const marked=new Uint8Array(geometry.getAttribute('position').count)
 const output:number[]=[]
 for(const patch of patches){
   const {width,start}=patch,span=width+1,height=patch.rows.length-1
   const train=height===72
   marked.fill(1,start,start+span*(height+1))
   const rows=train?patch.rows.filter(v=>v%(far?3:2)===0):
      height===48?patch.rows.filter(v=>!far||v<18||v>41||v%2===0):patch.rows
   for(let v=1;v<rows.length;v++){
     const prev=start+rows[v-1]*span,next=start+rows[v]*span
     const puff=patch.court&&height===48
     const step=train?(far?2:1):width===4||patch.court&&height===2||puff&&rows[v]<=15?1:2
     if(puff&&rows[v]===16){
       // Stitch a fine row of the puff to the coarser sleeve without
       // T-junctions. The first sixteen rows carry eight narrow facing strips.
       for(let u=0;u<width;u+=2){
         const a=next+u,b=prev+u
         output.push(a,a+2,b+1,a,b+1,b,a+2,b+2,b+1)
       }
       continue
     }
     for(let u=0;u<width;u+=step){
       output.push(next+u,next+u+step,prev+u+step,next+u,prev+u+step,prev+u)
     }
   }
 }
 for(let j=0;j<indices.length;j+=3){
   if(!marked[indices[j]])output.push(indices[j],indices[j+1],indices[j+2])
 }
 return Uint32Array.from(output)
}

