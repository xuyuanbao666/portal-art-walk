import * as T from 'three'
import {Batch,shadow} from './batch'
const {cos,sin,PI}=Math

/** A working study of the next gallery stands alongside the painter. All
 * construction dimensions are in metres, including the teak and brass fittings. */
export function studioCorner(s:T.Scene,art:T.Texture[],gold:T.Material,ink:T.Material){
 const b=new Batch()
 const oak=new T.MeshStandardMaterial({color:0x713c20,roughness:.5})
 const maple=new T.MeshStandardMaterial({color:0xc59354,roughness:.5})
 const paper=new T.MeshStandardMaterial({color:0xf7e9ca})
 const green=new T.MeshStandardMaterial({color:0x183736,roughness:.29})
 const group=new T.Group();group.position.set(3.36,0,-1.07);group.rotation.y=-.56;s.add(group)
 const width=1.02
 const canvas=new T.MeshBasicMaterial({map:art[7],color:0xffede1})
 b.put(new T.PlaneGeometry(width,.806),canvas,0,1.428,.105)
 b.box(paper,0,1.428,.078,width+.057,.863,.051)
 for(const k of [-1,1]){
   b.box(oak,k*.271,.993,-.033,.061,2.018,.092,k*.151)
   b.box(gold,k*.403,.064,-.033,.092,.094,.117,k*.15)
   b.box(maple,k*.548,1.428,.079,.034,.923,.091)
   b.box(gold,k*.533,1.428,.13,.009,.866,.013)
   b.box(maple,0,1.428+k*.447,.079,1.106,.034,.091)
   b.box(gold,0,1.428+k*.428,.133,1.08,.009,.012)
   b.box(oak,0,1.43+k*.51,.084,.296,.091,.19)
   b.put(new T.CylinderGeometry(.036,.036,.035,20),gold,0,1.428+k*.51,.192,PI/2)
   b.bead(gold,k*.219,1.966,.081,.024)
 }
 b.box(maple,0,1.188,-.025,.074,2.363,.097)
 b.put(new T.BoxGeometry(.064,1.99,.083),oak,0,.951,-.381,.337)
 b.box(oak,0,.903,.058,1.12,.074,.25)
 b.box(gold,0,.883,.195,1.09,.017,.014)
 b.box(maple,0,.975,.157,.95,.035,.169)
 b.box(oak,0,.431,-.03,.721,.076,.062)
 for(let k=-1;k<=1;k++)b.bead(gold,k*.236,.43,.023,.017)
 // Palette, paint dabs, ferrules, and tapered brush tips.
 const paint=[0x21426d,0x1d9696,0xf5e9d1,0xe2a161,0x8b2733,0xbc5132].map(color=>new T.MeshStandardMaterial({color,roughness:.24}))
 for(const k of [-1,1])for(const m of [-1,1]){
  b.box(oak,.77+k*.323,.37,.228+m*.247,.039,.74,.039)
  b.box(gold,.77+k*.323,.071,.228+m*.247,.043,.111,.043)
 }
 b.box(oak,.77,.735,.228,.756,.045,.611)
 b.box(maple,.77,.766,.228,.747,.013,.607)
 b.box(gold,.77,.73,.228,.77,.009,.62)
 b.put(new T.CylinderGeometry(.188,.192,.018,42).scale(1,1,.63),maple,.655,.789,.348)
 for(let j=0;j<6;j++){
   const a=.32+PI*j/5
   b.put(new T.SphereGeometry(.027,8,6).scale(1,.43,.81),paint[j],.65+.147*cos(a),.801,.36-.078*sin(a))
 }
 b.put(new T.CylinderGeometry(.076,.068,.194,32),green,.979,.871,.159)
 for(const y of [.791,.953,.971])b.put(new T.TorusGeometry(.076,.0037,6,32),gold,.979,y,.159,PI/2)
 for(let j=0;j<13;j++){
  const a=.262*cos(j*2.4),d=.14+j*.005,dx=.96+.71*a*.17
  b.box(j%3?oak:ink,dx,1.02,.122+.023*(j%4),.009,.25,.009,-a)
  b.box(gold,dx+sin(a)*.119,1.02+.118*cos(a),.122+.023*(j%4),.012,.048,.012,-a)
  b.put(new T.ConeGeometry(.008,.065,7),j%2?paper:ink,dx+sin(a)*.164,1.02+.165*cos(a),.122+.023*(j%4),0,0,-a)
 }
 for(let j=0;j<3;j++){
  b.box(j%2?green:ink,.704,.84+j*.04,.082,.31,.038,.18,0,.15*j)
  b.box(paper,.704,.841+j*.04,.082,.30,.027,.183,0,.15*j)
 }
 b.flush(group)
 shadow(group,.46,.15,3.12,1.8,.51)
 s.userData.blocks.push([3.45,-1.08,.64,.64],[3.98,-.47,.47,.39])
 // Counter-rotating orbital mobile in the return wing.
 const orbit=new T.Group(),frame=new Batch()
 orbit.position.set(0,5.98,7.8)
 for(let j=0;j<3;j++){
  const r=1.04+.38*j
  frame.put(new T.TorusGeometry(r,.014,6,96),gold,0,0,0,1.13+j*.53,.18*j,.6*j)
  for(let h=0;h<8;h++){
    const a=h*PI*.25+.22*j
    const v=new T.Vector3(r*cos(a),r*sin(a),0).applyEuler(new T.Euler(1.13+j*.53,.18*j,.6*j))
    frame.put(new T.IcosahedronGeometry(.038+.011*j,1),h%2?gold:green,v.x,v.y,v.z)
  }
 }
 frame.put(new T.OctahedronGeometry(.317),gold)
 frame.put(new T.CylinderGeometry(.009,.009,5.6,5),gold,0,2.8,0)
 frame.flush(orbit);s.add(orbit)
 return (t:number)=>{orbit.rotation.y=.17*t;orbit.position.y=6.24+.053*sin(.67*t)}
}
