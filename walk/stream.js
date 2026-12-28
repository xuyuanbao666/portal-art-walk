import {mod,L} from './space.js'
const thread=typeof document==='undefined'
const hidden=()=>!thread&&document.hidden

export function loadImage(url){
 if(thread)return fetch(url).then(r=>{
   if(!r.ok)throw Error('Missing panorama')
   return r.blob()
 }).then(blob=>createImageBitmap(blob))
 return new Promise((yes,no)=>{
    const image=new Image()
    image.decoding='async'
    image.onload=()=>{
       if(!url.startsWith('data:')&&image.decode)image.decode().then(()=>yes(image),()=>yes(image))
       else yes(image)
    }
    image.onerror=no;image.src=url
 })
}
export async function inlineRooms(sources){
 return Promise.all(sources.map(async src=>{
   const base=await loadImage(src)
   return {base,img:base,prev:null,change:-100,rank:0,queued:0,mid:null}
 }))
}
export function streaming(rooms,render,state,person,root=location.href,signal=()=>{}){
 let busy=0,alive=true,target=0,direction=1,intent=false
 const list=[],waiting=[],bad=new Map()
 const active=new Set()
 const loaded=new Set()
 const mobile=state.coarse
 let actors,models=0
 function now(){return state.t}
 const gap=i=>Math.min(mod(i-target),mod(target-i))
 const done=()=>{busy--;pump()}
 function pump(){
   if(!alive||hidden()||nearGate())return
   while(busy<2&&list.length){
     const job=list.shift(),r=rooms[job.id]
     const {id,key,rank}=job
     if(active.has(key)||loaded.has(key)||r.rank>=rank)continue
     if(rank===2&&gap(id)>2)continue
     if((bad.get(key)||0)>Date.now())continue
     const url=new URL('./walk/rooms/'+key+'.webp'+WALK_VERSION,root).href
     busy++;active.add(key)
     loadImage(url).then(img=>{
       active.delete(key)
       if(!alive||r.rank>=rank||rank===2&&gap(id)>2)return
       loaded.add(key)
       waiting.push({id,img,rank})
     },()=>{
       active.delete(key);bad.set(key,Date.now()+10000)
       setTimeout(()=>{if(alive&&gap(id)<2)queue()},10200)
     }).then(done,done)
   }
 }
 function queue(){
   list.length=0
   const add=(shift,rank=1)=>{
      const id=mod(target+shift*direction)
      if(rooms[id].rank>=rank)return
      const key=(rank===2?'h':'m')+id
      if(!active.has(key)&&!loaded.has(key))list.push({id,rank,key})
   }
   add(0);add(1);add(2)
   if(intent)add(-1)
   if(state.hi){add(0,2);add(1,2)}
   if(intent){
     for(const j of [3,-2,4,-3,5,-4,6,-5])add(j)
     if(state.hi)add(-1,2)
   }
   pump()
 }
 const nearGate=()=>Math.abs(state.s-Math.round(state.s/L)*L)<.94&&Math.abs(state.speed)>.25
 const deferred=[]
 const idle=()=>new Promise(resolve=>deferred.push(resolve))
 let seen=false,sharp=false
 function human(){
    if(!actors||models>0||!alive||hidden()||nearGate())return
    for(const d of (intent?[0,1,-1,2]:[0,1])){
      const i=mod(target+d*direction)
      if(actors.has(i)||(bad.get('p'+i)||0)>Date.now())continue
      models++
      actors.request(i).then(()=>{
         if(!seen){signal('artist-visible');seen=true}
      }).catch(()=>{bad.set('p'+i,Date.now()+18000)}).finally(()=>{models--;setTimeout(human,180)})
      return
    }
 }
 if(person){
   const base=new URL('./walk/players/',root).href
   // Deliberately after the first rendered frames. Even if this transfer
   // stalls, movement and all twelve portal masks are already available.
   setTimeout(async()=>{
      if(!alive)return
      try{
         const module=await import(/* @vite-ignore */base+'index.js'+WALK_VERSION)
         if(!alive)return
         actors=person(module,base,idle);human()
      }catch(e){console.warn('Character layer unavailable',e)}
   },150)
 }
 let oldTarget=0,oldIntent=false,oldHi=state.hi,oldDirection=1,last=0,prev=0
 function frame(){
   const t=now()
   target=mod(Math.floor(state.s/L))
   intent=state.active
   if(Math.abs(state.speed)>.2)direction=state.speed>0?1:-1
   if(nearGate())return
   if(oldTarget!==target||oldIntent!==intent||oldHi!==state.hi||oldDirection!==direction){
     oldTarget=target;oldIntent=intent;oldHi=state.hi;oldDirection=direction
     queue()
   }
   if(list.length&&busy<2)pump()
   if(deferred.length&&t-last>.13){last=t;deferred.shift()();return}
   if(t-prev>.48){
      prev=t
      human()
      for(let i=0;i<12;i++){
        const r=rooms[i]
        if(r.prev&&t-r.change>1){
           render.discard(r.prev)
           r.prev=null
        }
        if(r.rank===2&&(!state.hi||gap(i)>1)){
           if(gap(i)>(mobile?1:2)||!state.hi){
             render.discard(r.img)
             if(r.prev)render.discard(r.prev)
             r.img=r.mid||r.base;r.rank=r.mid?1:0;r.prev=null;r.change=-5
             loaded.delete('h'+i)
           }
        }
      }
   }
   if(waiting.length===0||t-last<.13)return
   waiting.sort((u,v)=>gap(u.id)-gap(v.id)||u.rank-v.rank)
   const {id,rank,img}=waiting[0],r=rooms[id]
   if(rank===2&&t-r.change<.55)return
   waiting.shift()
   if(r.rank>=rank)return
   if(rank===2&&(gap(id)>2||!state.hi)){loaded.delete('h'+id);return}
   last=t
   if(r.prev)render.discard(r.prev)
   if(rank===1)r.mid=img
   r.prev=r.img;r.img=img;r.change=t;r.rank=rank
   if(gap(id)<=1){
     render.upload(img)
     if(!sharp&&rank===2){signal('first-hd');sharp=true}
   }
 }
 queue()
 const visibility=()=>{if(!document.hidden){queue();human()}}
 if(!thread)document.addEventListener('visibilitychange',visibility)
 return {frame,stop(){alive=false;if(!thread)document.removeEventListener('visibilitychange',visibility);actors?.dispose();for(const wake of deferred)wake()}}
}
