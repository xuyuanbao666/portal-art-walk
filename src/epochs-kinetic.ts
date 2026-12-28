import * as T from 'three'
import type {SetDesign} from './epochs'

const {PI,sin,cos}=Math,tau=2*PI,v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// Origami study. Every crease is a shared geometric edge, not a painted
// silhouette. Separate fold normals provide the two tones of the same sheet.
function craneGeometry(){
 const paper=0xfff8e5,shadow=0xbeb699,red=0xd32e1e,dark=0x272332,high=0xff811f
 const P=[[-.68,.12,0],[.64,.14,0],[-.08,.51,0],[.03,-.37,0],
          [.02,.14,.173],[.02,.14,-.173],[-1.13,1.14,0],[-1.6,.86,0],
          [-.96,.98,0],[-1.13,1.02,0],[1.46,1.06,0],
          [-.89,1.32,1.61],[.19,.53,.72],[-.66,1.22,-1.83],[.21,.48,-.71]]
 const pos:number[]=[],col:number[]=[],edge:number[]=[]
 const tri=(a:number,b:number,c:number,tint:number)=>{
   pos.push(...P[a],...P[b],...P[c])
   const rgb=new T.Color(tint).toArray()
   col.push(...rgb,...rgb,...rgb)
   edge.push(...P[a],...P[b],...P[b],...P[c],...P[c],...P[a])
 }
 for(let k=0;k<2;k++){
   const i=4+k,tip=11+k*2
   tri(0,2,i,k?shadow:paper);tri(1,2,i,k?paper:shadow)
   tri(0,3,i,paper);tri(1,3,i,shadow)
   tri(0,tip,i,k?shadow:paper);tri(i,tip,tip+1,red)
   tri(i,tip+1,1,k?paper:shadow);tri(tip,tip+1,1,k?red:high)
 }
 tri(0,4,6,paper);tri(4,8,6,red);tri(8,6,9,shadow)
 tri(6,7,9,dark)
 tri(1,2,10,paper);tri(4,1,10,red)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.computeVertexNormals()
 const line=new T.BufferGeometry()
 line.setAttribute('position',new T.Float32BufferAttribute(edge,3))
 return {g,line}
}

export function flock(d:SetDesign){
 const {g,line}=craneGeometry()
 const body=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 const outline=new T.LineBasicMaterial({color:0x2f2a23,transparent:true,opacity:.71})
 const hero=new T.Group()
 const mesh=new T.Mesh(g,body)
 hero.add(mesh,new T.LineSegments(line,outline))
 hero.position.set(-1.96,4.1,14.6)
 hero.scale.setScalar(2.34)
 hero.rotation.order='YXZ'
 d.s.add(hero)
 d.animate.push(t=>{
   hero.rotation.set(-.21+.063*sin(.48*t),PI-.38+.34*sin(.32*t),.079*sin(.36*t))
   hero.position.y=3.89+.43*cos(.77*t)
 })
 d.finish()
 const paper=new T.Group()
 for(let i=0;i<31;i++){
   let a=tau*i/31,x=sin(a)*10.79,y=4.19+1.5*cos(3*a),z=cos(a)*12.35
   let r=.13+.44*(.5+.5*cos(i*12.21))
   d.add(g,0xffffff,x,y,z,r,r,r,.19*cos(a),a,.29*sin(a*8),body)
 }
 d.finish(paper)
 d.s.add(paper);d.animate.push(t=>{
   paper.rotation.y=-.122*t
   paper.position.y=.48+.69*cos(.53*t)
 })
 // A silverpoint spiral behind the suspended sculpture.
 const xy=[]
 for(let j=0;j<791;j++){
   const a=j*.052,r=1+j*.0087
   xy.push(-1.96+r*cos(a),4.12+r*sin(a),17.72+.16*r)
 }
 const strand=new T.BufferGeometry()
 strand.setAttribute('position',new T.Float32BufferAttribute(xy,3))
 d.s.add(new T.Line(strand,outline))
 for(let j=0;j<18;j++){
   const a=tau*j/18
   d.beam(0x4f4d4a,v(-1.96+2.66*cos(a),4.12+2.66*sin(a),17.17),v(-1.96+7*cos(a),4.12+7*sin(a),17.45),.012,d.flat)
 }
}

