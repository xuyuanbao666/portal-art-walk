import * as T from 'three'
import {Sheet,Grove,col,pt,add,rand,cos,sin,tau,abs,pow,PI,tuft,type Frame} from './atelier'

export function sunDisc(s:T.Scene,x:number,y:number,z:number,radius:number,color:number,texture:T.Texture){
  const mat=new T.MeshBasicMaterial({map:texture,color:new T.Color(color).multiplyScalar(1.25),fog:false,side:T.DoubleSide})
  const sun=new T.Mesh(new T.CircleGeometry(radius,88),mat)
  sun.position.set(x,y,z);sun.lookAt(0,1.62,0)
  s.add(sun)
}

export function pagoda(sheet:Sheet,x:number,y:number,z:number,size:number,floors:number,red:boolean){
  const ink=red?0x112b3c:0x161d1d
  const cinnabar=red?0xb53c24:0x4d3530
  const gold=red?0xffbb57:0xc99653
  const stone=red?0xebcb99:0xd5c5ad
  const p=(a:number,b:number,c:number)=>pt(x+size*a,y+b*size,z+c*size)
  const box=(a:number,b:number,c:number,w:number,h:number,d:number,tint:number)=>sheet.box(...p(a,b,c),w*size,h*size,d*size,tint)
  box(0,-.45,0,4.28,.58,4.28,ink)
  box(0,-.13,0,4.45,.26,4.45,stone)
  for(let floor=0;floor<floors;floor++){
    const y0=floor*1.58
    const radius=2.82-.19*floor, span=radius*.58
    const peak=y0+2.28
    box(0,y0,0,2*span,1.38,2*span,stone)
    box(0,y0+.21,0,2*span+.21,.07,2*span+.21,cinnabar)
    box(0,y0+1.15,0,2*span+.48,.19,2*span+.48,ink)
    box(0,y0+1.07,0,2*span+.36,.08,2*span+.36,cinnabar)
    for(let face=0;face<4;face++){
      const a=PI/2*face
      const local=(u:number,h:number,v:number)=>p(cos(a)*u+sin(a)*v,h+y0,cos(a)*v-sin(a)*u)
      for(let k=-2;k<=2;k++){
        const off=k*span*.5
        sheet.tube(local(off,0,span+.05),local(off,1.32,span+.05),size*.077,size*.072,cinnabar,6)
        if(k!==2){
          const l=off+.14,h=off+span*.5-.14
          sheet.quad(local(l,.38,span+.01),local(h,.38,span+.01),local(h,.94,span+.01),local(l,.94,span+.01),ink)
          const u=(l+h)/2
          sheet.quad(local(l+.03,.42,span+.023),local(h-.03,.42,span+.023),local(h-.03,.89,span+.023),local(l+.03,.89,span+.023),gold)
          for(let row=0;row<2;row++){
            const y=.523+row*.216
            sheet.tube(local(l,y,span+.046),local(h,y,span+.046),size*.017,size*.017,cinnabar,4)
          }
          sheet.tube(local(u,.37,span+.045),local(u,.92,span+.045),.024*size,.024*size,ink,4)
        }
      }
      const eave=(u:number,t:number)=>{
        const d=radius*(1-t*.9)
        return local(d*u,1.32+.48*pow(abs(u),4)*(1-t)+(peak-y0-1.32)*pow(t,1.86),d)
      }
      for(let i=-2;i<=2;i++){
        const u=i*.5*span
        const p=local(u,.96,span+.04)
        const q=local(u,1.28,span+.48)
        sheet.tube(p,q,.041*size,.055*size,cinnabar,4)
        for(let h=0;h<2;h++){
          const d=.093+h*.053
          sheet.tube(local(u-d,1.09+h*.084,span+.24+h*.081),local(u+d,1.09+h*.084,span+.24+h*.081),.046*size,.046*size,gold,4)
        }
      }
      for(let k=0;k<12;k++){
        const a=(k/6-1)*(span+.21),b=((k+1)/6-1)*(span+.21)
        sheet.tube(local(a,.12,span+.211),local(a,.39,span+.211),.021*size,.019*size,cinnabar,4)
        sheet.tube(local(a,.39,span+.211),local(b,.39,span+.211),.022*size,.022*size,cinnabar,4)
      }
      const corner=eave(-1,0)
      sheet.tube(corner,add(corner,0,-.22*size,0),.012*size,.013*size,ink,4)
      sheet.tube(add(corner,0,-.22*size,0),add(corner,0,-.33*size,0),.039*size,.096*size,gold,8)
      for(let i=0;i<=16;i++){
        const k=i/8-1
        for(let j=0;j<=4;j++){
          const v=sheet.vert(eave(k,j/4),col(ink,.91+.21*sin(i*2.8)+j*.31),i/12,j/5)
          if(i&&j)sheet.face(v-6,v-5,v,v-1)
        }
        // Glazed ribs pick up a sliver of skylight on the concave roof.
        if(i%2===0)for(let j=0;j<4;j++){
          sheet.tube(add(eave(k,j/4),0,.024,0),add(eave(k,(j+1)/4),0,.024,0),size*.021,size*.017,red?0x76969e:0x888b7f,4)
        }
        if(i>0)sheet.tube(eave(k-.125,0),eave(k,0),size*.041,size*.042,gold,5)
        if(i===0)sheet.tube(eave(k,0),eave(k,1),size*.051,size*.033,ink,5)
      }
    }
  }
  const top=(floors-1)*1.58+2.19
  sheet.tube(p(0,top,0),p(0,top+1.82,0),.14*size,.021*size,ink)
  for(let i=0;i<6;i++)sheet.tube(p(0,top+i*.2,0),p(0,top+.098+i*.2,0),size*(.32-i*.035),size*(.25-i*.035),gold,8)
}

