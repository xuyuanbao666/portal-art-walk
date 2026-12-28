import {Reader5,type Recognition5} from './capture5.ts'
import {CaptureMix,CaptureTake,snapshot5} from './take5.ts'
import {live5} from './input5.ts'
const $=(x:string)=>document.getElementById(x)!
const input=(x:string)=>$(x) as HTMLInputElement
const button=(x:string)=>$(x) as HTMLButtonElement
const text=(x:string,v:string)=>{if($(x).textContent!==v)$(x).textContent=v}
const short=(t:number)=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
type Mode='idle'|'camera'|'file'|'take'
const routes=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]

export class Session5 {
 onCast:()=>void=()=>{}
 onClear:()=>void=()=>{}
 release:()=>void=()=>{}
 private reader?:Reader5
 private scope=$('seen') as HTMLCanvasElement
 private ctx=this.scope.getContext('2d')!
 private video=$('mirror') as HTMLVideoElement
 private stream?:MediaStream
 private url=''
 private generation=0
 private sent=-1
 private duration=0
 private playing=0
 private stopAtEnd=false
 private nextIsScan=false
 private scanning=false
 private gpuFailure=false
 private rateAt=0
 private rates=0
 private prepared=-1
 get extracting(){return this.scanning}
 private sampleIndex=0
 private seen=0
 private fails=0
 private isPaused=false
 mode:Mode='idle'
 recording=false
 take=new CaptureTake()
 mix=new CaptureMix()
 get open(){return !staging().hidden}
 get folded(){return staging().classList.contains('folded')}
 onLayout:()=>void=()=>{}
 private fold(value:boolean){
   staging().classList.toggle('folded',value)
   $('labFold').setAttribute('aria-expanded',String(!value))
   text('labFold',value?'展开':'收起')
   $('labFold').title=value?'展开控制面板':'只收起面板，保留追踪'
   this.onLayout()
 }
 constructor(private wake:(close:boolean)=>void){
   const choose=(picker:string,fn:(f:File)=>void)=>{input(picker).onchange=()=>{
    const f=input(picker).files?.[0]
    if(f)fn(f)
    input(picker).value=''
   }}
   $('captureLab').onclick=()=>this.toggle()
   $('labClose').onclick=()=>this.close()
   $('labFold').onclick=()=>this.fold(!this.folded)
   $('labCamera').onclick=()=>void this.fromCamera()
   $('labMovie').onclick=()=>{this.nextIsScan=false;input('mediaFile').click()}
   $('labExtract').onclick=()=>{this.nextIsScan=true;input('mediaFile').click()}
   $('labLoad').onclick=()=>input('motionFile').click()
   $('labStop').onclick=$('liveClear').onclick=()=>this.halt()
   $('labTrack').onclick=()=>this.record()
   $('labReplay').onclick=()=>this.replay()
   $('labSave').onclick=()=>this.save()
   $('labCast').onclick=()=>{if(this.take.valid&&!this.recording)this.onCast()}
   $('labZero').onclick=()=>this.hint(this.mix.zero()?'中性表情已标定':'请先让面部进入画面。')
   $('labDelete').onclick=()=>{this.onClear();this.halt();this.take=new CaptureTake();this.ui();this.hint('本次动作已清空。')}
   $('labCard').addEventListener('click',()=>{
     document.body.classList.remove('filmclean')
     if(!this.open)this.toggle()
     else this.fold(false)
   })
   for(const [key,field] of [['labFace','face'],['labHand','hand'],['labFlip','flip']] as const){
    $(key).onclick=()=>{$(key).setAttribute('aria-pressed',String(this.mix[field]=!this.mix[field]));this.wake(false)}
   }
   choose('mediaFile',f=>this.fromVideo(f))
   choose('motionFile',f=>{void this.fromFile(f)})
   this.video.onended=()=>{if(this.mode==='file')this.stopAtEnd=true}
   this.video.onerror=()=>{if(this.mode==='file'&&this.url)this.fail('影片无法解码，换一段浏览器能打开的 MP4 或 WebM。')}
   window.addEventListener('pagehide',()=>this.halt())
   document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&this.mode==='camera'){this.halt();this.hint('离开画面已自动释放摄像头。')}
   })
   this.ui()
 }
 private ui(){
   const feed=this.mode==='camera'||this.mode==='file'
   ;($('labCompute') as HTMLSelectElement).disabled=feed
   $('inputView').hidden=!feed
   $('labSignal').hidden=this.mode==='idle'
   $('liveClear').hidden=this.mode!=='camera'
   button('labZero').disabled=!feed||this.scanning
   button('labTrack').disabled=!feed||this.scanning
   button('labStop').disabled=this.mode==='idle'
   text('labTrack',this.scanning?'逐帧提取中':this.recording?'结束录制':'录制动作')
   $('labTrack').setAttribute('aria-pressed',String(this.recording))
   text('labCard',this.mode==='camera'?'● 摄像头开启':this.mode==='take'?'动作回放':this.mode==='file'?'视频驱动':'')
   for(const k of ['labSave','labReplay','labDelete','labCast'])button(k).disabled=!this.take.valid||this.recording
   $('captureLab').setAttribute('aria-pressed',String(this.open))
   text('labFrames',this.take.valid?this.take.frames.length+' 帧 · '+this.take.length.toFixed(1)+' 秒':'尚未保存动作')
 }
 private hint(s:string){text('labNote',s)}
 toggle(){
   if(this.open){this.close();return}
   staging().hidden=false
   this.fold(false)
   staging().scrollTop=0
   document.body.classList.add('tracking5')
   document.body.classList.remove('filmclean')
   this.wake(true)
   this.ui()
 }
 close(){
   this.release();this.halt();staging().hidden=true
   document.body.classList.remove('tracking5')
   this.ui()
 }
 private fail(reason:string){
   this.halt()
   this.hint(reason)
 }
 halt(){
   this.generation++
   this.stream?.getTracks().forEach(t=>t.stop())
   this.reader?.stop();this.reader=undefined;this.stream=undefined
   this.mode='idle'
   this.video.pause()
   this.video.srcObject=null
   this.video.removeAttribute('src')
   this.video.load()
   if(this.url)URL.revokeObjectURL(this.url)
   this.url=''
   this.recording=false;this.scanning=false;this.sampleIndex=0;this.prepared=-1;this.playing=0;this.duration=0;this.seen=0;this.sent=-1;this.fails=0
   text('labRate','')
   this.isPaused=this.stopAtEnd=false
   this.mix.clear()
   this.ui();this.hint('默认表演已恢复。')
   text('labChannels','等待输入')
   for(const id of ['blinkMeter','smileMeter','handMeter'])$(id).style.width='0%'
   this.ctx.clearRect(0,0,this.scope.width,this.scope.height)
 }
 private begin(mode:Mode){
   this.halt();this.mode=mode;this.wake(false);this.ui()
   return this.generation
 }
 private startReading(id:number,retry=false){
   const option=($('labCompute') as HTMLSelectElement).value
   const accel=!retry&&(option==='GPU'||option==='AUTO'&&!this.gpuFailure&&
     typeof OffscreenCanvas!=='undefined'&&navigator.hardwareConcurrency>=8&&!matchMedia('(pointer:coarse)').matches)
   const device=accel?'GPU':'CPU'
   this.rates=0;this.rateAt=0
   text('labRate',device+' · 启动')
   this.hint(retry?'加速暂不可用，已切换到 CPU 兼容模式。':accel?'正在预热本机追踪器，首次使用需要一些时间。':'正在加载本机追踪器…')
   const r=this.reader=new Reader5(d=>{
    if(this.generation!==id||this.reader!==r)return
    const now=performance.now()
    if(!this.rateAt){this.rateAt=now;text('labRate',device+' · 采样中')}
    else if(++this.rates&&now-this.rateAt>=820){
      text('labRate',device+' · '+(this.rates*1000/(now-this.rateAt)).toFixed(1)+' Hz')
      this.rates=0;this.rateAt=now
    }
    const hasData=d.face||d.hands[0]||d.hands[1]
    const sample=snapshot5(d,d.time/1000)
    this.seen++;this.fails=hasData?0:this.fails+1
    this.mix.accept(sample)
    if(this.recording){
      this.take.push(this.mix.recorded(sample))
      if(this.take.frames.length>=60000){
        this.halt();this.hint('已达到单段容量，可导出当前动作。');return
      }
      if(this.seen%3===0)text('labFrames','● '+this.take.frames.length+' 帧 · '+this.take.length.toFixed(1)+' 秒')
    }
    this.overlay(d)
    const labels=[d.face?'面部':'',d.hands[0]?'左手':'',d.hands[1]?'右手':''].filter(Boolean)
    text('labChannels',labels.length?labels.join(' · '):'未检测到面部或手')
    if(this.scanning){
      this.sampleIndex++
      const video=this.video,next=this.sampleIndex/30
      if(next>=video.duration-.0001){
        const valid=this.take.valid
        this.halt();if(valid)this.replay()
        this.hint(valid?'已提取完整动作，正在回放。':'片段里没有足够的人脸或手部关键点。')
      }else{
        if(this.prepared!==this.sampleIndex)video.currentTime=next
        this.hint('按每秒 30 次提取　'+(next/video.duration*100).toFixed(1)+'%')
      }
      return
    }
    if(this.seen===1||this.fails===20||this.seen%80===0)this.hint(!hasData?'请让脸或手掌进入画面。':this.recording?'仅录制表情和关节数据。':'手握画笔或调色盘时，会优先保持握姿。')
   },e=>{
     if(id!==this.generation||this.reader!==r)return
     if(accel){
       this.gpuFailure=true;r.stop()
       this.sent=-1;this.prepared=-1
       if(this.scanning&&this.video.readyState>=1)this.video.currentTime=this.sampleIndex/30
       this.startReading(id,true)
     }else this.fail('本地追踪暂不可用。'+e.slice(0,74))
   },undefined,device)
   void r.start()
 }
 private async fromCamera(){
   const id=this.begin('camera')
   this.hint('请在浏览器中允许使用摄像头。')
   try{
    if(!navigator.mediaDevices?.getUserMedia)throw Error('Unavailable')
    const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:960},height:{ideal:720},facingMode:'user',frameRate:{ideal:30}}})
    if(id!==this.generation){stream.getTracks().forEach(t=>t.stop());return}
    this.stream=stream;this.video.srcObject=stream
    stream.getVideoTracks()[0]?.addEventListener('ended',()=>{if(this.generation===id)this.fail('摄像头已断开。')})
    this.startReading(id);await this.video.play()
   }catch(e){
    if(this.generation!==id)return
    this.fail((e as DOMException).name==='NotAllowedError'?'摄像头权限未授予。可以改用本地视频。':'摄像头未能启动。可使用本地视频，或在 localhost、HTTPS 页面重试。')
   }
 }
 private fromVideo(file:File){
   const id=this.begin('file')
   if(this.nextIsScan){
    this.scanning=true;this.recording=true
    this.take=new CaptureTake()
    this.ui()
   }
   this.url=URL.createObjectURL(file)
   this.video.src=this.url
   this.startReading(id)
 }
 private record(){
   if(!this.reader)return
   this.recording=!this.recording
   if(this.recording){this.take=new CaptureTake();this.hint('录制中，只保留动作。')}
   else this.hint(this.take.valid?'动作已暂存，可回放或导出。':'这次录制没有足够的已识别姿态。')
   this.ui()
 }
 private replay(){
   if(!this.take.valid)return
   this.begin('take');this.hint('动作循环回放。换幕可沿用这段表情和手势。')
 }
 private async fromFile(f:File){
   try{
    if(f.size>150*1024*1024)throw Error('请选择本页保存的动作 JSON。')
    const id=this.generation
    const take=CaptureTake.parse(await f.text())
    if(id!==this.generation||!this.open)return
    this.take=take;this.replay()
   }catch(e){this.hint((e as Error).message.slice(0,78))}
 }
 private save(){
   if(!this.take.valid)return
   const url=URL.createObjectURL(new Blob([JSON.stringify(this.take)],{type:'application/json'}))
   const a=document.createElement('a');a.href=url;a.download='万象之门 · 我的表演.portal.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),12000)
 }
 private overlay(d:Recognition5){
   const w=this.video.videoWidth,h=this.video.videoHeight
   if(!w||!h)return
   const canvas=this.scope,c=this.ctx
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   c.clearRect(0,0,w,h)
   c.lineWidth=1.6*w/620
   c.strokeStyle='#ffd894'
   c.fillStyle='#fff8c8'
   for(const hand of [d.land0,d.land1])if(hand){
    c.beginPath()
    for(const route of routes)route.forEach((j,k)=>{
      if(k===0)c.moveTo(hand[j*3]*w,hand[j*3+1]*h);else c.lineTo(hand[j*3]*w,hand[j*3+1]*h)
    })
    c.stroke()
    for(let j=0;j<21;j++){c.beginPath();c.arc(hand[j*3]*w,hand[j*3+1]*h,.004*w,0,Math.PI*2);c.fill()}
   }
   c.fillStyle='#91f8de'
   for(const [x,y] of d.points){c.beginPath();c.arc(x*w,y*h,.003*w,0,Math.PI*2);c.fill()}
 }
 frame(room:number,dt:number,paused:boolean,speed:number){
   if(this.mode==='idle')return
   if(this.mode==='take'){
     if(!paused)this.playing+=dt*speed
     const v=this.take.sample(this.playing)
     if(v)this.mix.accept(v)
     text('labChannels','回放　'+short(v?.t??0)+' / '+short(this.take.length))
   }else{
     const video=this.video,reader=this.reader
     if(this.stopAtEnd&&!reader?.busy){
       this.halt();this.hint(this.take.valid?'影片结束，当前动作可回放。':'影片播放结束。')
       return
     }
     if(!reader?.ready)return
     if(paused){if(!video.paused)video.pause();this.isPaused=true;return}
     // A cold device may take seconds to compile inference shaders.
     // Hold the first movie frame until recognition actually returns.
     if(this.mode==='file'&&!this.scanning&&!this.seen&&video.paused){
       if(!reader.busy&&video.readyState>=2){this.sent=video.currentTime;void reader.send(video,video.currentTime*1000)}
       return
     }
     if(!this.scanning&&video.paused&&(this.mode==='file'||this.isPaused)&&video.readyState>=2&&!video.ended){
       this.isPaused=false
       const id=this.generation
       void video.play().catch(()=>{if(this.generation===id)this.fail('播放被中止。')})
     }
     this.duration+=dt
     if(this.scanning){
       if(!video.seeking&&video.readyState>=2&&Number.isFinite(video.duration)&&!reader.busy){
          const index=this.sampleIndex
          // Seek while the workers process the immutable bitmap. The
          // preview may get one frame ahead, the recorded timestamps cannot.
          void reader.send(video,index*(1000/30)).then(ok=>{
            if(!ok||reader!==this.reader||!this.scanning||index!==this.sampleIndex)return
            const target=(index+1)/30
            if(target<video.duration-.0001){
              this.prepared=index+1
              video.currentTime=target
            }
          })
       }
     }else if(video.readyState>=2&&!reader.busy&&Math.abs(video.currentTime-this.sent)>.012){
       this.sent=video.currentTime
       void reader.send(video,(this.mode==='file'?video.currentTime:this.duration)*1000)
     }
   }
   if(!paused)this.mix.drive(room,dt)
   const f=live5.face
   const unit=(x:number)=>Math.max(0,Math.min(100,x*100)).toFixed(0)+'%'
   $('blinkMeter').style.width=unit((f?.eyeBlinkLeft??0)*live5.faceWeight)
   $('smileMeter').style.width=unit((f?.mouthSmileLeft??0)*live5.faceWeight)
   $('handMeter').style.width=unit(Math.max(...live5.handWeights))
 }
}
function staging(){return $('studio5')}
