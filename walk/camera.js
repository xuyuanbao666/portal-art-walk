import {L,mod,clamp,blend,mix,anchor,form,player,pathX,gateTest,turn} from './space.js'

export function camera(s,change){
 const points=new Map(),keys=new Set()
 let tween=null,age=0,dragX=0,dragY=0,lookX=0,lookY=0,vx=0,vz=0,fly=0,height=0,orbit=0
 let close=0,zoom=1,pinch=0,sway=0
 const home=()=>s.aspect<.8?.09:.18
 const settle=(k,u)=>{
    const q=blend((u-.03)/.23)*(1-blend((u-.39)/.45))
    return pathX(k+u)-(.34+q*.32)*blend(u/.11)*(1-blend((u-.52)/.37))
 }
 function origin(room=0){
    s.s=(room+home())*L;s.x=settle(room,home());s.y=1.6
    s.yaw=0;s.tilt=.04
    s.speed=0;s.room=mod(room);s.auto=false
    tween=null;vx=vz=fly=height=dragX=dragY=lookX=lookY=age=orbit=close=0;zoom=1
    s.focus=false
    keys.clear()
    direct(1,1)
 }
 function direct(dt,hard=0){
    const k=Math.floor(s.s/L),u=s.s/L-k
    const a=player(k),x=anchor(k+1)
    const d=L*(1-u),dist=-a[2]-s.s
    const front=clamp((u-.42)/.41)
    const next=anchor(k+2)-x
    const bias=s.aspect<.77?-.36:-.16
    const dx=x-s.x+bias*(1-front)+.08*next*front
    const target=Math.atan2(dx,Math.max(d,1.85))
    const enter=blend((u+.01)/.135)
    // Avoid snapping toward a new off-axis door during the last stride.
    const from=clamp((anchor(k+1)-anchor(k))*.036,-.13,.13)
    const yaw=mix(from,target,s.active?enter:1)
    const travel=blend((u-.023)/.22)*(1-blend((u-.278)/.232))
    const gaze=orbit+(1-orbit)*travel*(s.auto?.94:.35)
    const eyeAngle=Math.atan2(a[0]-s.x,Math.max(.09,dist))
    const portrait=clamp((1.16-s.aspect)*1.33)
    const regular=54+portrait*19+clamp((.47-s.aspect)*106,0,24)
    const tight=orbit>.01?clamp(34+portrait*6,26,54):49+portrait*12
    const dest=mix(yaw,eyeAngle,gaze)
   const pitch=mix(mix(.015,-.065,portrait),-.093,gaze)
    const t=hard||1-Math.exp(-dt*7.6)
    s.yaw+=turn(dest+lookX-s.yaw)*t
    s.tilt=mix(s.tilt,clamp(pitch+lookY,-1.29,1.24),t)
    const z=clamp(mix(regular,tight,gaze)*zoom*(1-close*.37),24,96)
    s.fov=hard?z:mix(s.fov,z,1-Math.exp(-dt*8.4))
 }
 function quiet(){
   if(s.auto||tween||s.focus){
      tween=null;s.auto=false;s.focus=false
      s.onMode()
   }
 }
 function begin(){
   if(s.active)return
   s.active=true;s.start()
 }
 function trip(sign=1,auto=false){
   begin()
   s.auto=auto;s.focus=false
   const k=Math.floor(s.s/L)
   const destination=sign<0?k-1:k+1
   const end=(destination+home())*L
   const start=s.s
   const duration=Math.max(1.75,Math.abs(end-start)/(auto?1.25:2.43))
   tween={start,end,sign,i:0,duration,origin:s.x,az:s.yaw,tilt:s.tilt}
   dragX=dragY=lookX=lookY=0;zoom=1;vx=vz=0
   s.onMode()
 }
 function position(x,z){
   const k=Math.floor(s.s/L)
   const a=anchor(k),b=anchor(k+1)
   const lo=Math.min(a,b)-3.05,hi=Math.max(a,b)+3.05
   x=clamp(x,lo,hi)
   z=clamp(z,(k-.33)*L,(k+1.33)*L)
   const near=z<(k+.5)*L?k:k+1
   const sign=near===k?1:-1
   const side=(z-near*L)*sign
   if(side<.38&&!gateTest(near,x,s.y,.25)){
     if(side<0&&gateTest(near,x,1.62,.25)){height=Math.min(.37,height);fly=Math.min(0,fly)}
     else{
       if(Math.abs(s.s-near*L)<.37)x=s.x
       else z=near*L+sign*.38
     }
   }
   const p=player(k),dx=x-p[0],dz=z+p[2],d=Math.hypot(dx,dz)
   if(d<.72){
      x=p[0]+.72*(d<.0001?1:dx/d)
      z=-p[2]+.72*dz/Math.max(.0001,d)
   }
   s.x=x;s.s=z
   const j=Math.floor(z/L)
   if(j!==k){
     s.room=mod(j);change(s.room,j>k?1:-1)
   }
 }
 function frame(dt){
   const k0=Math.floor(s.s/L),u0=s.s/L-k0
   const ease=1-Math.exp(-dt*13)
   const old=s.s
   if(!s.active){
     age+=dt
     s.x=settle(k0,u0)+Math.sin(age*.47)*.054
     lookX=.009*Math.sin(age*.42);lookY=.009*Math.sin(age*.59)
     s.y=1.62+.021*Math.sin(age*.52)
     direct(dt)
     return
   }
   orbit=mix(orbit,s.focus?1:0,1-Math.exp(-dt*6))
   const input=k=>Number(keys.has(k))
   close=mix(close,input('KeyC'),ease)
   if(tween){
     const move=tween
     move.i+=dt/move.duration
     let v=clamp(move.i)
     const u=v*v*(3-2*v)
     const at=mix(move.start,move.end,u),k=Math.floor(at/L),t=at/L-k
     const entry=blend(v/.33)
     const path=settle(k,t)
     const x=mix(move.origin,path,entry)+Math.min(.28,Math.abs(anchor(k+1)-anchor(k))*.09)*Math.sin(Math.PI*t)**2
     position(x,at)
     lookX=lookY=0
     if(v>=1){
       tween=null
       if(s.completed&&s.room===0&&move.sign>0){
         s.auto=false;s.onMode();s.finish()
       }else if(s.auto)trip(1,true)
       else s.onMode()
     }
   }else if(s.focus){
     const point=player(k0),end=-point[2]-2.32
     const az=point[3]+.19*Math.sin(.45*s.t)
     const gain=1-Math.exp(-dt*3.35)
     position(mix(s.x,point[0]+Math.sin(az)*2.36,gain),mix(s.s,end+.1,gain))
   }else{
     // W follows the bend of the corridor until a free-look drag or
     // strafing gesture takes over. Full six-axis touring is in the studio.
     const f=input('KeyW')+input('ArrowUp')-input('KeyS')-input('ArrowDown')-dragY
     const r=input('KeyD')-input('KeyA')+dragX
     lookX+=dt*(input('ArrowRight')-input('ArrowLeft'))*1.4
     lookX=turn(lookX)
     const fast=keys.has('ShiftLeft')||keys.has('ShiftRight')
     const run=(fast?4.8:2.44)/Math.max(1,Math.hypot(f,r))
     const steer=Math.abs(r)<.07&&Math.abs(lookX)<.185&&Math.abs(f)>.14
     const vx0=steer?clamp((pathX((s.s+f*.55)/L)-s.x)*4.5,-2.8,2.8):run*(r*Math.cos(s.yaw)+f*Math.sin(s.yaw))
     const vz0=steer?run*f:run*(f*Math.cos(s.yaw)-r*Math.sin(s.yaw))
     vx=mix(vx,vx0,ease);vz=mix(vz,vz0,ease)
     position(s.x+vx*dt,s.s+vz*dt)
   }
   fly-=dt*10.3;height+=dt*fly
   if(height<0){height=0;fly=0}
   s.speed=(s.s-old)/Math.max(dt,.001)
   sway+=Math.abs(s.speed)*dt*4.65
   s.y=1.62+height+.012*Math.sin(sway)*Math.min(1,Math.abs(s.speed)*.52)
   direct(dt)
 }
 function release(){keys.clear();points.clear();dragX=dragY=vx=vz=0;s.stick()}
 function escape(){quiet();release()}
 const focus=()=>{
   begin();const on=!s.focus;escape()
   s.focus=on;lookX=lookY=0;zoom=1
   s.onMode()
 }
 const toggle=()=>{if(s.auto)quiet();else trip(1,true)}
 const jump=k=>{begin();escape();origin(k);s.room=mod(k);change(s.room,0);s.onMode()}
 function key(e){
   if(s.panel||e.ctrlKey||e.altKey||e.metaKey||e.target?.tagName==='INPUT')return
   const k=e.code
   if((k==='Enter'||k==='Space')&&e.target?.matches('button,a'))return
   if(/^Arrow/.test(k)||k==='Space')e.preventDefault()
   if(e.repeat)return
   if(k==='KeyP'){toggle();return}
   if(k==='KeyR'){jump(0);return}
   if(k==='KeyE'){focus();return}
   if(k==='Enter'){trip();return}
   if(k==='Space'&&height<=0)fly=3.38
   if(/^Arrow|^Key[WASDC]$|^Shift|^Space/.test(k)){
     begin()
     if(k!=='KeyC')quiet()
     keys.add(k)
   }
 }
 function start(id,x,y){
   if(s.panel)return
   const joy=x<innerWidth*.38&&s.coarse
   points.set(id,{sx:x,sy:y,x,y,started:s.t,joy,moved:false})
   if(points.size>1){
     const [a,b]=points.values()
     a.moved=b.moved=true
     pinch=Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))
   }
 }
 function move(id,x,y){
   const p=points.get(id);if(!p)return
   if(points.size>1){
      p.x=x;p.y=y
      const [a,b]=points.values()
      const span=Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))
      zoom=clamp(zoom*pinch/span,.44,1.42);pinch=span
      dragX=dragY=0
      return
   }
   const dx=x-p.x,dy=y-p.y
   if(!p.moved&&Math.hypot(x-p.sx,y-p.sy)<6)return
   if(!p.moved){begin();if(!s.focus)quiet();p.moved=true}
   if(p.joy&&!s.focus){
      dragX=clamp((x-p.sx)/52,-1,1)
      dragY=clamp((y-p.sy)/52,-1,1)
      if(Math.abs(dragX)<.3&&Math.abs(dragY)>.4)dragX=0
      s.stick(p.sx,p.sy,dragX,dragY)
   }else{
      const k=2.35/Math.max(Math.min(innerWidth,innerHeight),390)
      lookX=turn(lookX-dx*k)
      lookY=clamp(lookY+dy*k,-1.1,1.1)
   }
   p.x=x;p.y=y
 }
 function end(id,cancel){
    const p=points.get(id);if(!p)return
    points.delete(id)
    if(p.joy||!points.size){dragX=dragY=0;s.stick()}
    if(cancel||p.moved||points.size)return
   if(s.focus){focus();return}
    if(s.auto||tween){quiet();return}
    trip()
 }
 function bind(el){
   if(window.PointerEvent){
    el.onpointerdown=e=>{
      if(e.button!==0)return
      start(e.pointerId,e.clientX,e.clientY)
      try{el.setPointerCapture(e.pointerId)}catch{}
    }
    el.onpointermove=e=>move(e.pointerId,e.clientX,e.clientY)
    el.onpointerup=e=>end(e.pointerId,false)
    el.onpointercancel=e=>end(e.pointerId,true)
   }else{
    for(const type of ['start','move','end','cancel'])el.addEventListener('touch'+type,e=>{
       e.preventDefault()
       for(const p of Array.from(e.changedTouches)){
        if(type==='start')start(p.identifier,p.clientX,p.clientY)
        else if(type==='move')move(p.identifier,p.clientX,p.clientY)
        else end(p.identifier,type==='cancel')
       }
    },{passive:false})
   }
   el.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.00086),.44,1.44)}
   window.addEventListener('keydown',key)
   window.addEventListener('keyup',e=>keys.delete(e.code))
   window.addEventListener('blur',release)
 }
 origin(0)
 return {trip,toggle,quiet,frame,bind,origin,jump,focus,escape,release,get moving(){return !!tween}}
}
