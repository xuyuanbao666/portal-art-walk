import {bytes5} from './data5.ts'
import type * as T from 'three'

// 624 offsets and 98 affine transforms about the rest elbows. Each 3x4
// transform occupies three RGBA texels in the same nearest-filtered texture.
export const WEAVE_WIDTH=624*3+98*12
export const WEAVE_HEIGHT=13
type Clip={room:number,first:number,count:number,bodyRows:number,armRows:number,vt:number,ee:number}
type Header={
 version:5,frames:number,width:number,controls:number,rows:number,shift:number,
 basis:number,origin:number,clips:Clip[],fps:number,format:string,motion:string
}
let data:Int16Array|undefined
let meta:Header|undefined
let loading:Promise<void>|undefined
export function weave5Header(){return meta}
export async function decodeWeave5(raw:ArrayBuffer){
 const head=new DataView(raw)
 if(head.byteLength<10||head.getUint32(0)!==0x57564535)throw Error('Invalid WVE5 signature')
 const size=head.getUint32(4,true)
 if(!size||size>65536||8+size>=raw.byteLength)throw Error('Invalid WVE5 header')
 const h:Header=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,8,size)))
 if(h.version!==5||h.fps!==60||h.frames!==7694||h.width!==WEAVE_WIDTH||h.controls!==624||
    h.rows!==98||h.shift!==20000||h.basis!==16384||h.origin!==16000||h.clips.length!==12||
    h.format!=='zigzag-i16-delta2-byteplanes-zlib')throw Error('Incompatible WVE5 topology')
 let first=0
 for(const [room,clip] of h.clips.entries()){
   if(clip.room!==room||clip.first!==first||!Number.isInteger(clip.count)||clip.count<2||clip.count%2)
      throw Error('Invalid weave clip '+room)
   first+=clip.count
 }
 if(h.frames!==first)throw Error('Incomplete WVE5 choreography')
 const input=new Blob([new Uint8Array(raw,size+8)]).stream().pipeThrough(new DecompressionStream('deflate'))
 const bytes=new Uint8Array(await new Response(input).arrayBuffer())
 const n=h.frames*h.width
 if(bytes.length!==2*n)throw Error('Truncated WVE5 payload')
 const values=new Int16Array(n),velocity=new Int16Array(WEAVE_WIDTH)
 // Traverse contiguous cache lines while reversing the byte shuffle,
 // signed zigzag coding and temporal second differences.
 for(let i=0;i<n;i+=WEAVE_WIDTH)for(let k=0;k<WEAVE_WIDTH;k++){
   const j=i+k,z=bytes[j]|(bytes[j+n]<<8)
   velocity[k]+=(z>>>1)^-(z&1)
   values[j]=velocity[k]+(i?values[j-WEAVE_WIDTH]:0)
 }
 data=values;meta=h
}
export async function loadWeave5(){
 if(data)return
 if(!loading)loading=bytes5('motion/weave5.bin').then(decodeWeave5)
 await loading
}
export function sampleWeave5(room:number,phase:number,output:Float32Array){
 const track=meta?.clips[room]
 if(!data||!track)return false
 const local=(phase-Math.floor(phase))*track.count
 const i=Math.floor(local),w=local-i
 const a=(track.first+i)*WEAVE_WIDTH,b=(track.first+(i+1)%track.count)*WEAVE_WIDTH
 let j=0
 for(;j<1872;j++)output[j]=(data[a+j]+w*(data[b+j]-data[a+j]))/20000
 for(let r=0;r<98;r++){
   for(let d=0;d<12;d++,j++)output[j]=(data[a+j]+w*(data[b+j]-data[a+j]))/(d<9?16384:16000)
 }
 return true
}
export function putWeave5Rows(texture:Float32Array,frame:Float32Array){
 for(let r=0;r<98;r++){
   const src=1872+r*12,start=4*((78+(r>>3))*25+3*(r&7))
   for(let k=0;k<3;k++){
     const j=src+3*k,dst=start+4*k
     texture[dst]=frame[j];texture[dst+1]=frame[j+1];texture[dst+2]=frame[j+2]
     texture[dst+3]=frame[src+9+k]
   }
 }
 texture[4*(78*25+24)+3]=1
}
export const sleeveDrape5=/*glsl*/ `
vec3 sleeveBasis(vec3 p, inout vec3 n, float v, int section){
 int r=(section-2)*49+int(clamp(floor(v*48.+.5),0.,48.));
 ivec2 at=ivec2(3*(r%8),78+r/8);
 vec4 x=texelFetch(wardrobeField,at,0),y=texelFetch(wardrobeField,at+ivec2(1,0),0);
 vec4 z=texelFetch(wardrobeField,at+ivec2(2,0),0);
 vec3 elbow=vec3(section==2?.269:-.269,1.099,.004);
 // Cofactors are the inverse transpose up to normalization. Preserve the
 // fabric normals even where an elbow compresses one radial axis.
 n=normalize(mat3(cross(y.xyz,z.xyz),cross(z.xyz,x.xyz),cross(x.xyz,y.xyz))*n);
 return mat3(x.xyz,y.xyz,z.xyz)*(p-elbow)+vec3(x.w,y.w,z.w);
}
`
// Raise the two stitched tails of the Ink bow above the pleated train.
// Both the stored GLB and other instances of this mesh remain immutable.
export function fitInkRibbon(mesh:T.Mesh){
 const d=mesh.userData
 if(!mesh.isMesh||d.style!=='Ink'||d.zone!=='Train')return
 const start=d.pigment==='Satin'?3577:d.pigment==='Gilt'?6670:-1
 const g=mesh.geometry
 if(start<0||g.getAttribute('position').count!==(start===3577?4117:7126))return
 const copy=g.clone()
 const uv=copy.getAttribute('_drape'),p=copy.getAttribute('position')
 for(let i=start;i<p.count;i++){
   const angle=(uv.getX(i)-.5)*2*Math.PI
   const lift=.009*Math.max(0,Math.min(1,(uv.getY(i)-.025)/.22))
   p.setXYZ(i,p.getX(i)+lift*Math.sin(angle),p.getY(i),p.getZ(i)+lift*Math.cos(angle))
 }
 mesh.geometry=copy
}

