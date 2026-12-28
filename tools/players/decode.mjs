// Asset decoder for the mobile cast. No work or requests until cast.request().
const magic=0x35524c50
// Minimal zlib/DEFLATE reader for iOS and embedded WebViews without
// DecompressionStream. Canonical prefix tables run only on local scene files.
function unpack(stored,n){
 const src=new Uint8Array(stored,8),out=new Uint8Array(n)
 if(src[0]!==120||((src[0]<<8)+src[1])%31!==0||(src[1]&32))throw Error('Unsupported player compression')
 let at=16,p=0
 function bits(count){
   const byte=at>>>3
   if(byte>=src.length)throw Error('Truncated player stream')
   const word=src[byte]|(src[byte+1]<<8)|(src[byte+2]<<16)
   const r=(word>>>(at&7))&((1<<count)-1)
   at+=count
   return r
 }
 function table(lengths){
   const n=Math.max(...lengths),size=1<<n
   const next=new Uint16Array(16),count=new Uint16Array(16),data=new Uint16Array(size)
   for(const d of lengths)if(d)count[d]++
   for(let k=1;k<=n;k++)next[k]=(next[k-1]+count[k-1])<<1
   for(let i=0;i<lengths.length;i++){
      const k=lengths[i]
      if(k===0)continue
      let v=next[k]++,code=0
      for(let j=0;j<k;j++){code=(code<<1)|(v&1);v>>>=1}
      for(let j=code;j<size;j+=1<<k)data[j]=(i<<4)|k
   }
   return ()=>{
      const sym=data[bits(n)],len=sym&15
      if(!len)throw Error('Invalid player data')
      at+=len-n
      return sym>>>4
   }
 }
 const lengths=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258]
 const distances=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577]
 let last=0
 while(!last){
   last=bits(1)
   const kind=bits(2)
   if(kind===0){
      at=(at+7)&~7
      const size=bits(16)
      if((size^bits(16))!==65535||p+size>n)throw Error('Invalid player block')
      out.set(src.subarray(at/8,at/8+size),p);p+=size;at+=size*8
      continue
   }
   let symbol,distance
   if(kind===1){
      symbol=table(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8))
      distance=table(Array(32).fill(5))
   }else if(kind===2){
      const nL=bits(5)+257,nD=bits(5)+1,nC=bits(4)+4
      const order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]
      const c=new Uint8Array(19)
      for(let i=0;i<nC;i++)c[order[i]]=bits(3)
      const next=table(c),all=[]
      while(all.length<nL+nD){
         const v=next()
         if(v<16){all.push(v);continue}
         let size=v===16?3+bits(2):v===17?3+bits(3):11+bits(7)
         const prior=v===16?all[all.length-1]:0
         while(size--)all.push(prior)
      }
      if(all.length!==nL+nD)throw Error('Invalid code table')
      symbol=table(all.slice(0,nL));distance=table(all.slice(nL))
   }else throw Error('Invalid deflate block')
   for(;;){
     const v=symbol()
     if(v===256)break
     if(v<256){if(p>=n)throw Error('Invalid decoded length');out[p++]=v;continue}
     const id=v-257
     if(id>28)throw Error('Invalid distance code')
     let len=lengths[id]+bits(id<8||id===28?0:(id>>2)-1)
     const code=distance(),back=distances[code]+bits(code<4?0:(code>>1)-1)
     if(code>=30||back>p||p+len>n)throw Error('Invalid player reference')
     while(len--){out[p]=out[p-back];p++}
   }
 }
 if(n!==p)throw Error('Incomplete player data')
 let a=1,b=0
 for(let i=0;i<out.length;i++){
   a=(a+out[i])%65521;b=(b+a)%65521
 }
 if(((b<<16)|a)!==new DataView(stored).getInt32(stored.byteLength-4))throw Error('Damaged player data')
 return out.buffer
}
export async function decode(raw,force=false){
 const prefix=new DataView(raw)
 if(prefix.getUint32(0,true)!==magic)throw Error('Invalid PLR5 asset')
 const size=prefix.getUint32(4,true)
 if(size<32||size>8000000)throw Error('Unsupported PLR5 asset')
 let data
 if(!force&&typeof DecompressionStream==='function'){
   try{
     const d=new Blob([new Uint8Array(raw,8)]).stream().pipeThrough(new DecompressionStream('deflate'))
     data=await new Response(d).arrayBuffer()
   }catch{}
 }
 if(!data)data=unpack(raw,size)
 if(data.byteLength!==size)throw Error('Wrong PLR5 length')
 const length=new DataView(data).getUint32(0,true)
 const text=new Uint8Array(data,4,length)
 const meta=JSON.parse(typeof TextDecoder==='function'?new TextDecoder().decode(text):String.fromCharCode(...text))
 return {meta,data,base:length+4}
}
export function model(pack){
 const {meta,data,base}=pack
 const {n,m,stride:s}=meta
 if(n<=0||n>65535||s!==40||m%3!==0)throw Error('Bad mesh table')
 const src=new Uint8Array(data,base)
 const v=new Uint8Array(n*s)
 for(let j=0;j<s;j++){
   const diff=j<9||j===22||j===24||j===26||j===28
   let sum=0
   for(let i=0;i<n;i++){
      const b=src[j*n+i]
      sum=diff?(sum+b)&255:b
      v[i*s+j]=sum
   }
 }
 const idx=new Uint16Array(m)
 let last=0
 for(let i=0;i<m;i++){
    const k=n*s+i
    last=(last+src[k]+(src[k+m]<<8))&65535
    if(last>=n)throw Error('Invalid player index')
    idx[i]=last
 }
 const atlas=meta.size?src.subarray(n*s+2*m):null
 if(atlas&&atlas.length!==meta.size*meta.size*(meta.portrait?2.5:1))throw Error('Missing weave atlas')
 return {meta,v,idx,atlas}
}
function deplane(pack,addr,n,w){
 const a=new Uint8Array(pack.data,pack.base+addr,n*w*2),values=new Int16Array(n*w)
 const v=new Int16Array(w)
 for(let i=0;i<n*w;i++){
   const x=a[i]|a[i+n*w]<<8
   const d=(x>>>1)^-(x&1)
   v[i%w]+=d
   values[i]=v[i%w]+(i>=w?values[i-w]:0)
 }
 return values
}
function channel(pack,record,n){
 if(!record)return null
 const {width,rank}=record
 const mean=new Float32Array(pack.data,pack.base+record.origin,width)
 const q=new Int8Array(pack.data,pack.base+record.weights,width*rank)
 const scales=new Float32Array(pack.data,pack.base+record.scales,rank)
 const coeff=deplane(pack,record.coeff,n,rank)
 const x=new Float32Array(width)
 let ticks,indices,correction
 if(record.fix){
    const [count,k,c,v]=record.fix
    ticks=new Uint32Array(pack.data,pack.base+k,n+1)
    indices=new Uint16Array(pack.data,pack.base+c,count)
    correction=new Int16Array(pack.data,pack.base+v,count)
 }
 return {x,evaluate(a,b,t){
    x.set(mean)
    let cursor=0
    for(let i=0;i<rank;i++){
       const z=coeff[rank*a+i],gain=(z+(coeff[rank*b+i]-z)*t)*scales[i]
       for(let j=0;j<width;j++)x[j]+=gain*q[cursor++]
    }
    if(ticks){
       const sa=(1-t)/32000,sb=t/32000
       for(let j=ticks[a];j<ticks[a+1];j++)x[indices[j]]+=sa*correction[j]
       for(let j=ticks[b];j<ticks[b+1];j++)x[indices[j]]+=sb*correction[j]
    }
    return x
 }}
}
export function take(pack){
 const {meta,data,base}=pack,n=meta.frames
 if(meta.width!==105||meta.hz!==30||n<2||n>512)throw Error('Unsupported motion')
 const rec={meta,body:deplane(pack,meta.body,n,meta.width)}
 for(const key of ['left','right','hair','train','cuff','fingers'])rec[key]=channel(pack,meta[key],n)
 if(meta.sun!==undefined)rec.sun=new Int16Array(data,base+meta.sun,n*3)
 return rec
}
