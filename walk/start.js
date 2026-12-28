import {L,mod,name,en,colour,view,clamp,player} from './space.js'
import {camera} from './camera.js'
import {bridge} from './bridge.js'
import {environment} from './sound.js'
import {paint} from './flower.js'

const el=id=>document.getElementById(id)
performance.mark('shell')
const $=document.body
const coarse=matchMedia('(pointer:coarse)').matches||(/MicroMessenger|Android|iPhone|iPad/.test(navigator.userAgent)&&navigator.maxTouchPoints>0)
const narrow=coarse||innerWidth<700
const query=new URLSearchParams(location.search)
const check=query.has('qa')
const canvas=el('view')
let render,rooms,director,order=[0],last=0,active=true,showing=false
const s={coarse,aspect:innerWidth/innerHeight,t:0,s:0,x:0,y:1.62,yaw:0,tilt:.043,fov:65,speed:0,active:false,
 auto:false,focus:false,room:0,panel:false,completed:false,hi:true,sound:!coarse}
const sound=environment(s)
let hint,lastEvent,rose=0,uiMode='',tally=0,previous=0,slow=0,mask=0,opened=false
let scale=1,desired=1,portrait,failed=false,first=0
const pad=n=>('0'+n).slice(-2)
const tag=n=>['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][n]
const markers=[]
for(let i=0;i<12;i++)markers.push(el('progress').appendChild(document.createElement('i')))
function writeStatus(){
 const i=s.room
 el('chapter').textContent=tag(i)+'　/　'+en[i]
 el('title').textContent=name[i]
 el('count').textContent=pad(order.length)+' / 12'
 for(const [k,node] of markers.entries()){
   node.style.background=order.includes(k)?colour[k]:''
   node.classList.toggle('on',k===i)
 }
 const tail='?room='+i+'&route='+order.join('-')
 el('full').href='./full.html'+(s.active?tail:'')
 for(const [id,page] of [['stage','theatre'],['lab','capture']])el(id).href='./full.html'+tail+'&open='+page
 el('endPicture').hidden=!s.completed
}
function mode(){
 const t=s.auto?'auto':s.focus?'focus':director?.moving?'moving':'manual'
 if(t===uiMode)return
 uiMode=t
 el('tour').setAttribute('aria-pressed',String(s.auto))
 el('tour').querySelector('span').textContent=s.auto?'暂停':'漫游'
 el('find').textContent=s.focus?'恢复视角':'看画家'
 el('next').setAttribute('aria-label',s.auto?'下一扇门':director?.moving?'停下':'下一扇门')
}
function tell(message,time=2300){
 clearTimeout(hint);const box=el('hint')
 box.textContent=message;box.hidden=false
 hint=setTimeout(()=>box.hidden=true,time)
}
s.onMode=mode
s.stick=(x,y,dx,dy)=>{
 const stick=el('stick')
 stick.hidden=x===undefined
 if(!stick.hidden){
   stick.style.left=x+'px';stick.style.top=y+'px'
   stick.firstElementChild.style.transform='translate('+dx*34+'px,'+dy*34+'px)'
 }
}
s.start=()=>{
 $.classList.add('inside')
 writeStatus();sound.awaken();mode()
 if(!opened){
   opened=true
   tell(coarse?'轻触穿门 · 左侧行走 · 右侧环顾':'点击穿门 · WASD 移动 · 拖动环顾',1950)
 }
}
function change(i,way){
 const fresh=!order.includes(i)
 if(fresh)order.push(i)
 s.completed=order.length===12
 $.dataset.scene=String(i)
 if(fresh&&s.completed)tell('十二色已齐 · 回到序厅，完成最后一幅画',4100)
 writeStatus()
 if(check)stats.visits.push({room:i,way,frame:tally,time:s.t,d:s.s})
}
function folio(){
 if(s.panel){dismiss();return}
 s.panel=true;director.release()
 const box=el('places')
 box.replaceChildren()
 el('total').textContent='PORTAL　/　'+pad(order.length)+' OF 12'
 for(let i=0;i<12;i++){
    const button=document.createElement('button')
    const photo=button.appendChild(document.createElement('canvas'))
    photo.width=234;photo.height=156
    const layer=render.backend?.rooms?.[i]||rooms[i]
    const show=img=>{
      const tile=img.width/3
      if(tile>0)photo.getContext('2d').drawImage(img,0,tile/3,tile*2,tile*4/3,0,0,234,156)
    }
    show(layer.mid||layer.img)
    if(!layer.mid&&layer.img===layer.base){
      const thumb=new Image();thumb.decoding='async'
      thumb.onload=()=>{if(photo.isConnected)show(thumb)}
      thumb.src='./walk/rooms/m'+i+'.webp'+WALK_VERSION
    }
    button.appendChild(document.createElement('span')).textContent=name[i].replace('序厅 · ','')
    if(order.includes(i))button.appendChild(document.createElement('i')).style.background=colour[i]
    button.setAttribute('aria-current',String(s.room===i))
    button.onclick=()=>{dismiss();director.jump(i)}
    box.appendChild(button)
 }
 el('note').textContent=s.completed?'已收集全部颜色，点击「看第十三幅画」打开你的山茶。':'每走进一幅画，就留下一种颜色。集齐十二色后回序厅看画。'
 el('shade').hidden=false;el('detail').setAttribute('aria-pressed',String(s.hi))
}
function dismiss(){
 el('shade').hidden=el('bloom').hidden=true;s.panel=false;showing=false;last=performance.now()
}
s.finish=()=>{
 s.panel=true;showing=true;rose=performance.now()
 el('bloom').hidden=false;el('shade').hidden=true
 paint(el('flower'),order,0)
}
function save(src,title,blob){
 if(src)return src.toBlob(blob=>save(null,title,blob))

   if(!blob)return
   const link=document.createElement('a')
   link.href=URL.createObjectURL(blob);link.download=title+'.png'
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
function bind(){
 const on=(name,fn)=>el(name).onclick=fn
 el('mute').setAttribute('aria-pressed',String(s.sound))
 on('auto',()=>director.toggle());on('tour',()=>director.toggle())
 on('back',()=>director.trip(-1))
 on('next',()=>director.moving&&!s.auto?director.quiet():director.trip(1,s.auto))
 on('enter',()=>director.trip())
 on('map',folio);on('cancel',dismiss);on('resume',dismiss)
 on('shade',e=>{if(e.target===el('shade'))dismiss()})
 on('again',dismiss);on('take',()=>save(el('flower'),'第十三幅画 · 山茶'))
 on('find',()=>{dismiss();director.focus()})
 on('reset',()=>{dismiss();director.jump(0);if(s.completed)s.finish()})
 on('detail',()=>{
    s.hi=!s.hi;el('detail').setAttribute('aria-pressed',String(s.hi))
    scale=1;resize()
 })
 on('endPicture',()=>{director.jump(0);s.finish()})
 on('mute',()=>{s.sound=!s.sound;el('mute').setAttribute('aria-pressed',String(s.sound));sound.refresh()})
 const clear=()=>{last=performance.now();director.release();sound.refresh()}
 document.addEventListener('visibilitychange',clear)
 window.addEventListener('pageshow',clear)
 window.addEventListener('resize',resize)
 window.visualViewport?.addEventListener('resize',resize)
 window.addEventListener('keydown',e=>{
   if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
   if(e.code==='Tab'&&!s.panel&&s.active){e.preventDefault();folio();return}
   if(e.code==='Escape'){if(s.panel)dismiss();else if(s.active)folio();return}
   if(s.panel)return
   if(e.code==='KeyH')$.classList.toggle('clean')
   if(e.code==='KeyF'){if(document.fullscreenElement)void document.exitFullscreen();else void $.requestFullscreen?.()}
   if(e.code==='KeyM')el('mute').click()
   if(e.code==='KeyG'&&!render.photo())tell('当前模式请使用系统截图')
   if(e.code==='KeyV'&&s.completed)s.finish()
   if(e.code==='KeyK'||e.code==='KeyT')location.href=el(e.code==='KeyK'?'lab':'stage').href
 })
}
function resize(){
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
 s.aspect=w/h
 const cap=narrow?1500000:3590000
 const base=Math.min(devicePixelRatio||1,narrow?2:1.55,Math.sqrt(cap/(w*h)))
 desired=Math.max(.5,base*(s.hi?1:.68)*scale)
 s.width=Math.round(w*desired);s.height=Math.round(h*desired)
 const factor=Math.min(desired,narrow?1.07:1.12,Math.sqrt(940000/(w*h)))
 const a=Math.round(w*factor),b=Math.round(h*factor)
 if(canvas.width!==a||canvas.height!==b){canvas.width=a;canvas.height=b}
}
const stats={visits:[],frames:0,paths:[],present:0,ready:0,slow:[],gaps:[],notes:[]}
const cadence=[]
function tick(ts){
 requestAnimationFrame(tick)
 if(document.hidden||!active)return
 const from=performance.now()
 const gap=(ts-last)*.001
 const dt=last?clamp(gap,0,.182):0
 last=ts
 if(s.panel){
   if(showing){
     const phase=(ts-rose)/1660
     paint(el('flower'),order,phase)
     if(phase>1.22)showing=false
   }
   return
 }
 const steps=Math.max(1,Math.ceil(dt*60))
 for(let i=0;i<steps;i++){
   s.t+=dt/steps
   director.frame(dt/steps)
 }
 render.draw(view(s,s.aspect),s.t,Math.floor(s.s/L))
 const drew=performance.now()
 tally++
 if(!first){
   first=ts||1;stats.ready=performance.now()
   $.dataset.ready='1';performance.mark('walk-ready')
   requestAnimationFrame(()=>{stats.present=performance.now();performance.mark('walk-present');setTimeout(render.begin,5)})
 }
 if(check){
    stats.frames=tally
    if(gap>0&&cadence.length<44000)cadence.push([+ts.toFixed(1),+(gap*1000).toFixed(2),+s.s.toFixed(4),s.room])
 }
 sound.frame(dt)

 if(check&&performance.now()-from>14)stats.slow.push([+from.toFixed(1),+(drew-from).toFixed(1),+(performance.now()-drew).toFixed(1)])
}
async function boot(){
 const sources=INLINE_PANELS
 rooms=sources.map(src=>{
   const base=new Image();base.decoding='async';base.src=src
   return {base,img:base,prev:null,change:-100,rank:0}
 })
 Promise.all(rooms.slice(0,2).map(r=>r.img.decode?.())).then(()=>performance.mark('opening-decoded')).catch(()=>{})
 performance.mark('seeds')
 resize()
 $.dataset.render='perspective'
 render=bridge(canvas,rooms,s,sources,stats,check,blob=>save(null,'万象之门 · '+name[s.room],blob))
 director=camera(s,change);director.bind(canvas)
 writeStatus();bind()
 if(check){
  Object.assign(window,{walkQA:{s,stats,cadence,director,rooms,get actor(){return render.backend?.actor},get renderer(){return render},
    still(x,z,yaw=0,tilt=0,y=1.62,fov=64,time=7.2){
      active=false
      Object.assign(s,{x,y,s:z,yaw,tilt,fov,t:time,room:mod(Math.floor(z/L))})
      if(render.backend){render.backend.render.draw(view(s,s.aspect),time,Math.floor(z/L));return el('surface')}
      render.draw(view(s,s.aspect),time,Math.floor(z/L));return canvas
    },resume(){last=performance.now();active=true}}})
 }
 tick(performance.now())
}
boot().catch(err=>{console.error(err);el('failure').hidden=false})
