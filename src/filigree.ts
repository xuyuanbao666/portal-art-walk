import * as T from 'three'
import type {Batch} from './batch'
import type {Shape} from './door'
const {PI,sin,cos}=Math
const ring=(r:number,d:number)=>new T.TorusGeometry(r,d,6,34)
const wire=(ps:number[][],d:number)=>new T.TubeGeometry(new T.CatmullRomCurve3(ps.map(p=>new T.Vector3(p[0],p[1],p[2]))),28,d,6,false)
// Apply each setting to both faces so the trim and the jewelled border are
// in exactly the same place either side of a crossing.
export function goldsmith(b:Batch,style:number,form:Shape,metal:T.Material,shadow:T.Material,light:T.Material){
 const gemstone=new T.MeshStandardMaterial({
  color:[0x845545,0x194563,0x38695b,0x89221d,0x841933,0x286255,0x2b292b,0x304c67,0x594055,0xef194e,0xd2237d,0x5c6664][style],
  roughness:.14,metalness:.13
 })
 const top=form==='moon'?1.90:2.50
 const radius=form==='moon'?2:1.40
 for(const side of [-1,1]){
  const z=side*.169
  if(form==='rect'){
   for(const dir of [-1,1]){
    if(style===1||style===2||style===7){
      for(const d of [0,1]){
        const fromEdge=(x:number,y:number)=>[dir*(1.553-(d?y:x)),4.046-(d?x:y),z]
        const controls=[[.8,0],[.57,-.054],[.34,.048],[.15,.017],[.033,-.12],[-.037,-.276],[-.16,-.322],[-.25,-.216],[-.18,-.14],[-.119,-.213]]
        b.put(wire(controls.map(([x,y])=>fromEdge(x,y)),.016),metal)
        for(let a=0;a<7;a++){
          const u=.19+a*.069
          const q=fromEdge(u,.014+.038*sin(u*10.2))
          b.put(new T.SphereGeometry(.029,8,5).scale(.65,1.82,.28),a%2===0?metal:shadow,q[0],q[1],z+side*.023,0,0,dir*(d?.54:1.04))
        }
      }
      b.put(ring(.127,.024),metal,dir*1.552,4.045,z)
      b.put(new T.IcosahedronGeometry(.078,1).scale(1,1,.52),gemstone,dir*1.552,4.045,z)
      for(let l=0;l<12;l++){
        const a=l*PI/6
        b.bead(light,dir*1.552+.099*cos(a),4.045+.099*sin(a),z,.009)
      }
    }
    if(style===9||style===8){
      for(let j=0;j<24;j++){
        const y=.492+j*.128
        b.put(new T.OctahedronGeometry(j%2?.044:.023),j%3?gemstone:light,dir*1.565,y,z)
      }
    }
    if(style===2){
      const line=[]
      for(let j=0;j<20;j++){
        const y=j*.143+.56
        const x=dir*(1.732+.047*sin(y*5))
        line.push([x,y,z])
        b.put(new T.SphereGeometry(.044,7,5).scale(.46,1.72,.23),gemstone,x+dir*(j%2?.034:-.034),y,z,0,0,dir*(j%2?-.63:.54))
        if(j%4===0)for(let l=0;l<5;l++){
          const a=l*2*PI/5
          b.bead(light,x+.026*cos(a),y+.026*sin(a),z+side*.016,.019)
        }
      }
      b.put(wire(line,.009),metal)
    }
   }
  }else{
    const n=form==='moon'?58:33
    for(let j=0;j<n;j++){
      const az=(j+.5)*PI*(form==='moon'?2:1)/n
      const x=(radius+.169)*cos(az),y=top+(radius+.169)*sin(az)
      if(style===3||style===4||style===5){
        b.box(j%3===0?shadow:metal,(radius+.355)*cos(az),top+(radius+.355)*sin(az),0,.128,.103,.174,az)
        b.box(metal,x,y,side*.129,.057,.057,.014,az+PI*.25)
        if(j%2===0)b.bead(light,x,y,side*.149,.013)
      }else if(style===6){
        b.box(shadow,x,y,side*.124,.075,.11,.035,az+PI*.25)
        b.bead(metal,x,y,side*.161,.022)
      }else{
        b.box(j%3===0?light:gemstone,x,y,side*.127,.051,j%3?.06:.1,.014,az)
      }
    }
   if(style===10){
    for(const k of [-1,1]){
      for(let j=0;j<9;j++){
        const y=.56+j*.193
        b.box(shadow,k*1.682,y,z,.174,.157,.064)
        b.box(j%3?light:gemstone,k*1.683,y,z+side*.038,.089,.013,.018,-.32*k)
        b.box(gemstone,k*1.804,y,0,.015,.117,.104)
      }
      b.box(light,k*1.765,1.38,0,.033,1.816,.033)
    }
   }
  }
  // The central cabochon hides the junction between the two mouldings.
  b.put(ring(.074,.013),metal,0,4.098,.273*side)
  b.put(new T.IcosahedronGeometry(.066,1).scale(1,1,.48),gemstone,0,4.098,.282*side)
  b.bead(light,-.017,4.123,.31*side,.009)
 }
}
