// Lossless byte transforms. No geometry is resampled or requantized.
const arrays={1:Uint8Array,2:Uint16Array,4:Uint32Array}

function restoreCurves(bytes){
  const count=(bytes.byteLength-16)/8
  const out=new ArrayBuffer(bytes.byteLength)
  new Uint8Array(out,0,16).set(bytes.subarray(0,16))
  const q=new Uint16Array(out,16)
  for(let j=0;j<4;j++){
    const lo=16+count*(j*2),hi=lo+count
    for(let k=0;k<count;k++){
      const v=bytes[lo+k]|(bytes[hi+k]<<8)
      q[4*k+j]=(v>>>1)^-(v&1)
    }
  }
  for(let start=0;start<q.length;start+=256){
    for(let pass=0;pass<3;pass++)
      for(let i=start+4;i<start+256;i++)q[i]+=q[i-4]
  }
  return out
}
export function recover(buffer,format,base){
  if(!format)return buffer
  const input=new Uint8Array(buffer)
  if(format==='curves')return restoreCurves(input)
  if(format!=='views')throw Error('Unknown packing version')
  const m=new DataView(buffer).getUint32(0,true)
  const plan=JSON.parse(new TextDecoder().decode(input.subarray(4,m+4)))
  const payload=input.subarray(m+4)
  const result=payload.slice()
  const shared=base&&new Uint8Array(base)
  for(const [at,length,word,stride,delta] of plan){
    if(!word){
      if(!shared)throw Error('Missing shared dress data')
      result.set(shared.subarray(stride,stride+length),at)
      continue
    }
    const laneSize=length/stride
    for(let lane=0;lane<stride;lane++){
      let k=at+lane*laneSize
      for(let i=at+lane;i<at+length;i+=stride)result[i]=payload[k++]
    }
    if(delta){
      const arr=new arrays[word](result.buffer,at,length/word)
      const step=stride/word
      for(let i=step;i<arr.length;i++){
        const v=arr[i]
        arr[i]=arr[i-step]+((v>>>1)^-(v&1))
      }
    }
  }
  return result.buffer
}