export function sundial(d:SetDesign){
  const bronze=0xb8743b,cinnabar=0x892522,tusk=0xffdfae
  // Long shadows and terracing stand out against the cold reverse horizon.
  const back=new T.Group()
  d.finish()
  const r=5.76
  for(let j=0;j<6;j++){
    let radius=r+j*.211
    d.add(d.torG,j%2?cinnabar:bronze,0,0,-.107*j,radius,radius,j%2?6:8,0,0,0,d.brass)
  }
  for(let j=0;j<60;j++){
    let a=tau*j/60,outer=j%5===0
    d.box(outer?tusk:bronze,(r-.25)*cos(a),(r-.25)*sin(a),.17,outer?1.11:.418,.096,.148,d.brass,0,0,a)
    if(outer){
      d.add(d.icoG,tusk,(r+1.17)*cos(a),(r+1.17)*sin(a),-.36,.662,.212,.193,0,0,a,d.brass)
      d.beam(0x3a2547,v(1.68*cos(a),1.68*sin(a),0),v((r-.64)*cos(a),(r-.64)*sin(a),0),.027)
    }
  }
  d.add(d.torG,tusk,0,0,.04,1.89,1.89,2.74,0,0,0,d.brass)
  d.finish(back)
  back.position.set(-2.65,6.7,24.3)
  back.rotation.y=PI
  d.s.add(back)
  d.animate.push(t=>back.rotation.z=.0171*t)
  d.soft(0xffbf47,-2.65,6.7,23.9,10,10)
  d.ball(0xffecaa,-2.65,6.7,24.02,1.36,1.36,1.36,d.flat)
  // Stagger the two halves of a stair; retain a line of sight to the sky
  // between the steps instead of closing it off with a single solid riser.
  for(let j=0;j<19;j++){
     d.box(j%2===0?cinnabar:bronze,-2.65,.33*j+.486,13.09+.507*j,3.2-.04*j,.192,.46,d.brass)
     d.box(tusk,-2.65,.33*j+.566,12.861+.507*j,3.21-.04*j,.044,.034,d.flat)
  }
  // Palm-sized brass compass inlays alongside the pool, drawn as one
  // weathered printed decal rather than dozens of coplanar gold lines.
  const brass=new T.MeshBasicMaterial({transparent:true,opacity:.74,depthWrite:false,map:d.paint(768,768,b=>{
    b.translate(384,384);b.strokeStyle='#804321';b.fillStyle='#b46b3a'
    for(let r of [57,69,221,251,287,301,323,344]){
      b.lineWidth=r===301?6:2;b.beginPath();b.arc(0,0,r,0,tau);b.stroke()
    }
    b.lineWidth=3;b.textAlign='center';b.font='bold 38px Georgia'
    for(let j=0;j<64;j++){
      b.rotate(tau/64)
      b.fillRect(-1,-320,3,j%4===3?56:19)
      if(j%8===7){
        b.beginPath();b.moveTo(-21,-74);b.lineTo(0,-215);b.lineTo(21,-74);b.closePath()
        b.fillStyle='#ffdd99';b.fill();b.stroke();b.fillStyle='#a45630'
        b.beginPath();b.moveTo(-21,-74);b.lineTo(0,-215);b.lineTo(0,-74);b.fill()
      }
    }
    for(let k of ['N','E','S','W']){b.fillText(k,0,-230);b.rotate(PI/2)}
    b.globalCompositeOperation='destination-out'
    for(let j=0;j<7100;j++)b.fillRect(768*d.rnd()-384,768*d.rnd()-384,d.rnd()*5,d.rnd()*3)
  })})
  d.add(d.planeG,0xffffff,-.95,.005,2.13,2.62,2.62,1,-PI/2,.42,0,brass)
}