export function branchTree(wood:Sheet,leaves:Grove,x:number,z:number,h:number,kind:'pine'|'maple'|'sakura',base=-.17){
  const r=rand(Math.floor(x*1677+z*1213))
  const pine=kind==='pine'
  const colors=pine?[0x202e2c,0x223b35,0x3e5144,0x2a3934]:kind==='maple'?[0xce371a,0x931f15,0xd54321,0xb73019,0xe86129]:[0xfce4da,0xffbdbf,0xfde9d1,0xffd8d7,0xe99887]
  const trunk=pine?0x212320:kind==='maple'?0x2b2522:0x352925
  const lean=x<0?1:-1
  let pivot=pt(x,base,z)
  for(let j=0;j<5;j++){
    const t=j/5
    const center=add(pivot,lean*h*(.11+.12*cos(j*2.12)),h*.19,r(-.08,.08)*h)
    const w=(1-t*.86)*h*.063
    wood.tube(pivot,center,w,w*.86,trunk,9)
    if(j>=1){
      for(let k=0;k<3;k++){
        const a=k*tau/3+j*1.8
        const length=h*r(.21,.53)*(1.23-.62*t)
        const fork=add(center,length*cos(a),h*r(-.025,.135),length*sin(a))
        if(kind==='sakura'&&x<0&&abs(fork[2])<2.88)fork[2]=Math.sign(z)*2.88
        wood.tube(center,fork,w*.71,w*.46,trunk)
        for(let n=0;n<4;n++){
          const angle=a+n*.61-.9,d=length*r(.33,.79)
          const tip=add(fork,cos(angle)*d,h*r(.051,.185),sin(angle)*d)
          if(abs(x)>5.5&&abs(tip[0])<5.65)tip[1]=Math.max(tip[1],3.08)
          if(kind==='sakura'&&x<0&&abs(tip[2])<2.88)tip[2]=Math.sign(z)*2.88
          wood.tube(fork,tip,w*.4,w*.079,trunk,5)
          for(let q=0;q<7;q++){
            const a=q*2.4
            const p=add(tip,h*.103*cos(a),r(-.031,.051)*h,h*.103*sin(a))
            const tint=colors[Math.floor(r(0,colors.length))]
            const l=h*r(.092,.189)
            if(abs(x)>5.5&&abs(p[0])<5.65+l)p[1]=Math.max(p[1],2.56+l*.84)
            if(kind==='sakura'&&x<0&&abs(p[2])<3.28)p[2]=Math.sign(z)*3.28
            const gain=r(.81,1.38)
            tuft(leaves,p,l,l*(pine?.42:.84),col(tint,gain),angle+q)
            if(kind==='sakura'&&q%2===0){
              const end=add(p,.24*l*cos(a),-.61*l,.48*l*sin(a))
              wood.tube(tip,end,w*.044,w*.01,trunk,4)
              tuft(leaves,end,l*.39,l*.27,col(tint,gain*.89),angle)
            }
          }
        }
      }
    }
    pivot=center
  }
}

export function birds(s:T.Scene,count:number,size:number):Frame {
  const strip=new Sheet(),r=rand(490)
  for(let i=0;i<count;i++){
    const x=r(-12,12),y=6.9+abs(x)*.34+r(-.65,.64),z=r(-39,-28)
    const body=pt(x,y,z),ink=0x17282b
    const w=size*r(.71,1.29)
    strip.tube(add(body,-.77*w,.04,0),add(body,.56*w,0,0),.016*w,.079*w,ink,4)
    for(const k of [-1,1]){
      const base=add(body,.24*w,0,0), bend=add(body,k*w*.66,w*.35,k*w*.45)
      strip.quad(body,base,add(bend,.14*w,0,0),bend,ink)
      strip.tri(bend,add(bend,.14*w,0,0),add(body,k*w*1.14,.035*w,k*w*.82),ink)
    }
  }
  const flock=strip.mount(s)
  const clock={value:0}
  flock.material.onBeforeCompile=shader=>{
    shader.uniforms.time=clock
    shader.vertexShader='uniform float time;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed=position;int i=gl_VertexID%24;if(i>=10){float f=sin(time*2.4+float(gl_VertexID/24)*6.89);'+
      'if(i==12||i==13||i==14||i==15||i==19||i==20||i==21||i==22)transformed.y+=.12*f;'+
      'if(i==16||i==23)transformed.y+=.34*f;}')
  }
  return t=>{clock.value=t;flock.position.x=sin(t*.088)*7;flock.position.y=sin(t*.41)*.39}
}
