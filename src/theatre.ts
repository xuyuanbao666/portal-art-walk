import * as T from 'three'
import {Dancer,score} from './repertoire'
import {doors,names} from './door'
import type {PortalRenderer} from './render'
import {worlds} from './render'
import type {BodyPose} from './rig'
import type {Ambience} from './ambience'
import type {Travel} from './travel'
import {operating} from './coverage'
import {Session5} from './session5'

const $=(s:string)=>document.getElementById(s)!
const {cos,sin,max,min,PI}=Math
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,damp=T.MathUtils.damp
const asText=(v:number)=>v.toString().padStart(2,'0')
const sceneAngles=[-.43,-.58,.53,-.17,.21,.59,-.39,-.29,-.58,.12,.55,.35]
const cameraNames=['全身','半身','特写']
type Actor=T.Group
const legend=[
  '她从调色盘里挑出一只蝴蝶。','星光沿着画笔连成一条河。','水面接住了每一次落笔。',
  '走过同一扇窗，光影翻过一个世纪。','裙摆转向时，金线还在追赶。','墨色在半空里凝成鹤群。',
  '她一展臂，浪尖便跃出锦鲤。','两只手把空间分成了不同的切面。','太阳在她掌间走过清晨和黄昏。',
  '每个动作都有自己的惊叹号。','她把无穷写在雨里。','她向观众鞠躬，也向每一个自己告别。'
]

