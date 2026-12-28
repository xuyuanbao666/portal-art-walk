import * as T from 'three'
import {doors,names} from './door'
import {PortalRenderer,worlds} from './render'
import {Travel,positionOfPainter} from './travel'
import {museum,bakeSun,preloadGallery} from './museum'
import {paints} from './gardens/atelier'
import {captureBrass} from './galleryCraft'
import {gardens} from './gardens'
import {epochs} from './epochs'
import {painter,preloadPainter} from './painter'
import {effects} from './effects'
import {Ambience} from './ambience'
import {album} from './camellia'
import {score} from './repertoire'
import {Director} from './director'
import {Theatre} from './theatre'
import {live5} from './input5.ts'
import {CaptureTake,CaptureMix} from './take5.ts'
import {lightRig} from './shade'
import {optics5} from './v5/air'
import {enrich,production} from './v5/rooms'
import {enableStrands,strandQuality,fibreData} from './fibre5.ts'
import {assetProgress} from './packed'

const embedded=(globalThis as typeof globalThis & {portalImages?:Record<string,string>}).portalImages
if(embedded)T.DefaultLoadingManager.setURLModifier(url=>embedded[url.replace(/^(?:\.\/|\/)/,'')]??url)
const $=(id:string)=>document.getElementById(id)!
const canvas=$('world') as HTMLCanvasElement
const touch=matchMedia('(pointer:coarse)').matches
const intro=$('cover'),panel=$('panel')
const shortFilm=$('shortFilm') as HTMLDialogElement
const filmPlayer=$('filmPlayer') as HTMLVideoElement
function describeFilm(){
  $('filmPreparation').textContent=ready?'十二幅画已就绪':!$('retryBoot').hidden?'高清版可单独播放':'画境加载中　'+$('percent').textContent
  $('filmEnter').hidden=!ready
}
for(const name of ['watchPreview','watchIntro'])document.getElementById(name)?.addEventListener('click',e=>{
  if(typeof shortFilm.showModal!=='function'||(e as MouseEvent).ctrlKey||(e as MouseEvent).metaKey)return
  e.preventDefault()
  describeFilm()
  shortFilm.showModal()
  if(!filmPlayer.src)filmPlayer.src='./watch/preview.mp4'
  if(filmPlayer.ended)filmPlayer.currentTime=0
  void filmPlayer.play().catch(()=>{})
})
$('filmClose').onclick=()=>shortFilm.close()
shortFilm.addEventListener('close',()=>filmPlayer.pause())
$('filmEnter').onclick=()=>{
  if(!ready)return
  filmPlayer.pause();shortFilm.close()
  enter(false)
}
filmPlayer.addEventListener('error',()=>{
  $('filmPreparation').textContent='影片暂时无法播放，可试试高清版。'
})
const c=new T.PerspectiveCamera(61,innerWidth/innerHeight,.008,260)
const roman=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII']
const timers=new Map<string,number>()
function pop(id:string,ms:number,text?:string){
  if(text)$(id).textContent=text
  clearTimeout(timers.get(id));$(id).classList.add('show')
  timers.set(id,window.setTimeout(()=>$(id).classList.remove('show'),ms))
}
const guest={source:null as CaptureTake|null,clock:0,using:false,blend:new CaptureMix()}
function creditGuest(){
  $('guestToggle').hidden=!guest.source
  $('guestToggle').textContent=guest.using?'恢复山茶的表演　J':'使用我的表演　J'
}
function playGuest(on:boolean){
 if(!guest.source)return
 guest.using=on;guest.blend.clear();guest.clock=0
 creditGuest()
 pop('notice',2400,on?'正在使用你的表情与手势':'恢复山茶的表演')
}
function saveGuest(){
 const studio=theatre.studio
 guest.source=studio.take
 guest.blend.face=studio.mix.face;guest.blend.hand=studio.mix.hand;guest.blend.flip=studio.mix.flip
 theatre.exit()
 if(!active)enter(true)
 else if(!p.auto)tour()
 playGuest(true)
}
function book(){
 creditGuest()
 const n=album.order.length
 $('folioCount').textContent=n+' / 12'
 $('tints').replaceChildren()
 for(let j=0;j<12;j++){
   const item=document.createElement('i')
   const i=album.order[j]
   if(i!==undefined){item.style.background=album.color(i);item.title=album.text(i)}
   $('tints').appendChild(item)
 }
 $('roseNote').textContent=album.revealed?'第十三幅画已在序厅的画架上绽放。':album.complete?'回到序厅，看看画家为你留下的画。':'每过一扇新门，留下一种花色。集齐后回到序厅。'
 $('viewRose').hidden=!album.revealed||p.i!==0
}
function chapter(i:number){
  director.release()
  const {added,unveil}=album.visit(i,t,p.auto)
  $('name').textContent=unveil?'第十三幅画':names[i][0]
  $('language').textContent=unveil?'CAMELLIA':names[i][1]
  $('serial').textContent=unveil?'XIII':roman[i]
  $('actTitle').textContent=unveil?'十二种颜色，在右侧的画架上重逢。':score(i).title+(added?'　·　'+album.order.length+' / 12':'')
  pop('chapter',unveil?5500:3000)
  $('watch').textContent='观演'
  if(album.complete&&added&&!album.revealed)pop('notice',4000,'十二色已齐　·　返回序厅')
}
const director=new Director()
const p=new Travel(chapter),sound=new Ambience()
const incoming=new URLSearchParams(location.search)
const roomId=(n:string)=>/^(?:[0-9]|10|11)$/.test(n)
const fromRoom=incoming.get('room')||''
const route=(incoming.get('route')||'').slice(0,36).split('-').slice(0,12).filter(roomId).map(Number)
const openPanel=incoming.get('open')
;($('retryBoot') as HTMLAnchorElement).href=location.href
let renderer:T.WebGLRenderer,portals:PortalRenderer
let ready=false,active=false,hidden=false,frozen=false
let theatre:Theatre
let t=0,prev=0,baseFov=61,conducted=-1
function resize(){
  if(!portals)return
  c.aspect=innerWidth/innerHeight
  c.fov=baseFov=c.aspect<1?Math.min(89,62+(1-c.aspect)*51):61
  c.updateProjectionMatrix()
  const cap=[.70,.90,1,1.5][portals.quality]
  const scale=Math.min(devicePixelRatio*(portals.quality===3?1.3:1),cap,Math.sqrt([1300000,2073600,3686400,8294400][portals.quality]/(innerWidth*innerHeight)))
  portals.clear();renderer.setPixelRatio(scale);renderer.setSize(innerWidth,innerHeight,false)
  if(theatre)theatre.pending=true
}
function quality(i:number){
  const changed=portals.quality!==i
  portals.quality=i;strandQuality(i)
  Array.from($('quality').children).forEach((el,n)=>el.setAttribute('aria-pressed',String(n===i)))
  if(ready&&!changed)return
  resize()
  if(ready)portals.warm()
}
function pause(show:boolean){
  panel.hidden=!show;p.keys.clear();p.axes.set(0,0)
  if(show){
    book()
    document.body.classList.remove('quiet');document.exitPointerLock?.()
    if(!touch)$('resume').focus({preventScroll:true})
    panel.scrollTop=0
  }else{
    document.body.classList.toggle('quiet',hidden)
    if(!p.auto)lock()
  }
}
function lock(){
  if(!touch&&!document.pointerLockElement){
    try{ Promise.resolve(canvas.requestPointerLock?.()).catch(()=>{}) }catch{}
  }
}
function enter(auto:boolean){
  if(!ready)return
  active=true;document.body.dataset.state='walk';sound.start();chapter(p.i)
  p.setTour(auto);pause(false)
  pop('tip',5400,auto?(touch?'轻触画面接管镜头':'P 键接管镜头　·　H 隐藏界面'):touch?'左侧滑动行走　·　右侧拖动观察':'WASD 行走　·　E 观演　·　C 近看　·　P 漫游　·　Tab 指南')
}
function takeOver(){
  if(p.auto||director.locked){
    p.yaw=c.rotation.y;p.pitch=c.rotation.x
    p.setTour(false);director.release()
    director.close=T.MathUtils.clamp((1-c.fov/baseFov)/.62,0,1)
    $('watch').textContent='观演'
  }
}
function observe(art=false){
 const leave=art?director.viewingArt:director.locked
 takeOver()
 if(!leave)director.follow(art)
 pause(false)
 $('watch').textContent=leave?'观演':'自由'
 pop('notice',2450,leave?'自由探索':art?'第十三幅画　·　山茶':score(p.i).title+(touch?'　·　轻触自由结束观演':'　·　E 退出　·　按住 C 看面部'))
}
function tour(){
  if(!active){enter(true);return}
  if(p.auto)takeOver();else{director.release();p.setTour(true)}
  $('watch').textContent='观演';pause(false)
  if(p.auto)document.exitPointerLock?.()
  pop('notice',2000,p.auto?(touch?'自动漫游　·　轻触画面接管镜头':'自动漫游　·　按 P 接管镜头'):'自由探索')
}
let printing=false
function photograph(){
 if(!active||printing||theatre.active)return
 printing=true
 const title=album.revealed&&p.i===0&&(director.viewingArt||p.visitPainting)?'第十三幅画 · 山茶':names[p.i][0]
 portals.photograph(p.i,c,t,blob=>{
    printing=false
    if(!blob){pop('notice',2400,'未能生成图片，请降低画质后重试');return}
    const link=document.createElement('a')
    link.download='万象之门 · '+title+'.png'
    link.href=URL.createObjectURL(blob);link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),15000)
 })
}
function volume(){
  sound.mute(!sound.muted);$('sound').textContent=sound.muted?'已关闭':'已开启'
}
async function full(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{pop('notice',1600,'当前浏览器未允许全屏')}
}
let dragging=false
const pointers=new Map<number,{x:number,y:number,stick:boolean}>()
function leaveStage(){
  $('sound').textContent=sound.muted?'已关闭':'已开启'
  canvas.blur()
  document.body.dataset.state=active?'walk':'intro'
  document.body.classList.toggle('quiet',hidden)
  document.body.classList.remove('filmclean')
  if(active&&!p.auto)lock()
  prev=performance.now()
  p.keys.clear()
}
function joinStage(unlock=true){
 if(!ready||theatre.active)return
 p.keys.clear();p.axes.set(0,0);panel.hidden=true
 document.exitPointerLock?.()
 guest.blend.clear()
 if(unlock)sound.start()
 theatre.enter(p.i,t)
}
function inputs(){
  intro.onclick=ev=>{
    const target=ev.target as Element
    if(target.closest('#captureEntry')){joinStage();theatre.studio.toggle()}
    else if(target.closest('#stageEntry'))joinStage()
    else enter(target.closest('#play')!==null)
  }
  $('guestToggle').onclick=()=>playGuest(!guest.using)
  $('screening').onclick=()=>joinStage()
  $('saveView').onclick=photograph
  $('resume').onclick=()=>pause(false)
  $('help').onclick=()=>pause(true)
  $('watch').onclick=()=>observe();$('viewRose').onclick=()=>observe(true)
  $('tour').onclick=$('auto').onclick=tour
  $('full').onclick=full;$('home').onclick=()=>{p.reset();pause(false)}
  $('sound').textContent='已开启';$('sound').onclick=volume
  ;[...$('quality').children].forEach((el,i)=>{(el as HTMLElement).onclick=()=>quality(i)})
  window.addEventListener('blur',()=>{p.keys.clear();dragging=false;p.axes.set(0,0);pointers.clear();$('stick').style.display='none'})
  let resized=0
  window.addEventListener('resize',()=>{
    resize()
    clearTimeout(resized)
    resized=window.setTimeout(()=>{if(ready)portals.warm()},160)
  })
  window.addEventListener('keydown',e=>{
    if(!ready||shortFilm.open)return
    const k=e.code
    if(theatre.active){theatre.key(e);return}
    if(k==='KeyK'&&!e.repeat){joinStage();theatre.studio.toggle();return}
    if(k==='KeyT'&&!e.repeat){joinStage();return}
    if(k==='Tab'||k==='Space'||k.startsWith('Arrow'))e.preventDefault()
    if(e.repeat)return
    if(!active){
      if(['Space','Enter','KeyP','KeyW'].includes(k)){enter(k==='KeyP');if(k==='KeyW')p.keys.add(k)}
      return
    }
    if(k==='Tab'){pause(panel.hidden);return}
    if(k==='KeyG'){photograph();return}
    if(k==='Escape'){
      if(!panel.hidden)pause(false)
      else if(!document.pointerLockElement)pause(true)
      return
    }
    if(!panel.hidden)return
    if(k==='KeyJ'&&guest.source)playGuest(!guest.using)
    if(k==='KeyH'){hidden=!hidden;document.body.classList.toggle('quiet',hidden)}
    if(k==='KeyF')void full()
    if(k==='KeyP')tour()
    if(k==='KeyE')observe()
    if(k==='KeyV'&&album.revealed&&p.i===0)observe(true)
    if(k==='KeyM'){volume();pop('notice',1500,sound.muted?'环境音已关闭':'环境音已开启')}
    if(k==='KeyR')p.reset()
    if(/^Digit[1-4]$/.test(k)){quality(+k.slice(-1)-1);pop('notice',1500,'画质 · '+['低','中','高','极致'][portals.quality])}
    if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k)&&p.auto){takeOver();lock()}
    p.keys.add(k)
  })
  window.addEventListener('keyup',e=>p.keys.delete(e.code))
  document.addEventListener('pointerlockchange',()=>{
    if(!document.pointerLockElement&&active&&panel.hidden&&!p.auto)pop('tip',3000,'点击画面继续观察　·　Tab 打开指南')
  })
  document.addEventListener('mousemove',e=>{
    if(!theatre.active&&active&&!p.auto&&!director.locked&&panel.hidden&&(document.pointerLockElement===canvas||dragging))p.turn(e.movementX*(1-director.close*.71),e.movementY*(1-director.close*.71))
  })
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    if(!active||!panel.hidden)return
    if(p.auto)takeOver()
    if(e.pointerType==='mouse'){dragging=true;if(e.button===2)p.keys.add('Inspect');lock();return}
    canvas.setPointerCapture(e.pointerId)
    const stick=e.clientX<innerWidth*.46
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,stick})
    if(stick)($('stick').firstElementChild as HTMLElement).style.transform='translate(0px,0px)'
    if(stick)Object.assign($('stick').style,{display:'block',left:e.clientX+'px',top:e.clientY+'px'})
  }
  canvas.onpointermove=e=>{
    const a=pointers.get(e.pointerId)
    if(!a||!panel.hidden)return
    const dx=e.clientX-a.x,dy=e.clientY-a.y
    if(a.stick){
      p.axes.set(dx/46,dy/46).clampLength(0,1)
      ;($('stick').firstElementChild as HTMLElement).style.transform='translate('+p.axes.x*33+'px,'+p.axes.y*33+'px)'
    }else{if(director.locked&&Math.hypot(dx,dy)>3)takeOver();p.turn(dx*1.9,dy*1.9);a.x=e.clientX;a.y=e.clientY}
  }
  window.addEventListener('pointerup',e=>{dragging=false;if(e.button===2)p.keys.delete('Inspect')})
  canvas.onpointercancel=canvas.onpointerup=e=>{
    if(pointers.get(e.pointerId)?.stick){p.axes.set(0,0);$('stick').style.display='none'}
    pointers.delete(e.pointerId)
  }
}
function draw(delta?:number){
  p.sync(c)
  if(active&&delta!==undefined)director.compose(p,c,delta,baseFov,true)
  if(!active){
    c.position.x=.095*Math.sin(t*.238)
    c.position.y+=.019*Math.cos(t*.47)
    c.rotation.y=.011*Math.sin(t*.238)
    if(c.aspect<.8)c.rotation.x=-.034
  }
  portals.focusDistance=director.distance
  portals.aperture=delta===undefined?(c.userData.aperture??0):director.depth
  if(c.userData.manualFocus&&delta===undefined)portals.focusDistance=c.userData.manualFocus
  portals.draw(p.i,c,t)
}
function step(dt:number){
  if(active&&panel.hidden){
    let remain=dt
    while(remain>.00001){const ds=Math.min(remain,1/90);p.step(ds);remain-=ds}
  }
  if(!panel.hidden){sound.update(p,t,dt,false);return}
  if(p.auto&&conducted!==p.take){
    conducted=p.take
    const next=(p.i+1)%12
    if(next>0)worlds[next]!.portrait!.userData.cue(t,p.nextArrival())
  }
  if(guest.using&&guest.source){
    guest.clock+=dt
    const v=guest.source.sample(guest.clock)
    if(v)guest.blend.accept(v)
    guest.blend.drive(p.i,dt)
  }
  t+=dt
  draw(dt);sound.update(p,t,dt,active&&panel.hidden)
}
function tick(ms:number){
  requestAnimationFrame(tick)
  if(!frozen&&!document.hidden&&!shortFilm.open){
    // Reserve compute time for tracking. On high-refresh monitors the
    // capture dock keeps up to 80 fps, extraction previews up to 43 fps.
    // Walking, recorded clips and regular performances remain uncapped.
    if(theatre.active&&!theatre.pending){
      const studio=theatre.studio
      if((studio.mode==='camera'||studio.mode==='file')&&ms-prev<(studio.extracting?23:12.4))return
    }
    const dt=Math.min(.068,Math.max(0,(ms-prev)/1000))
    if(theatre.active)theatre.frame(dt);else step(dt)
  }
  prev=ms
}
async function stage(i:number){
  const scene=new T.Scene();scene.name=names[i][0]
  const animate=await(i===0?museum(scene):[1,2,5,6].includes(i)?gardens(i,scene):epochs(i,scene))
  const studioArt=enrich(i,scene)
  doors[i].forEach(d=>d.build(scene))
  const fx=effects(i,scene,doors[i])
  const person=await painter(i)
  const [x,z]=positionOfPainter(i)
  person.root.position.set(x,0,z);person.root.rotation.y=i===0?.55:.33
  scene.add(person.root)
  lightRig(i,person.root,scene)
  worlds[i]={scene,portrait:person.root,update:(t,cam)=>{
    animate(t,cam);studioArt(t,cam);fx(t)
    if(guest.using&&!theatre?.active)live5.room=i
    person.update(t,cam)
  }}
}
const waitPaint=()=>new Promise(r=>requestAnimationFrame(r))
const loadingProfile:{label:string,ms:number}[]=[]
const begin=performance.now()
function mark(label:string){loadingProfile.push({label,ms:Math.round(performance.now()-begin)})}
async function boot(){
  renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
  portals=new PortalRenderer(renderer);quality(touch?1:2)
  const warm=new T.WebGLRenderTarget(96,54,{colorSpace:T.SRGBColorSpace,samples:portals.quality>=2?2:0})
  const look=new T.PerspectiveCamera(100,16/9,.008,260)
  const compilation:Promise<unknown>[]=[]
  const meter=$('meter').firstElementChild as HTMLElement
  const meterAt=(n:number)=>{
    const pct=Math.round(n)+'%'
    if($('percent').textContent===pct)return
    meter.style.width=n+'%';$('percent').textContent=pct
    if(shortFilm.open)describeFilm()
  }
  meterAt(4);await waitPaint()
  $('loading').textContent='正在加载画家与十二幕动作'
  assetProgress((n,total)=>{
    meterAt(4+37*n/total)
    $('loading').textContent='画家与动作　'+(n/1e6).toFixed(1)+' / '+(total/1e6).toFixed(1)+' MB'
  })
  sound.prepare();mark('sound')
  await Promise.all([
    preloadGallery(),paints('nuit','paint','cypress','giverny','leaves','blossom','paper','wood','wash','ink','print','sakura'),
    preloadPainter(renderer),fibreData()
  ])
  assetProgress()
  mark('assets');meterAt(41)
  const order=[0,1,2,5,10,11,3,4,6,7,8,9]
  for(let j=0;j<order.length;j++){
    const i=order[j]
    $('loading').textContent='布置画境　'+names[i][0]
    meterAt(42+j*2.5)
    await waitPaint();await stage(i);mark('stage '+i)
    const w=worlds[i]!
    p.sync(c);w.update(0,c)
    // Submit all materials before the visitor enters the gallery.
    renderer.setRenderTarget(warm)
    compilation.push(renderer.compileAsync(w.scene,c));mark('submit '+i)
    renderer.setRenderTarget(null)
  }
  $('loading').textContent='预热光影与材质';meterAt(72)
  await Promise.all(compilation);mark('materials')
  const foyer=worlds[0]!
  foyer.portrait!.visible=false
  bakeSun(renderer,foyer.scene);captureBrass(renderer,foyer.scene)
  foyer.portrait!.visible=true;mark('skylight')
  for(const i of order){
    const w=worlds[i]!
    for(const z of [6.9,-6.4,i===0?4.99:-4.96,3.35]){
      look.position.set(0,1.62,z);look.rotation.y=z<0?Math.PI:0
      look.updateMatrixWorld();w.update(0.0001*(z+8),look)
      const painting=w.scene.userData.commission as T.Group|undefined
      if(painting)painting.visible=true
      renderer.setRenderTarget(warm);renderer.render(w.scene,look)
      renderer.setRenderTarget(null)
      if(painting)painting.visible=false
    }
    meterAt(74+24*(order.indexOf(i)+1)/order.length)
    await waitPaint();mark('warm '+i)
  }
  warm.dispose();portals.warm();meterAt(100)
  // Resume in the same room with the collected colours. No user media
  // or capture data is sent across the document boundary.
  if(roomId(fromRoom)){
    for(const id of route)if(id!==0)album.visit(id,-24)
    if(Number(fromRoom)!==0)p.start(Number(fromRoom),0,4.92,0,.012)
  }
  $('loading').textContent='开启画境'
  draw();await waitPaint();draw()
  mark('ready');theatre=new Theatre(canvas,portals,leaveStage,sound,p,quality)
  theatre.studio.onCast=saveGuest
  theatre.studio.onClear=()=>{guest.using=false;guest.source=null;guest.blend.clear();creditGuest()}
  inputs();ready=true
  document.body.dataset.state='intro'
  if(openPanel==='capture'||openPanel==='theatre'){
    joinStage(false)
    if(openPanel==='capture')theatre.studio.toggle()
  }
  if(shortFilm.open)describeFilm()
  if(new URLSearchParams(location.search).has('qa')){
    Object.assign(window,{portalQA:{
      p,c,portals,renderer,worlds,controls:doors,album,director,theatre,ready,sound,enableStrands,optics5,production,loadingProfile,guest,audio:()=>sound.capture(),
      pose:(i:number,x:number,z:number,yaw=0,pitch=.042,time=9.33,y=1.62)=>{
        frozen=true;active=true;intro.style.display='none';document.body.dataset.state='walk';document.body.classList.add('quiet')
        director.release();p.start(i,x,z,yaw,pitch);p.p.y=y;t=time;draw()
      },
      step,draw,quality,freeze:(b:boolean)=>{frozen=b},tour:()=>p.setTour(true)
    }})
  }
  prev=performance.now();requestAnimationFrame(tick)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();document.body.dataset.state='boot';$('loading').textContent='正在恢复图形设备…'})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
boot().catch(e=>{
 console.error(e)
 assetProgress()
 $('loading').textContent=/WebGL|DecompressionStream/i.test(String(e))?'请启用硬件加速，或先看一分钟影片。':'部分素材没有加载完成，请检查网络后重试。'
 $('percent').textContent=''
 $('retryBoot').hidden=false
 if(shortFilm.open)describeFilm()
})
