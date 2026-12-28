// WebGL 1 fallback when the device lacks floating vertex textures.
// It evaluates the very same cloth field and DQ palette on equipped vertices.
function transform(P,o,f,c,at){
 const a=c[at],first=(a>>>10)*8,g=a&1023
 let x=f[first]*g,y=f[first+1]*g,z=f[first+2]*g,w=f[first+3]*g
 let X=f[first+4]*g,Y=f[first+5]*g,Z=f[first+6]*g,W=f[first+7]*g
 for(let j=1;j<3;j++){
   const b=c[at+j],h=b&1023
   if(!h)break
   const k=(b>>>10)*8
   const sign=f[first]*f[k]+f[first+1]*f[k+1]+f[first+2]*f[k+2]+f[first+3]*f[k+3]
   const h0=sign<0?-h:h
   x+=f[k]*h0;y+=f[k+1]*h0;z+=f[k+2]*h0;w+=f[k+3]*h0
   X+=f[k+4]*h0;Y+=f[k+5]*h0;Z+=f[k+6]*h0;W+=f[k+7]*h0
 }
 const s=2/Math.max(1,x*x+y*y+z*z+w*w)
 for(let j=1;j>=0;j--){
    const i=o+j*3,u=P[i],v=P[i+1],d=P[i+2]
    const q=y*d-z*v+w*u+(j?0:X),r=z*u-x*d+w*v+(j?0:Y),t=x*v-y*u+w*d+(j?0:Z)
    P[i]+=s*(y*t-z*r+(j?0:w*X-W*x))
    P[i+1]+=s*(z*q-x*t+(j?0:w*Y-W*y))
    P[i+2]+=s*(x*r-y*q+(j?0:w*Z-W*z))
 }
}
function affine(data,j,field,k,zone){
 const x=data[j]-(zone===2?.269:-.269),y=data[j+1]-1.099,z=data[j+2]-.004
 const m=field
 const a=m[k],b=m[k+1],c=m[k+2],d=m[k+4],e=m[k+5],f=m[k+6],g=m[k+8],h=m[k+9],i=m[k+10]
 data[j]=x*a+y*d+z*g+m[k+3]
 data[j+1]=x*b+y*e+z*h+m[k+7]
 data[j+2]=x*c+y*f+z*i+m[k+11]
 const u=data[j+3],v=data[j+4],w=data[j+5]
 data[j+3]=u*(e*i-f*h)+v*(h*c-i*b)+w*(b*f-c*e)
 data[j+4]=u*(f*g-d*i)+v*(i*a-g*c)+w*(c*d-a*f)
 data[j+5]=u*(d*h-e*g)+v*(g*b-h*a)+w*(a*e-b*d)
 const norm=1/Math.hypot(data[j+3],data[j+4],data[j+5])
 data[j+3]*=norm;data[j+4]*=norm;data[j+5]*=norm
}
export function cpuDrape(v,n){
 const bits=v.buffer
 const src=new Int16Array(bits),code=new Uint16Array(bits),normal=new Int8Array(bits)
 const rest=new Float32Array(n*6),result=new Float32Array(n*6)
 const addresses=new Uint16Array(n*5),gains=new Float32Array(4*n)
 for(let i=0;i<n;i++){
   const p=i*20,o=i*6
   rest[o]=src[p]/30000;rest[o+1]=1.+src[p+1]/30000;rest[o+2]=src[p+2]/30000
   rest[o+3]=normal[2*p+6]/127;rest[o+4]=normal[2*p+7]/127;rest[o+5]=normal[2*p+8]/127
   const zone=code[p+10]
   if(zone>=1&&zone<=3){
      const u=code[p+13]/65535,t=code[p+14]/65535
      const w=zone===1?24:12,start=zone===1?0:zone===2?312:468
      const a=w*(u%1),b=Math.min(.999999,t)*12,h=Math.floor(a),k=Math.floor(b)
      addresses[5*i+4]=4*(624+3*(49*(zone-2)+Math.round(t*48)))
      for(let d=0;d<4;d++){
         addresses[i*5+d]=4*(start+(k+(d>>1))*w+(h+(d&1))%w)
         gains[i*4+d]=((d&1)?a-h:1-a+h)*((d&2)?b-k:1-b+k)
      }
   }
 }
 return (skin,field)=>{
   result.set(rest)
   for(let i=0;i<n;i++){
     const zone=code[i*20+10],j=6*i
     if(zone===2||zone===3)affine(result,j,field,addresses[i*5+4],zone)
     else transform(result,j,skin,code,i*20+7)
     if(zone>=1&&zone<=3){
       for(let h=0;h<4;h++){
         const at=addresses[i*5+h],w=gains[i*4+h]
         result[j]+=field[at]*w;result[j+1]+=field[at+1]*w;result[j+2]+=field[at+2]*w
       }
     }
     if(zone===5)result[j+1]=Math.max(.0008,result[j+1])
   }
   return result
 }
}