// A live, freely orbitable performance viewer. No movie textures, no recorded
// screenshots, and no alteration to the route or its pigment collection.
export class Theatre{
 active=false
 studio:Session5
 continuous=false
 scene=0
 clock=0
 age=0
 paused=false
 speed=1
 angle=0
 elevation=.083
 view=0
 printing=false
 zoom=1
 pending=true
 depth=true
 camera=new T.PerspectiveCamera(54,1,.008,260)
 private gestures=new Map<number,{x:number,y:number}>()
 private pinch=0
 private temp=true
 private tint=true
 private lastFrame=-1
 private oldTime=0
 private oldOffset=0
 macro=0
 private headOrientation=new T.Quaternion()
 private loupe=$('detailLens') as HTMLSelectElement
 private zoomAmount=0
 private tilt=0
 private look=0
 private aim=new T.Vector3()
 private eye=new T.Vector3()
 private end=new T.Vector3()
 private nextPoint=new T.Vector3()
 private radial=new T.Vector3()
 private previous=new T.Vector3()
 private preview?:Dancer
 private travel:Travel
 private ray=new T.Ray()
 private box=new T.Box3()
 private cameraTick=0
 private priorInk:boolean|null=null
 private stillBody=false
 private motionLag=0
 private anchor(value:boolean){
   this.stillBody=value
   $('labAnchor').setAttribute('aria-pressed',String(value))
   $('labAnchor').textContent=value?'恢复身体':'定住身体'
   this.pending=true
   if(value)this.pause(false)
 }
 private range=$('seek') as HTMLInputElement
 private picker=$('room') as HTMLSelectElement
 private rate=$('rate') as HTMLSelectElement
 constructor(private canvas:HTMLCanvasElement, private renderer:PortalRenderer, private onExit:()=>void,
   private sound:Ambience,player:Travel, private selectQuality:(i:number)=>void){
   this.studio=new Session5(open=>{
     if(open)this.lens(1)
     this.pause(false);this.pending=true
   })
   this.studio.onLayout=()=>{this.pending=true}
   $('labAnchor').onclick=()=>this.anchor(!this.stillBody)
   $('labHands').onclick=()=>{
     if(this.continuous)this.sequence(false)
     this.play(9);this.magnify(7)
     this.angle=.095;this.zoom=1.205;this.elevation=.045
     this.scrub(96,false);this.priorInk??=this.tint;this.paint(false);this.anchor(true)
   }
   this.studio.release=()=>{
     this.anchor(false)
     if(this.priorInk!==null){this.paint(this.priorInk);this.priorInk=null}
   }
   this.travel=Object.assign(Object.create(Object.getPrototypeOf(player)),player)
   this.travel.p=new T.Vector3()
   this.travel.vel=new T.Vector3()
   this.travel.keys=new Set<string>()
   this.travel.auto=false
   for(let i=0;i<12;i++)this.picker.add(new Option(asText(i+1)+'　'+names[i][0],String(i)))
   this.picker.onchange=()=>{this.play(+this.picker.value);this.picker.blur()}
   this.rate.onchange=()=>{this.speed=+this.rate.value;this.rate.blur()}
   $('previous').onclick=()=>this.play(this.scene-1)
   $('next').onclick=()=>this.play(this.scene+1)
   $('pauseFrame').onclick=()=>this.pause(!this.paused)
   this.loupe.onchange=()=>{this.magnify(+this.loupe.value);this.loupe.blur()}
   $('lensMode').onclick=()=>this.lens(Math.round(this.view)+1)
   $('sequence').onclick=()=>this.sequence(!this.continuous)
   $('startOver').onclick=()=>this.scrub(0,false)
   $('togglePaint').onclick=()=>this.paint(!this.tint)
   $('capture').onclick=()=>{this.printing=true;this.pending=true}
   $('backLive').onclick=()=>this.exit()
   $('toggleDOF').onclick=()=>this.dof(!this.depth)
   $('theatreQuality').onchange=ev=>{
     this.selectQuality(Number((ev.target as HTMLSelectElement).value));(ev.target as HTMLElement).blur();this.pending=true
   }
   this.range.oninput=()=>this.scrub(+this.range.value,true)
   const hit=$('orbit')
   hit.addEventListener('pointerdown',e=>{
     hit.setPointerCapture(e.pointerId)
     this.gestures.set(e.pointerId,{x:e.clientX,y:e.clientY})
     this.pinch=this.span()
   })
   hit.addEventListener('pointermove',e=>{
     const a=this.gestures.get(e.pointerId);if(!a)return
     if(this.continuous)this.sequence(false)
     if(this.gestures.size===1){
       this.angle-=(e.clientX-a.x)*.0062
       this.elevation=clamp(this.elevation+(e.clientY-a.y)*.0041,-.32,.79)
     }
     a.x=e.clientX;a.y=e.clientY
     if(this.gestures.size===2){
       const next=this.span()
       if(this.pinch>1&&next>1)this.zoom=clamp(this.zoom*this.pinch/next,.55,1.65)
       this.pinch=next
     }
     this.pending=true
   })
   const end=(e:PointerEvent)=>{this.gestures.delete(e.pointerId)}
   hit.addEventListener('pointerup',end);hit.addEventListener('pointercancel',end)
   hit.addEventListener('wheel',e=>{
     if(this.continuous)this.sequence(false)
     e.preventDefault();this.zoom=clamp(this.zoom*Math.exp(e.deltaY*.0012),.55,1.65);this.pending=true
   },{passive:false})
   hit.addEventListener('dblclick',()=>this.lens(Math.round(this.view)+1))
 }
 private span(){
   if(this.gestures.size!==2)return 0
   const [a,b]=this.gestures.values()
   return Math.hypot(b.x-a.x,b.y-a.y)
 }
 private paint(on:boolean){
   this.tint=on
   const a=worlds[this.scene]!.portrait!
   for(const o of a.children)if(o.name.startsWith('Choreography')||o.name.startsWith('手势装置'))o.visible=on
   const butterfly=worlds[this.scene]!.scene.userData.butterfly
   if(butterfly)butterfly.visible=on
   $('togglePaint').setAttribute('aria-pressed',String(on));this.pending=true
 }
 private dof(on:boolean){
   this.depth=on;$('toggleDOF').setAttribute('aria-pressed',String(on));this.pending=true
 }
 sequence(on:boolean){
   this.continuous=on
   $('sequence').setAttribute('aria-pressed',String(on))
   $('sequence').textContent=on?'连播中':'连播'
   if(on){
     this.macro=0;this.loupe.value='0'
     $('lensMode').textContent='自动'
     this.speed=1;this.rate.value='1'
     this.play(this.scene)
   }else{
     this.view=Math.round(this.view)
     $('lensMode').textContent=cameraNames[this.view]
     this.pending=true
   }
 }
 private magnify(k:number){
   if(this.continuous)this.sequence(false)
   this.macro=k%8;this.loupe.value=String(this.macro)
   this.angle=[sceneAngles[this.scene],-.083,.24,3.06,.87,-.87,-.25,-.39][this.macro]
   this.elevation=[.083,.0,.306,.137,.21,.21,.105,.065][this.macro]
   this.zoom=1;this.temp=true;this.pending=true
   this.view=this.macro?2:0
   $('lensMode').textContent=this.macro?'全身 ↩':'全身'
 }
 private lens(k:number){
   if(this.macro){this.macro=0;this.loupe.value='0';this.angle=sceneAngles[this.scene]}
   if(this.continuous)this.sequence(false)
   this.view=k%3;this.zoom=1;this.elevation=this.view===0?.083:.012
   $('lensMode').textContent=cameraNames[this.view];this.pending=true
 }
 private pause(value:boolean){
   if(value){
    const fps=score(this.scene).fps
    this.clock=Math.floor(this.clock*fps+.00001)/fps
   }
   this.paused=value;$('pauseFrame').setAttribute('aria-label',value?'继续播放':'暂停')
   $('pauseFrame').dataset.stopped=String(value)
   this.pending=true
 }
 private scrub(frame:number,paused:boolean){
   this.clock=frame/score(this.scene).fps;this.pause(paused)
   this.temp=true;this.pending=true
 }
 private actorReset(){
   const a=worlds[this.scene]!.portrait!.userData
   a.offset(this.oldOffset)
   const tint=this.tint
   this.paint(true);this.tint=tint
 }
 private play(scene:number){
   if(!this.active)return
   this.actorReset()
   this.motionLag=0;this.anchor(false)
   this.scene=(scene+12)%12
   this.travel.i=this.scene
   this.preview=new Dancer(this.scene)
   const a=worlds[this.scene]!.portrait!.userData
   this.oldOffset=a.phaseShift(this.oldTime)
   a.offset(0)
   const tr=score(this.scene)
   this.picker.value=String(this.scene)
   this.range.max=String(tr.count-1)
   $('actName').textContent=tr.title
   $('verse').textContent=legend[this.scene]
   if(!this.macro)this.angle=sceneAngles[this.scene]
   this.lastFrame=-1
   this.scrub(this.continuous?0:Math.round(tr.count*tr.start),false)
   this.paint(this.tint);this.dof(this.depth)
   this.age=0;this.cameraTick=0
 }
 enter(i:number,t:number){
   this.oldTime=t
   this.scene=i;this.active=true
   this.oldOffset=worlds[i]!.portrait!.userData.phaseShift(t)
   this.lens(0)
   this.play(i)
   ;($('theatreQuality') as HTMLSelectElement).value=String(this.renderer.quality)
   document.body.dataset.state='theatre'
   document.body.classList.remove('quiet','filmclean')
   this.gestures.clear()
 }
 exit(){
   if(!this.active)return
   this.studio.close()
   this.active=false;this.gestures.clear();this.sequence(false)
   this.actorReset()
   this.sound.update(this.travel,0,0,false)
   this.renderer.aperture=0
   this.onExit()
 }
 key(e:KeyboardEvent){
   if(e.code==='KeyK'&&!e.repeat){this.studio.toggle();return}
   if(e.code==='Escape'&&this.studio.open){this.studio.close();return}
   if(e.code==='Escape'||e.code==='KeyT'){this.exit();return}
   if(e.target instanceof HTMLSelectElement&&!e.code.startsWith('Key'))return
   if(e.code==='Space'){e.preventDefault();if(!e.repeat)this.pause(!this.paused)}
   if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
     e.preventDefault()
     const tr=score(this.scene)
     this.scrub((Math.floor(this.clock*tr.fps+.0001)+(e.code==='ArrowLeft'?-1:1)+tr.count)%tr.count,true)
   }
   if(e.repeat)return
   if(e.code==='KeyC')this.lens(Math.round(this.view)+1)
   if(e.code==='KeyB')this.magnify(this.macro+1)
   if(e.code==='KeyL')this.sequence(!this.continuous)
   if(e.code==='KeyH'){document.body.classList.toggle('filmclean');this.pending=true}
   if(e.code==='KeyA')this.play(this.scene-1)
   if(e.code==='KeyD')this.play(this.scene+1)
   if(e.code==='KeyM'){this.sound.mute(!this.sound.muted);this.pending=true}
   if(e.code==='KeyF')document.fullscreenElement?void document.exitFullscreen():void document.documentElement.requestFullscreen()
   if(e.code==='KeyR')this.scrub(0,false)
   if(e.code==='KeyG'){this.printing=true;this.pending=true}
   if(e.code==='KeyP')this.paint(!this.tint)
   if(/^Digit[1-4]$/.test(e.code)){
    this.selectQuality(+e.code.slice(-1)-1)
    ;($('theatreQuality') as HTMLSelectElement).value=String(this.renderer.quality)
    this.pending=true
   }
 }
 private framing(root:Actor,pose:BodyPose,dt:number){
   const c=this.camera
   c.aspect=innerWidth/innerHeight
   const u=this.temp?1:1-Math.exp(-dt*10.3)
   this.zoomAmount=lerp(this.zoomAmount,this.view,u)
   this.tilt=lerp(this.tilt,this.elevation,u)
   this.look=lerp(this.look,this.angle,this.temp?1:1-Math.exp(-dt*25))
   const a=T.MathUtils.smoothstep(this.zoomAmount,0,1),b=T.MathUtils.smoothstep(this.zoomAmount,1,2)
   const center=this.aim.copy(pose.p.hips)
   center.x*=.79;center.z*=.75
   const high=max(pose.p.leftHand.y,pose.p.rightHand.y)
   const lift=clamp((high-1.78+(this.scene===8?.18:this.scene===1?.12:0))*.46,0,.278)
   center.y=.911+lift
   if(this.temp){
     this.eye.set(0,.09,.066).applyQuaternion(this.preview!.rotations[4]).add(pose.p.head)
   }else{
     this.eye.copy(root.userData.eyes).sub(root.userData.pose.p.head).add(pose.p.head)
   }
   center.lerp(pose.p.chest,a).lerp(this.eye,b)
   if(a>0&&b<1)center.y+=.093*a*(1-b)
   const mode=this.macro
   if(mode===1||mode===2||mode===3){
     const rotation=this.temp?this.preview!.rotations[4]:root.userData.headRotation
     this.headOrientation.slerp(rotation,this.temp?1:1-Math.exp(-dt*18))
     if(mode===1)center.set(0,.09,.067)
     if(mode===2)center.set(-.009,.151,.038)
     if(mode===3)center.set(.003,.061,-.118)
     center.applyQuaternion(this.headOrientation).add(pose.p.head)
   }
   if(mode===4)center.copy(pose.p.leftWrist).lerp(pose.p.leftHand,1.12)
   if(mode===5)center.copy(pose.p.rightWrist).lerp(pose.p.rightHand,1.12)
   if(mode===7){
     center.lerpVectors(pose.p.leftHand,pose.p.rightHand,.5)
     if(this.stillBody&&this.scene===9)center.y-=.177
   }
   if(mode===6)center.y=.428
   if(mode===6){center.x=pose.p.hips.x;center.z=pose.p.hips.z}
   center.applyMatrix4(root.matrixWorld)
   this.end.lerp(center,this.temp?1:1-Math.exp(-dt*(mode?39:b>0?19:10.5)))
   const yaw=root.rotation.y+this.look
   this.radial.set(sin(yaw)*cos(this.tilt),sin(this.tilt),cos(yaw)*cos(this.tilt))
   if(mode>0&&mode<4){
     this.radial.set(sin(this.look)*cos(this.tilt),sin(this.tilt),cos(this.look)*cos(this.tilt))
       .applyQuaternion(this.headOrientation).applyQuaternion(root.quaternion)
   }else if(mode===4||mode===5){
     const chest=this.previous.copy(pose.p.chest).applyMatrix4(root.matrixWorld)
     const angle=Math.atan2(center.x-chest.x,center.z-chest.z)+this.look-(mode===4?.84:-.84)
     this.radial.set(sin(angle)*cos(this.tilt),sin(this.tilt),cos(angle)*cos(this.tilt))
   }
   const range=mode?[0,.515,.561,.642,.61,.61,1.27,1.17][mode]:lerp(lerp(2.31,1.49,a),.83,b)
   let r=range
   // Clamp an orbit before it can pass through another doorway or a solid prop.
   this.ray.set(this.end,this.radial)
   const test=(box:T.Box3)=>{
     const hit=this.ray.intersectBox(box,this.nextPoint)
     if(hit&&!box.containsPoint(this.end))r=min(r,max(.58,hit.distanceTo(this.end)-.14))
   }
   for(const d of doors[this.scene])test(d.bounds)
   const blocks=worlds[this.scene]!.scene.userData.blocks??[]
   for(const [x,z,w,h] of blocks){
     this.box.min.set(x-w,-1,z-h);this.box.max.set(x+w,3.8,z+h);test(this.box)
   }
   c.position.copy(this.end).addScaledVector(this.radial,r)
   c.position.y=max(.19,c.position.y)
   c.lookAt(this.end)
   const hands=mode===7?Math.min(.855,.157+.51*pose.p.leftHand.distanceTo(pose.p.rightHand)):0
   const room=mode?[0,.043,.064,.123,.164,.164,.539,Math.max(.288,hands*.86)][mode]:lerp(lerp(1.358,.57,a),.195,b)
   const width=mode?[0,.081,.096,.132,.145,.145,.51,hands][mode]:lerp(lerp(.99,.57,a),.185,b)
   // Keep the active subject centred in the unobstructed area when a
   // capture dock is open. Change the lens shift, not the actor's gaze.
   const panel=this.studio.open&&!this.studio.folded&&!document.body.classList.contains('filmclean')&&!this.printing
   const narrow=c.aspect<=.8
   const sx=panel&&!narrow?min(.188,.017+156/innerWidth):0
   const sy=panel&&narrow?min(.242,.126+65/innerHeight):0
   const f=clamp(Math.atan2(max(room/(1-2*sy),width/(c.aspect*(1-2*sx)))*this.zoom,r)*360/PI,mode?4.2:12,88)
   // Protect the eyes, parting and hair ornament from geometry that
   // crosses right through the lens. Leave a full head's depth in front
   // of the focus point. Walking, full-figure and hand views stay open.
   c.near=mode>0&&mode<=3?max(.008,r-.18):.008
   c.fov=f
   if(sx||sy)c.setViewOffset(innerWidth,innerHeight,innerWidth*sx,innerHeight*sy,innerWidth,innerHeight)
   else if(c.view?.enabled)c.clearViewOffset()
   else c.updateProjectionMatrix()
   c.updateMatrixWorld()
   this.renderer.focusDistance=max(.16,r-.048)
   this.renderer.aperture=this.depth?.27+.46*a+.18*b:0
   this.temp=false
 }
 frame(dt:number){
   if(this.paused&&!this.pending&&this.cameraTick>.93)return
   const holding=this.stillBody&&!this.paused
   const delta=this.paused||holding?0:dt*this.speed
   if(this.pending)this.cameraTick=0
   this.cameraTick+=dt;this.age+=delta;this.clock+=delta
   const duration=score(this.scene).duration
   if(this.continuous&&this.clock>=duration-.0000001){
     const residual=max(0,this.clock-duration)
     this.play(this.scene+1)
     this.clock=residual
   }
   const i=this.scene,tr=score(i),person=worlds[i]!.portrait!
   const phase=((this.clock/tr.duration)%1+1)%1
   const frame=Math.floor(phase*tr.count+.000001)%tr.count
   if(frame!==this.lastFrame){
     this.lastFrame=frame
     this.range.value=String(frame)
     this.range.style.setProperty('--now',100*frame/(tr.count-1)+'%')
     $('timecode').textContent=asText(Math.floor(frame/tr.fps))+':'+asText(frame%tr.fps)+' / '+asText(Math.floor(tr.count/tr.fps))+':'+asText(tr.count%tr.fps)
   }
   // Latch the body phase only. The tracked face, finger angles and
   // physical guide solver continue on the running presentation clock.
   if(holding){
     this.motionLag+=dt
     person.userData.offset(-this.motionLag)
   }
   const t=this.clock+tr.duration*(5-tr.start)+this.motionLag
   if(this.continuous)operating(i,phase,this)
   this.framing(person,this.preview!.sample(this.clock),dt)
   this.studio.frame(i,dt,this.paused,this.speed)
   this.renderer.draw(i,this.camera,t)
   this.travel.p.copy(this.camera.position);this.travel.yaw=Math.atan2(this.radial.x,this.radial.z)
   this.sound.update(this.travel,t,holding?dt:delta,!this.paused)
   this.pending=false
   if(this.printing){
     this.printing=false
     this.renderer.photograph(i,this.camera,t,blob=>{
       if(!blob)return
       const link=document.createElement('a')
       link.download='万象之门 · '+tr.title+' · '+String(frame).padStart(3,'0')+'.png'
       link.href=URL.createObjectURL(blob);link.click()
       setTimeout(()=>URL.revokeObjectURL(link.href),15000)
     })
   }
 }
}
