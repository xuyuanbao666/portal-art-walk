/** Forward kinematics for nineteen world-space rotations. The authored
 * three-dimensional turn, not a camera-facing billboard, drives every prop.
 */
const parent=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,0,16,17]
export const brushes=[true,true,true,false,false,true,false,false,false,false,true,false]
const vector=()=>[0,0,0]
const quat=()=>[0,0,0,1]
const collection=(n,fn)=>Array.from({length:n},fn)
function multiply(out,a,b){
 const x=a[0],y=a[1],z=a[2],w=a[3],X=b[0],Y=b[1],Z=b[2],W=b[3]
 out[0]=w*X+x*W+y*Z-z*Y
 out[1]=w*Y+y*W+z*X-x*Z
 out[2]=w*Z+z*W+x*Y-y*X
 out[3]=w*W-x*X-y*Y-z*Z
 return out
}
function turn(out,q,v){
 const x=q[0],y=q[1],z=q[2],w=q[3],u=v[0],h=v[1],r=v[2]
 const a=y*r-z*h+w*u,b=z*u-x*r+w*h,c=x*h-y*u+w*r
 out[0]=u+2*(y*c-z*b)
 out[1]=h+2*(z*a-x*c)
 out[2]=r+2*(x*b-y*a)
 return out
}
function normalize(q){
 const n=1/Math.sqrt(q[0]**2+q[1]**2+q[2]**2+q[3]**2)
 for(let j=0;j<4;j++)q[j]*=n
 return q
}
function interpolate(q,d,a,b,t){
 const x=d[a],y=d[a+1],z=d[a+2],w=d[a+3]
 const X=d[b],Y=d[b+1],Z=d[b+2],W=d[b+3]
 const A=1/Math.sqrt(x*x+y*y+z*z+w*w)
 const B=1/Math.sqrt(X*X+Y*Y+Z*Z+W*W)
 const dot=(x*X+y*Y+z*Z+w*W)*A*B
 const h=Math.min(1,Math.abs(dot))
 let u=1-t,v=t
 if(h<.9996){
    const theta=Math.acos(h),k=1/Math.sin(theta)
    u=Math.sin((1-t)*theta)*k;v=Math.sin(t*theta)*k
 }
 const m=u*A,n=v*(dot<0?-B:B)
 q[0]=x*m+X*n;q[1]=y*m+Y*n;q[2]=z*m+Z*n;q[3]=w*m+W*n
 return normalize(q)
}
function write(arr,j,q,t){
 const i=8*j,x=q[0],y=q[1],z=q[2],w=q[3],a=t[0]*.5,b=t[1]*.5,c=t[2]*.5
 arr[i]=x;arr[i+1]=y;arr[i+2]=z;arr[i+3]=w
 arr[i+4]=a*w+b*z-c*y;arr[i+5]=b*w+c*x-a*z;arr[i+6]=c*w+a*y-b*x;arr[i+7]=-a*x-b*y-c*z
}
function project(out,q,t,p){
 turn(out,q,p)
 for(let k=0;k<3;k++)out[k]+=t[k]
 return out
}
// The effect renderer may query dozens of earlier instants per frame. This
// path never calls bodyPose() or mutates the buffers submitted by draw().
function locator(clip,rig){
 const {body,meta,sun}=clip
 const {room,frames:n,start}=meta
 const q=quat(),segment=vector(),pivot=vector(),left=vector(),right=vector()
 const phase=s=>(((s*30/n+start)%1+1)%1)*n
 function hand(out,j,first,last,k){
    const pair=rig.pairs[j],tail=j===8&&brushes[room]?rig.nib:pair[1]
    for(let i=0;i<3;i++)segment[i]=tail[i]-pair[0][i]
    const at=3+j*4
    interpolate(q,body,first+at,last+at,k)
    turn(segment,q,segment)
    for(let i=0;i<3;i++)out[i]+=segment[i]
 }
 function marker(seconds){
    const f=phase(seconds),a=Math.floor(f),b=(a+1)%n,w=f-a
    const u=a*105,v=b*105
    for(let i=0;i<3;i++)pivot[i]=(body[u+i]+(body[v+i]-body[u+i])*w)*.0001
    for(let j=0;j<3;j++)hand(pivot,j,u,v,w)
    for(let i=0;i<3;i++)left[i]=right[i]=pivot[i]
    for(let j=5;j<=8;j++)hand(left,j,u,v,w)
    if(brushes[room])return left.slice()
    for(let j=9;j<=12;j++)hand(right,j,u,v,w)
    const p=[(left[0]+right[0])*.5,(left[1]+right[1])*.5,(left[2]+right[2])*.5]
    if(sun){
      p[0]+=(sun[3*a]+(sun[3*b]-sun[3*a])*w)*.0001
      p[2]+=(sun[3*a+1]+(sun[3*b+1]-sun[3*a+1])*w)*.0001
    }
    return p
 }
 function radius(seconds){
   if(!sun)return 0
   const f=phase(seconds),a=Math.floor(f),b=(a+1)%n
   return (sun[3*a+2]+(sun[3*b+2]-sun[3*a+2])*(f-a))*.0001
 }
 return {marker,radius}
}
export function performer(clip,rig){
 const {meta,body}=clip
 const room=meta.room
 const q=collection(21,quat),t=collection(21,vector),base=collection(19,vector)
 const scratch=vector(),local=vector()
 const u=quat(),v=quat(),prior=quat(),offset=vector()
 const skin=new Float32Array(51*8),locks=new Float32Array(46*8)
 const face=new Float32Array(16)
 // 624 three-vector displacements and 98 affine frames in three RGBA rows.
 const field=new Float32Array(64*15*4)
 let last=NaN,ready=false,a=0,b=0,f=0
 function bodyPose(seconds){
   if(last===seconds)return
   last=seconds;ready=false
   const n=meta.frames
   const position=(((seconds*30/n+meta.start)%1+1)%1)*n
   a=Math.min(n-1,Math.floor(position));b=(a+1)%n;f=position-a
   const x=a*105,y=b*105
   for(let i=0;i<19;i++){
      const anchor=rig.pairs[i][0],o=base[i],h=parent[i]
      if(i===0)for(let k=0;k<3;k++)o[k]=(body[x+k]+(body[y+k]-body[x+k])*f)*.0001
      else project(o,q[h],t[h],anchor)
      const first=i===4?79:3+i*4
      interpolate(q[i],body,x+first,y+first,f)
      turn(t[i],q[i],anchor)
      for(let k=0;k<3;k++)t[i][k]=o[k]-t[i][k]
      write(skin,i,q[i],t[i])
   }
   for(let i=0;i<2;i++){
      const j=19+i,start=83+4*i,o=rig.eyeCenters[i]
      multiply(q[j],q[4],interpolate(u,body,x+start,y+start,f))
      project(local,q[4],t[4],o);turn(t[j],q[j],o)
      for(let k=0;k<3;k++)t[j][k]=local[k]-t[j][k]
      write(skin,j,q[j],t[j])
   }
   for(let i=0;i<14;i++){
      const j=91+i
      face[i]=(body[x+j]+(body[y+j]-body[x+j])*f)/32767
   }
   face[13]*=2.
 }
 function update(seconds){
   bodyPose(seconds)
   if(ready)return
   ready=true
   const rays=clip.fingers?.evaluate(a,b,f)
   for(let j=0;j<30;j++){
     const h=j<15?8:12
     if(!rays){write(skin,j+21,q[h],t[h]);continue}
     if(j%3===0){offset[0]=offset[1]=offset[2]=0;prior[0]=prior[1]=prior[2]=0;prior[3]=1}
     u[0]=rays[j*3];u[1]=rays[j*3+1];u[2]=rays[j*3+2]
     u[3]=Math.sqrt(Math.max(0,1-u[0]**2-u[1]**2-u[2]**2))
     turn(scratch,prior,rig.pivots[j]);turn(local,u,rig.pivots[j])
     for(let d=0;d<3;d++)offset[d]+=scratch[d]-local[d]
     multiply(v,q[h],u)
     project(scratch,q[h],t[h],offset)
     write(skin,21+j,v,scratch)
     for(let d=0;d<4;d++)prior[d]=u[d]
   }
   const hair=clip.hair.evaluate(a,b,f)
   write(locks,0,q[4],t[4])
   for(let i=0;i<45;i++){
      const r=rig.rest[i],at=7*i
      for(let k=0;k<3;k++)local[k]=r[k]+hair[at+k]
      for(let k=0;k<4;k++)u[k]=hair[at+3+k]
      multiply(v,q[4],normalize(u))
      project(scratch,q[4],t[4],local)
      turn(local,v,r)
      for(let j=0;j<3;j++)scratch[j]-=local[j]
      write(locks,i+1,v,scratch)
   }
   let cursor=0
   for(const channel of [clip.train,clip.cuff]){
     const r=channel.evaluate(a,b,f)
     for(let j=0;j<r.length;j+=3,cursor+=4){
       field[cursor]=r[j];field[cursor+1]=r[j+1];field[cursor+2]=r[j+2]
     }
   }
   for(const channel of [clip.left,clip.right]){
     const r=channel.evaluate(a,b,f)
     for(let j=0;j<r.length;j+=12)for(let k=0;k<3;k++,cursor+=4){
       field[cursor]=r[j+k*3]/.144
       field[cursor+1]=r[j+k*3+1]/.144
       field[cursor+2]=r[j+k*3+2]/.144
       field[cursor+3]=r[j+9+k]
     }
   }
   // The last six cross sections on each sleeve are rigid in the original
   // solver. Follow the forearm directly rather than approximating its turn.
   for(let j=0;j<2;j++){
     const id=j?11:7,bone=rig.pairs[id],origin=base[id]
     const first=2496+12*(j*49+43)
     const reverse=j===0&&brushes[room]
     if(reverse){
       for(let k=0;k<3;k++)u[k]=bone[1][k]-bone[0][k]
       u[3]=0
       normalize(u)
       multiply(v,q[id],u)
     }
     const ortho=reverse?v:q[id]
     for(let k=0;k<3;k++){
       local[0]=local[1]=local[2]=0
       local[k]=1
       turn(scratch,ortho,local)
       for(let d=0;d<6;d++){
          const a=first+12*d+k*4
          field[a]=scratch[0];field[a+1]=scratch[1];field[a+2]=scratch[2];field[a+3]=origin[k]
       }
     }
   }
 }
 return {skin,locks,face,field,update,bodyPose,meta,...locator(clip,rig)}
}
