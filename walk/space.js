// One continuous, right-handed coordinate frame. Portals are parallel and
// spaced along -Z. Room numbers wrap; camera distance itself need not jump.
export const L=7.8, half=1.4, TAU=2*Math.PI
export const mod=n=>(n%12+12)%12
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const blend=x=>(x=clamp(x),x*x*(3-2*x))
export const mix=(a,b,t)=>a+t*(b-a)
export const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const name=['序厅 · 晨光','星夜','睡莲池畔','佛罗伦萨','烛光剧场','山河入梦','浮世浪花','多重视点','时间荒漠','网点都市','霓虹雨夜','未完成的世界']
export const en=['THE ATRIUM','POST-IMPRESSIONISM','IMPRESSIONISM','RENAISSANCE','BAROQUE','INK WASH','UKIYO-E','CUBISM','SURREALISM','POP ART','CYBERPUNK','THE UNFINISHED']
export const colour=['#edbb76','#577fe1','#e283b3','#ce6f48','#d04252','#97bbb2','#f07051','#6ab4be','#ffaf45','#f45496','#9758e5','#f2e7c6']
const xg=[0,0,2.38,4.62,7.07,9.25,10.94,13.31,15.54,17.88,20.14,22.54]
export const anchor=k=>xg[mod(k)]+Math.floor(k/12)*24.8
export const form=k=>[1,0,0,1,1,1,2,0,1,0,0,1][mod(k)]
export const pathX=n=>{const k=Math.floor(n);return mix(anchor(k),anchor(k+1),blend((n-k-.12)/.79))}
export function player(k){
 const id=mod(k)
 const x=mix(anchor(k),anchor(k+1),.662)-[1.46,1.45,1.41,1.46,1.61,1.43,1.47,1.52,1.43,1.51,1.48,1.42][id]
 return [x,0,-(k+.735)*L,.46+(anchor(k)-anchor(k+1))*.148]
}
export function gateTest(k,x,y,margin=.08){
 const dx=x-anchor(k),u=form(k),r=(u===2?2:half)-margin
 if(u===2)return dx*dx+(y-1.9)**2<r*r
 return Math.abs(dx)<r&&y>=0&&y<3.9-margin&&(u!==1||y<2.5||dx*dx+(y-2.5)**2<r*r)
}
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export function view(v,aspect){
 const c=Math.cos(v.yaw),s=Math.sin(v.yaw),d=Math.cos(v.tilt),e=Math.sin(v.tilt)
 const right=[c,0,s],up=[-s*e,d,c*e],fwd=[s*d,e,-c*d]
 const p=[v.x,v.y,-v.s]
 const h=Math.tan(v.fov*Math.PI/360),w=h*aspect
 const n=.011,f=105,A=(f+n)/(f-n),B=-2*f*n/(f-n)
 const mat=new Float32Array(16)
 for(let i=0;i<3;i++){
   mat[4*i]=right[i]/w;mat[4*i+1]=up[i]/h;mat[4*i+2]=fwd[i]*A;mat[4*i+3]=fwd[i]
 }
 mat[12]=-dot(right,p)/w;mat[13]=-dot(up,p)/h;mat[14]=B-A*dot(fwd,p);mat[15]=-dot(fwd,p)
 return {mat,p,right,up,fwd,w,h,v}
}
export function model(view,x,y,z,angle=0,scale=1){
 const a=view.mat,m=new Float32Array(16)
 const s=Math.sin(angle),c=Math.cos(angle)
 for(let i=0;i<4;i++){
   m[i]=(c*a[i]-s*a[8+i])*scale
   m[i+4]=a[i+4]*scale
   m[i+8]=(s*a[i]+c*a[8+i])*scale
   m[i+12]=a[i]*x+a[i+4]*y+a[i+8]*z+a[i+12]
 }
 return m
}
export function project(a,x,y,z){
 const d=a[3]*x+a[7]*y+a[11]*z+a[15]
 return [(a[0]*x+a[4]*y+a[8]*z+a[12])/d,(a[1]*x+a[5]*y+a[9]*z+a[13])/d,d]
}
export function visible(mat,x,y,z,r,h){
 let outside=31
 for(let j=0;j<4;j++){
   const u=x+(j&1?r:-r),v=y+(j&2?h:-h)
   const X=mat[0]*u+mat[4]*v+mat[8]*z+mat[12]
   const Y=mat[1]*u+mat[5]*v+mat[9]*z+mat[13]
   const w=mat[3]*u+mat[7]*v+mat[11]*z+mat[15]
   outside&=(X< -w?1:0)|(X>w?2:0)|(Y< -w?4:0)|(Y>w?8:0)|(w<0?16:0)
   if(!outside)return true
 }
 return false
}