// One translucent hologram, composed of a parametric fish and its fin fan.
// The tail and dorsal fins share a travelling wave and remain attached to
// the backbone. Mesh UVs anchor the luminous arcs of the scales.
export function koi(d:SetDesign){
  const pos:number[]=[],uv:number[]=[],typ:number[]=[],indices:number[]=[]
  function panel(kind:number,n:number,m:number,fn:(u:number,w:number)=>T.Vector3){
    const start=pos.length/3
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      let a=i/n,b=j/m,p=fn(a,b)
      pos.push(p.x,p.y,p.z);uv.push(a,b);typ.push(kind)
      if(j<m&&i<n){
        const ix=start+j*(n+1)+i
        indices.push(ix,ix+1,ix+n+1,ix+1,ix+n+2,ix+n+1)
      }
    }
  }
  const spine=(u:number)=>-.16+.18*Math.cos(u*4.2)
  const radius=(u:number)=>.08+Math.pow(Math.max(.0001,sin(PI*u)),.56)*(1.23-.96*u)
  panel(0,58,28,(u,w)=>{
     const a=w*tau,r=radius(u)
     return v((u-.5)*5,spine(u)+r*cos(a),r*.79*sin(a))
  })
  panel(1,21,30,(u,w)=>{
    let a=2*w-1
    const fan=.45+.67*Math.abs(a)**1.1
    return v(2.44+u*fan*1.65,spine(1)+(.115+u*1.71)*a,.171*sin(PI*w*2)*u)
  })
  for(let sign of [-1,1]){
    panel(1,16,12,(u,w)=>v(-1.19+1.43*u,-.29-w*(.32+u*.73)-.29*u,sign*(.46+.33*w+.44*u)))
  }
  panel(1,28,7,(u,w)=>v(-1.24+u*2.98+.14*w,spine(.27+u*.59)+radius(.27+u*.59)+.45*w*sin(u*PI),.016))
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('fin',new T.Float32BufferAttribute(typ,1))
  geometry.setIndex(indices)
  const m=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{t:d.time},vertexShader:`
    attribute float fin;
    uniform float t;
    varying vec2 st;
    varying float parts;
    varying float scan;
    void main(){
       vec3 p=position;
       float wave=p.x*1.39-t*2.73;
       p.z+=.016*pow(p.x+2.6,2.)*sin(wave);
       p.y+=.19*sin(p.x*.82-t*1.7);
       st=uv;parts=fin;scan=p.y;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    varying vec2 st;
    varying float parts;
    varying float scan;
    uniform float t;
    void main(){
      float wave=.7+.3*cos(scan*58.+t*4.);
      vec2 cell=st*vec2(22.,18.);
      cell.x+=mod(floor(cell.y),2.)*.5;
      float row=fract(cell.y)-.5;
      float scale=abs(fract(cell.x+.81*row*row)-.5);
      float edge=1.-smoothstep(.02,.098,scale);
      float shimmer=1.-smoothstep(.01,.12,abs(sin(42.*st.y)));
      vec3 coral=vec3(1.,.082,.09);
      vec3 turquoise=vec3(.02,.74,1.);
      vec3 skin=mix(turquoise,coral,smoothstep(.28,.48,sin(st.x*19.+st.y*7.)+.32*cos(st.y*21.)));
      if(parts>.5){
        skin=mix(turquoise,vec3(.95,.1,.34),st.x)*(.44+.98*shimmer);
      }else{
        skin*=.39+.68*edge;
        vec2 eye=vec2(st.x-.119,(fract(st.y+.75)-.5)*1.12);
        float eyeRadius=length(eye);
        skin=mix(skin,vec3(.9,.76,.5),1.-smoothstep(.024,.036,eyeRadius));
        skin*=smoothstep(.017,.026,eyeRadius);
      }
      gl_FragColor=vec4(skin,.72*wave);
      #include <colorspace_fragment>
    }`
  })
  m.forceSinglePass=true
  const fish=new T.Mesh(geometry,m)
  d.s.add(fish)
  d.animate.push(t=>{
    fish.position.set(-.55+.78*sin(.41*t),3.66+.51*sin(.64*t),14.16+.36*cos(.47*t))
    fish.rotation.set(.15*cos(.61*t),.04+.17*sin(.43*t),.056+.13*sin(.34*t))
  })
}
