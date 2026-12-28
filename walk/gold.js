// Millimetre-scale mouldings extruded along a rectangle, arch or moon gate.
// Flat faces have separate normals so the highlights stay on their bevels.
export function frame(shape){
 const vertices=[],indices=[],opening=[]
 const circle=shape===2,arch=shape===1,top=circle?1.90:arch?2.50:3.90,R=circle?2:1.40
 const sin=Math.sin,cos=Math.cos,PI=Math.PI
 const vertex=(x,y,z,nx,ny,nz,m)=>{vertices.push(x,y,z,nx,ny,nz,m);return vertices.length/7-1}
 const link=(x,y,h)=>indices.push(x,y,y+h,x,y+h,x+h)
 const at=(a,r)=>[r*cos(a),top+r*sin(a)]
 const edge=[]
 if(!circle)edge.push([-R,0],[R,0],[R,top])
 if(circle||arch){
    const segments=circle?112:64
    for(let j=0;j<=segments;j++)edge.push(at(j*PI*(circle?2:1)/segments,R))
 }else edge.push([-R,top])
 for(let j=0;j<edge.length;j++){
   const a=edge[j],b=edge[(j+1)%edge.length]
   opening.push(0,1.89,0,a[0],a[1],0,b[0],b[1],0)
 }
 // Type 0 shadow, 1 brass, 2 bright seam, 3 enamel, 4 carved leaf, 5 lamp
 const profile=[[0,-.107,2],[0,.107,2],[.018,.137,1],[.044,.137,2],[.056,.102,1],
   [.076,.099,0],[.09,.146,2],[.12,.146,1],[.135,.118,1],[.226,.118,3],
   [.241,.152,1],[.262,.153,2],[.281,.123,1],[.299,.123,0],[.337,.155,1],[.364,.155,2],[.388,.122,1],[.388,-.122,0]]
 const path=(mode,t,o,side)=>{
   if(mode===0)return [side*(R+o),t*(top+(!arch?o:0)),side,0]
   if(mode===1)return [(2*t-1)*(R+o),top+o,0,1]
   const a=t*PI*(circle?2:1)
   return [(R+o)*cos(a),top+(R+o)*sin(a),cos(a),sin(a)]
 }
 function mould(mode,side){
   const n=mode===2?(circle?120:72):1
   for(let j=0;j<profile.length-1;j++){
    const [a,z]=profile[j],[b,w,m]=profile[j+1]
    const len=Math.hypot(a-b,w-z),nx=(z-w)/len,nz=(b-a)/len
    for(const face of [-1,1]){
     if(a===b&&face===-1)continue
     for(let k=0;k<=n;k++){
      const [x,y,u,v]=path(mode,k/n,a,side)
      const [X,Y]=path(mode,k/n,b,side)
      const id=vertex(x,y,z*face,nx*u,nx*v,nz*face,m)
      vertex(X,Y,w*face,nx*u,nx*v,nz*face,m)
      if(k)link(id-2,id,1)
     }
    }
   }
 }
 if(!circle){mould(0,-1);mould(0,1)}
 mould(circle||arch?2:1,1)
 function jewel(x,y,z,w,h,d,a,m,n=4){
   const c=cos(a),s=sin(a)
   const point=(u,v,depth)=>[x+c*u-s*v,y+s*u+c*v,z+depth]
   const face=(p,q,r,tint)=>{
     const X=q[0]-p[0],Y=q[1]-p[1],Z=q[2]-p[2],A=r[0]-p[0],B=r[1]-p[1],C=r[2]-p[2]
     const u=Y*C-Z*B,v=Z*A-X*C,k=X*B-Y*A,l=1/(Math.hypot(u,v,k)||1)
     for(const pos of [p,q,r])indices.push(vertex(...pos,u*l,v*l,k*l,tint))
   }
   for(let j=0;j<n;j++){
     const t=j*2*PI/n,b=(j+1)*2*PI/n
     const p=point(w*cos(t),h*sin(t),0),q=point(w*cos(b),h*sin(b),0)
     face(p,q,point(0,.14*h,d),m);face(q,p,point(0,.14*h,-d),m)
   }
 }
 function plinth(x,y,z,w,h,d,m){
   for(let k=0;k<3;k++)for(const s of [-1,1]){
     const normal=[0,0,0],base=[x,y,z],size=[w/2,h/2,d/2]
     normal[k]=s
     for(let i=0;i<4;i++){
       const pos=base.map((n,j)=>n+size[j]*(j===k?s:j===(k+1)%3?(i&1?1:-1):(i&2?1:-1)))
       const p=vertex(...pos,...normal,m)
       if(i===3)link(p-3,p-1,1)
     }
   }
 }
 for(const s of [-1,1]){
    const x=s*(circle?.97:R+.198)
    for(const [y,w,h,d,m] of [[.066,.65,.132,.536,0],[.146,.62,.048,.51,1],[.221,.52,.11,.438,3],[.281,.58,.024,.488,2],[.329,.47,.082,.396,1]]){
      plinth(x,y+(circle?.045:0),0,w,h,d,m)
    }
    if(!circle)for(const y of [.419,top-.196,top-.111,top-.03]){
     plinth(x,y,0,.444,.072,.35,1)
     plinth(x,y+.044,0,.468,.018,.388,2)
    }
 }
 plinth(0,.009,0,circle?1.43:2.789,.018,.24,1)
 for(const side of [-1,1]){
   for(const m of circle?[2]:[0,arch?2:1]){
    const count=m===2?(circle?104:49):m===0?(arch?16:28):26
    for(let j=0;j<count;j++){
     const a=(j+.5)/count
     const [x,y,u,v]=path(m,a,.18,side)
     const r=m===2?Math.atan2(v,u):m===1?PI/2:0
     if(y<.29)continue
     for(const face of m===0?[-1,1]:[side]){
      jewel(x,y,.122*face,.033,.048,.019,r,j%4===0?5:4)
      if(j%4===0){
       jewel(x,y,.142*face,.019,.020,.013,r,2,6)
      }
     }
    }
   }
 }
 // Radiating laurel crest with a deep enamel centre.
 for(const face of [-1,1]){
   const y=top+(circle||arch?R:0)+.203
   for(let j=0;j<20;j++){
     const a=j*PI/10
     jewel(.207*cos(a),y+.207*sin(a),face*.178,.029,j%2?.072:.116,.046,a+PI/2,1)
   }
   jewel(0,y,face*.174,.192,.192,.091,0,1,20)
   jewel(0,y,face*.211,.159,.159,.073,0,3,16)
   jewel(0,y,face*.251,.094,.094,.069,0,5,12)
   for(let s of [-1,1])for(let j=0;j<10;j++){
     const t=j/9,dx=.378+.73*t,dy=.09*sin(t*PI)
     jewel(dx*s,y+dy-(arch||circle?dx*dx*.34:0),.134*face,.035,.115-.064*t,.034,-s*.9,4)
   }
   if(!circle&&!arch)for(const s of [-1,1]){
     const x=s*(R+.195)
     plinth(x,top+.19,.139*face,.291,.291,.052,1)
     jewel(x,top+.19,.204*face,.164,.164,.079,0,3)
     jewel(x,top+.19,.238*face,.103,.103,.07,0,5)
   }
 }
 return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices),opening:new Float32Array(opening)}
}
