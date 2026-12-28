// A projective six-face room and nested apertures are composed as DOM
// layers until the graphics device can present frames. No canvas readback.
import {L,mod,anchor,form,visible,clamp} from './space.js'
const width=400
const layers=[
 [[-1,1,-1],[2,0,0],[0,-2,0],0,0,2],
 [[1,1,-1],[0,0,2],[0,-2,0],2,0,1],
 [[1,1,1],[-2,0,0],[0,-2,0],2,1,1],
 [[-1,1,1],[0,0,-2],[0,-2,0],2,2,1],
 [[-1,1,1],[2,0,0],[0,0,-2],0,2,1],
 [[-1,-1,-1],[2,0,0],[0,0,2],1,2,1]
]
function node(tag,parent,cn){
  const v=document.createElement(tag)
  if(cn)v.className=cn
  parent.appendChild(v);return v
}
function border(shape){
  const opening=shape===0?'M80 460V70H360V460':shape===1?
   'M80 460V210a140 140 0 0 1 280 0V460':'M20 270a200 200 0 1 1 400 0a200 200 0 1 1 -400 0'
  const strips=[[74,'#704121'],[71,'#ecca80'],[67,'#a36322'],[61,'url(#a)'],[56,'#5e3e22'],[53,'#ffdf95'],[49,'#9c5721'],[45,'#613416'],[26,'#da9e46'],[22,'#ffe49e'],[17,'#91581c'],[12,'#9c622d'],[8,'#edc786'],[4,'#9c5e28']]
  const sides=[-1,1].map(s=>{
    const x=shape===2?220+s*96:220+s*158
    return '<g transform="translate('+x+')"><path fill="#593322" d="M-33 460v-14h66v14z"/><path fill="url(#a)" d="M-30 446v-6h60v6z M-28 439v-12h56v12z M-25 427v-5h50v5z"/>'+
    (shape!==2?'<path fill="#e8bb69" d="M-24 420v-5h48v5z"/><path fill="#ffe2a1" d="M-22 '+(shape===0?57:210)+'h44v7h-44zm0 13h44v6h-44z"/><path stroke="#7b4520" d="M0 424V'+(shape===0?33:194)+'"/>':'')+'</g>'
  }).join('')
  const star=Array.from({length:18},(_,i)=>'<path transform="rotate('+20*i+')" d="M-3 -14L0 -29L3 -14" fill="#e2ac52"/>').join('')
  const stones=Array.from({length:2},(_,j)=>'<path d="'+opening+'" transform="translate('+(j?-18:18)+' 0)" stroke="#ffd383" stroke-width="5" stroke-dasharray="5,10"/>').join('')
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="880" height="920" viewBox="0 0 440 460"><defs><linearGradient id="a" x1="0%" x2="78%" y1="0%" y2="100%"><stop stop-color="#fff1a9"/><stop offset=".5" stop-color="#cb8d4d"/><stop offset="1" stop-color="#e6be69"/></linearGradient></defs><g fill="none">'+
  strips.map(s=>'<path d="'+opening+'" stroke="'+s[1]+'" stroke-width="'+s[0]+'"/>').join('')+(shape===0?stones:'')+
  '</g>'+sides+'<g transform="translate(220 50)">'+star+'<circle r="19" stroke="#f0bb61" stroke-width="4" fill="#61341c"/><circle r="10" fill="#ffe090"/></g></svg>'
  return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'
}
const styles=['','sepia(.15)','hue-rotate(12deg)','sepia(.24)','saturate(1.15)','saturate(.6)','hue-rotate(-24deg)','saturate(1.24)','sepia(.3)','saturate(1.36)','hue-rotate(166deg)','saturate(.36)']
export function paper(canvas,rooms){
 const root=document.createElement('div')
 root.id='chambers'
 root.setAttribute('aria-hidden','true')
 canvas.before(root)
 const slots=[],skins=[]
 let v,scaleX,scaleY,displayFaces=[]
 function projection(p,d){
    const x=p[0],y=p[1],z=p[2]
    const w=v.fwd[0]*x+v.fwd[1]*y+v.fwd[2]*z
    const a=(v.right[0]*x+v.right[2]*z)/v.w
    const b=(v.up[0]*x+v.up[1]*y+v.up[2]*z)/v.h
    return [scaleX*(a+w)/d,scaleY*(w-b)/d,0,w/d]
 }
 function matrix(a,b,c){
    // Some WebKit compositors ignore m44 when calculating element bounds.
    // Homogeneous scaling keeps the same projection with m44 normalized.
    const f=1/Math.max(.01,a[3])
    return 'matrix3d('+[...b,...c,0,0,1,0,...a].map(x=>x*f).join(',')+')'
 }
 function sheet(i){
   if(slots[i])return slots[i]
   const field=node('div',root,'lightRoom')
   const faces=layers.map(([origin,dx,dy,col,row,n])=>{
     const el=node('div',field,'panorama')
     el.style.backgroundSize=(300/n)+'% '+(300/n)+'%'
     el.style.backgroundPosition=col*100/(3-n)+'% '+row*100/(3-n)+'%'
     return el
   })
   const door=node('div',root,'relief')
   return slots[i]={faces,field,door}
 }
 function backdrop(slot,room){
   const img=rooms[room].img
   for(let n=0;n<6;n++){
     const el=slot.faces[n]
     const [base,dx,dy]=layers[n]
     if(!displayFaces[n]){if(!el.hidden)el.hidden=true;continue}
     if(el.photo!==img){
       el.style.backgroundImage='url("'+img.src+'")'
       el.photo=img
     }
     if(el.hidden)el.hidden=false
     // The source faces have a 1.026 guard band; adjacent panels
     // overdraw by half a pixel to cover fractional raster boundaries.
     const o=base.map((a,j)=>a-(dx[j]+dy[j])*.0136)
     const halfW=scaleX*1.0272/v.w,halfH=scaleY*1.0272/v.h
     if(n===0&&Math.abs(v.v.yaw)<.21&&Math.abs(v.v.tilt)<.25){
       const x=scaleX-halfW-Math.tan(v.v.yaw)*halfW/1.0272,y=scaleY-halfH+Math.tan(v.v.tilt)*halfH/1.0272
       el.style.transform='matrix('+[2*halfW/width,0,0,2*halfH/width,x,y].join(',')+')'
     }else el.style.transform=matrix(projection(o,1),projection(dx,width/1.0272),projection(dy,width/1.0272))
   }
 }
 function polygon(x,y,z,r,form){
   const pts=[],top=form===0?3.9:form===1?2.5:1.9
   const add=(a,b)=>pts.push(projection([x+a,y+b,z],1))
   if(form!==2){add(-r,0);add(r,0)}
   if(!form){add(r,top);add(-r,top)}
   else{
     const n=form===1?26:36
     for(let k=0;k<=n;k++){
       const t=(form===1?1:2)*Math.PI*k/n
       add(r*Math.cos(t),top+r*Math.sin(t))
     }
   }
   let o=pts[pts.length-1];const corners=[]
   const save=(a,b,w)=>corners.push(clamp(a/w,-39000,39000).toFixed(2)+'px '+clamp(b/w,-39000,39000).toFixed(2)+'px')
   for(const p of pts){
     if((p[3]>.0005)!==(o[3]>.0005)){
       const u=(.0005-o[3])/(p[3]-o[3])
       save(o[0]+(p[0]-o[0])*u,o[1]+(p[1]-o[1])*u,.0005)
     }
     if(p[3]>.0005)save(p[0],p[1],p[3])
     o=p
   }
   return corners.length>=3?'polygon('+corners.join(',')+')':null
 }
 function scene(k,l,sign,parent){
   const g=sheet(l)
   if(g.field.parentElement!==parent)parent.append(g.field,g.door)
   g.field.hidden=false
   backdrop(g,mod(k))
   if(l===2){g.door.hidden=true;return l}
   const n=sign>0?k+1:k
   if(!visible(v.mat,anchor(n),2.18,-n*L,2.65,2.38)&&Math.abs(n*L-v.v.s)>.4){g.door.hidden=true;return l}
   const id=form(n),x=anchor(n)-v.p[0],y=-v.p[1],z=-n*L-v.p[2]||-.0001*sign
   if(g.gate!==mod(n)){
    g.gate=mod(n);g.door.style.backgroundImage=skins[id]??=border(id)
    if(mod(n)===10||mod(n)===6)g.door.style.filter=styles[mod(n)]
    else g.door.style.filter=''
   }
   g.door.hidden=false
   const p=projection([x-2.2,y+4.60,z],1),a=projection([1,0,0],100),b=projection([0,-1,0],100)
   g.door.style.transform=matrix(p,a,b)
   const shape=polygon(x,y,z,id===2?2:1.4,id)
   if(!shape)return l
   if(!g.mask)g.mask=node('div',parent,'portalCut')
   if(g.mask.parentElement!==parent)parent.appendChild(g.mask)
   g.mask.style.clipPath=shape;g.mask.hidden=false
   return scene(k+sign,l+1,sign,g.mask)
 }
 return {draw(dir,t,k){
     v=dir;scaleX=innerWidth*.5;scaleY=innerHeight*.5
     displayFaces.fill(false)
     for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
       const x=v.fwd[0]+i*v.w*v.right[0]+j*v.h*v.up[0]
       const y=v.fwd[1]+j*v.h*v.up[1]
       const z=v.fwd[2]+i*v.w*v.right[2]+j*v.h*v.up[2]
       const nx=Math.abs(x),ny=Math.abs(y),nz=Math.abs(z)
       displayFaces[nx>ny&&nx>nz?(x>0?1:3):ny>nz?(y>0?4:5):(z>0?2:0)]=true
     }
     const last=scene(k,0,v.fwd[2]<=0?1:-1,root)
     if(slots[last].mask)slots[last].mask.hidden=true
   },
   hide(){if(!root.hidden)root.hidden=true},show(){if(root.hidden)root.hidden=false},upload(){},discard(){},count(){return 0}}
}
