import {live5,clearTake5,type FacialCapture} from './input5.ts'
import type {Recognition5} from './capture5.ts'

interface Pose5 {
  t:number
  f:FacialCapture|null
  r:[number,number,number]
  h:[number[]|null,number[]|null]
}
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v))
const lerp=(a:number,b:number,v:number)=>a+(b-a)*v
const num=(a:number)=>Math.round(a*100000)/100000
const triple=(a:number[],length:number,limit:number)=>Array.isArray(a)&&a.length===length&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=limit)
const duplicate=(a:ArrayLike<number>|null)=>a&&Array.from(a,num)
export function snapshot5(x:Recognition5,time:number):Pose5{
 const f=x.face&&Object.fromEntries(Object.entries(x.face).map(([k,v])=>[k,num(clamp(v))]))
 return {t:num(time),f,r:x.turn.map(num) as Pose5['r'],h:[duplicate(x.hands[0]),duplicate(x.hands[1])]}
}
export class CaptureTake {
 readonly frames:Pose5[]=[]
 offset=0
 current=0
 get length(){return this.frames.at(-1)?.t??0}
 get valid(){return this.frames.length>=2&&this.length>.025&&this.frames.some(f=>!!(f.f||f.h[0]||f.h[1]))}
 push(p:Pose5){
   if(!this.frames.length)this.offset=p.t
   const t=num(p.t-this.offset)
   if(t>=(this.frames.at(-1)?.t??-1)+.00001)this.frames.push({...p,t})
 }
 sample(t:number){
   const frames=this.frames
   if(!this.valid)return null
   const tail=Math.min(.184,.087*this.length)
   const q=(t+this.length+tail)%(this.length+tail)
   if(frames[this.current].t>q)this.current=0
   while(this.current<frames.length-2&&frames[this.current+1].t<=q)this.current++
   const overlap=q>=this.length
   const a=overlap?frames[frames.length-1]:frames[this.current]
   const b=overlap?frames[0]:frames[this.current+1]
   const raw=overlap?clamp((q-this.length)/tail):clamp((q-a.t)/(b.t-a.t))
   const w=overlap?raw*raw*(3.-2.*raw):raw,f=w<.5?a:b
   const out:Pose5={t:q,f:f.f,r:[0,0,0],h:[f.h[0],f.h[1]]}
   if(a.f&&b.f){
     out.f={};for(const k in a.f)out.f[k]=lerp(a.f[k],b.f[k]??a.f[k],w)
   }
   for(let k=0;k<3;k++)out.r[k]=lerp(a.r[k],b.r[k],w)
   for(let s=0;s<2;s++){
     const x=a.h[s],y=b.h[s]
     if(x&&y)out.h[s]=x.map((v,k)=>lerp(v,y[k],w))
   }
   return out
 }
 toJSON(){return {format:'portal-take-1',space:'raw-camera',frames:this.frames}}
 static parse(source:string){
   const data=JSON.parse(source),take=new CaptureTake()
   const fail=()=>{throw Error('这份动作文件不完整，请使用本页导出的 JSON。')}
   if(data.format!=='portal-take-1'||!Array.isArray(data.frames)||data.frames.length>60000)fail()
   let previous=-1
   for(const p of data.frames as Pose5[]){
     if(typeof p!=='object'||!p||!(Number.isFinite(p.t)&&p.t>=0&&p.t<=86400&&p.t>previous))fail()
     if(!triple(p.r,3,1.7)||!Array.isArray(p.h)||p.h.length!==2||p.h.some(h=>h!==null&&!triple(h,63,1.2)))fail()
     if(p.f!==null&&(typeof p.f!=='object'||Object.keys(p.f).length>64||
       Object.entries(p.f).some(([k,v])=>!/^(_neutral|(?:eye|brow|jaw|cheek|nose|mouth|tongue)[A-Za-z]{1,34})$/.test(k)||!Number.isFinite(v)||v<0||v>1.01)))fail()
     take.push(p);previous=p.t
   }
   if(!take.valid)fail()
   return take
 }
}

// Blend in a tracked feature only when visible. Never lock a lost wrist
// in its last observed pose or snap the gaze across a tracking dropout.
export class CaptureMix {
 pose:Pose5|null=null
 private calibrated:Pose5|null=null
 private age=100
 flip=false
 face=true
 hand=true
 accept(p:Pose5){this.pose=p;this.age=0}
 recorded(p:Pose5):Pose5{
   const base=this.calibrated
   if(!base?.f||!p.f)return p
   const out:Pose5={t:p.t,r:[0,0,0],h:p.h,f:{}}
   for(const name in p.f){
     const offset=base.f[name]??0
     out.f![name]=num(clamp((p.f[name]-offset)/Math.max(.2,1-offset)))
   }
   for(let j=0;j<3;j++)out.r[j]=num(clamp(p.r[j]-base.r[j],-1.2,1.2))
   return out
 }
 zero(){this.calibrated=this.pose?.f?this.pose:null;return !!this.calibrated}
 clear(){this.calibrated=this.pose=null;this.age=100;clearTake5()}
 drive(room:number,dt:number){
   this.age+=dt
   const a=live5
   a.room=room
   const p=this.age<.31?this.pose:null,base=this.calibrated
   const approach=(n:number,goal:boolean)=>lerp(n,goal?1:0,1-Math.exp(-dt*(goal?21:12)))
   const f=this.face?p?.f:null
   a.faceWeight=approach(a.faceWeight,!!f)
   if(f&&p){
     const speed=1-Math.exp(-dt*39)
     const first=!a.face
     a.face??={}
     for(const key in f){
       const offset=base?.f?.[key]??0
       const value=clamp((f[key]-offset)/Math.max(.2,1-offset))
       a.face[key]=first?value:lerp(a.face[key]??value,value,key.startsWith('eyeBlink')?1-Math.exp(-dt*79):speed)
     }
     for(let j=0;j<3;j++)a.turn[j]=lerp(a.turn[j],clamp(p.r[j]-(base?.r[j]??0),-1.2,1.2),speed)
   }else if(a.faceWeight<.003){a.face=null;a.faceWeight=0;a.turn.fill(0)}
   for(let side=0;side<2;side++){
     const b=this.hand?p?.h[this.flip?1-side:side]:null
     a.handWeights[side]=approach(a.handWeights[side],!!b)
     if(b){
       const prev=a.hands[side]
       if(!prev)a.hands[side]=Float32Array.from(b)
       else for(let k=0;k<63;k++)prev[k]=lerp(prev[k],b[k],1-Math.exp(-dt*35))
     }else if(a.handWeights[side]<.003){a.hands[side]=null;a.handWeights[side]=0}
   }
 }
}
