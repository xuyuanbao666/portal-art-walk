import {Beds,blade,breeze} from './botany'
import * as T from 'three'
import {Sheet,col,lerp,pt,add,rand,cos,sin,tau,min,max,abs,pow,lighting,glows,dome,type RGB,type Pt,type Maps,type Frame} from './atelier'

export function saintRemy(s:T.Scene, art:Maps):Frame {
  const r=rand(513)
  const choice=(list:number[])=>list[Math.floor(r()*list.length)]
  const cycle=dome(s,art.nuit,true), turning=mill(s,art)
  s.background=new T.Color(0x5781b1)
  s.fog=new T.FogExp2(0x3663a4,.013)
  lighting(s,0xcbe1ff,0x8567a0,1.56,0xffd697,2.34,4,3)
  const edge=new T.DirectionalLight(0x6eacff,2.86)
  edge.position.set(-3,5,-4)
  s.add(edge)
  const fields=new Sheet(),village=new Sheet(),light=new Sheet(),flora=new Sheet(),bark=new Sheet()
  const detail=rand(94), beds=new Beds(), prairie=new Sheet(),shutters=new Sheet()
  const bounds:number[][]=[]
  s.userData.walkBounds=[-6.41,6.53,-9.04,8.83]
  s.userData.blocks=bounds
  const lamps:[Pt,number,RGB][]=[]
  // Ridgelines wrap completely around the village. Several strands of paint trace each crest.
  for(let layer=0;layer<4;layer++){
    const radius=86-layer*13
    const count=384
    const shades=[0x84bdcf,0x3c85c6,0x225396,0x172f65]
    for(let i=0;i<=count;i++){
      const a=i/count*tau, x=radius*sin(a),z=-radius*cos(a)
      const h=radius*(.225-layer*.044+.034*sin(11*a+layer*.7)+.029*sin(18*a-layer*2)+.019*cos(31*a+3*layer)+.008*sin(61*a+layer))*(1-.5*pow(max(0,cos(a)),31))
      const tone=col(shades[layer],.9+.22*cos(a*43)+.14*sin(a*13))
      const bands=[-8,h-3,h-1.62,h-.74,h-.39,h-.08,h]
      for(let j=0;j<bands.length;j++){
        const k=fields.vert([x,bands[j],z],col(tone,[.31,.55,.89,1.29,.8,1.32,1.82][j]),i/16,bands[j]*.075+h*.012)
        if(i&&j) fields.face(k-8,k-7,k,k-1)
      }
    }
  }
  // A complete street of tilted slate roofs, luminous mullioned windows, chimneys, bell tower.
  function house(x:number,y:number,z:number,w:number,h:number,d:number,spire=false){
    const wall=spire ? 0xf9d996:choice([0x77a7c2,0xbab594,0x61819a,0x365592,0xe6b17a,0x3e73a0,0x4477a8])
    const slate=spire ? 0x163255:choice([0x0a1d3d,0x255799,0x224e86,0x235d84,0x8d593d,0x112f60])
    village.box(x,y,z,w,h,d,wall,.55)
    const over=w*.58,deep=d*.59,top=y+h
    const ridge=top+(spire?w*2.9:r(.32,.62)*w)
    const close=x*x+z*z<445
    const trim=col(wall,.54)
    if(close){
      for(const sign of [-1,1]){
        const f=z+sign*(d*.5+.045)
        const panel=(a:number,b:number,ww:number,hh:number,color:RGB,dz=.02)=>{
          const zz=f+sign*dz
          shutters.quad([a-ww/2,b,zz],[a+ww/2,b,zz],[a+ww/2,b+hh,zz],[a-ww/2,b+hh,zz],color)
        }
        panel(x,top-.142,w,.065,0x122748,.006)
        panel(x,top-.16,w,.031,0x9b9b8d,.008)
        if(!spire){
          const door=x-w*.19
          panel(door,y,.66,1.31,trim)
          panel(door,y,.52,1.23,0x162638,.029)
          panel(door,y+1.07,.43,.104,0xf7b43f,.039)
          for(let k=0;k<6;k++)panel(door-.19+k*.078,y+.08,.024,.89,0x2b3841,.03)
          panel(door+.137,y+.52,.06,.064,0xf0bd59,.04)
          for(let j=0;j<5;j++)for(const edge of [-1,1]){
            panel(x+edge*(w*.5-.054),top-.318-j*.256,j%2?.106:.139,.217,trim,.012)
          }
          for(let k=0;k<17;k++)panel(x+detail(-.41,.41)*w,top-detail(.97,1.72),detail(.047,.199),detail(.017,.083),col(wall,detail(.19,.84)),.007)
        }
      }
    }
    if(spire){
      for(let i=0;i<4;i++){
        const corners:Pt[]=[[x-over,top,z-deep],[x+over,top,z-deep],[x+over,top,z+deep],[x-over,top,z+deep]]
        village.tri(corners[i],corners[(i+1)%4],[x,ridge,z],col(slate,i===2?1.75:.56))
      }
      for(const side of [-1,1]){
        for(let i=0;i<4;i++){
          const u=i/4
          village.tube([x+side*over*(1-u),top+(ridge-top)*u,z+deep*(1-u)],[x+side*over*(.75-u),top+(ridge-top)*(u+.25),z+deep*(.75-u)],.016,.012,0x9dbed2,4)
        }
      }
      for(const h of [top-.036,top-1.47,top-1.61]){
        village.box(x,h,z,w+.16,.065,d+.16,0x4a4960)
        village.box(x,h+.056,z,w+.096,.032,d+.1,0xfdd784)
      }
      for(let j=0;j<24;j++){
        const a=j*tau/24,b=(j+1)*tau/24
        const ring=(u:number,r:number,h:number)=>pt(x+cos(u)*r,top-.435+sin(u)*r,z+d*.5+h)
        light.tri(ring(a,.257,.11),ring(b,.257,.11),ring(0,0,.11),0xffca65)
        shutters.quad(ring(a,.257,.113),ring(b,.257,.113),ring(b,.314,.113),ring(a,.314,.113),0x202745)
        if(j%2)light.tri(ring(a,.235,.117),ring(b,.235,.117),ring(a,.193,.117),0x483429)
      }
      light.tube([x,top-.435,z+d*.5+.14],[x-.128,top-.286,z+d*.5+.14],.019,.014,0x30304d,4)
      light.tube([x,top-.435,z+d*.5+.14],[x+.12,top-.366,z+d*.5+.14],.019,.014,0x30304d,4)
      light.box(x,ridge-.08,z,.034,.47,.034,0xeeca75)
      light.box(x,ridge+.19,z,.31,.03,.03,0xeeca75)
    } else {
      const k=r(-.13,.13)*w
      for(const side of [-1,1]){
        const j=x+side*over
        village.quad([j,top-.05,z-deep],[j,top-.05,z+deep],[x+k,ridge,z+deep],[x+k,ridge,z-deep],col(slate,side>0?1.6:.82))
        village.tri([x-over,top-.02,z+side*d/2],[x+over,top-.02,z+side*d/2],[x+k,ridge,z+side*d/2],wall)
        if(close){
          for(let k1=0;k1<7;k1++){
            const t=k1/7
            const xx=j+(x+k-j)*t, yy=top-.031+(ridge-top+.051)*t
            const stripe=(u:number,a:number=0)=>pt(xx+(x+k-j)*a,yy+(ridge-top+.051)*a,z+deep*u)
            shutters.quad(stripe(-1),stripe(1),stripe(1,.023),stripe(-1,.023),col(slate,detail(.21,.58)))
            for(let m=0;m<7;m++){
              const u=m/3.5-1
              shutters.quad(stripe(u,.028),stripe(u+.131,.029),stripe(u+.145,.069),stripe(u,.071),col(slate,detail(.41,2.18)))
            }
          }
          const front=z+side*(d*.5+.041)
          const rad=min(.113,(ridge-top)*.131)
          if(sin(x*3+z)>-.23)for(let j=0;j<16;j++){
            const ring=(i:number)=>pt(x+rad*cos(i*tau/16),top+(ridge-top)*.34+rad*sin(i*tau/16),front)
            shutters.tri(ring(j),ring(j+1),[x,top+(ridge-top)*.34,front+.004],j%8<3?0xf9b847:0x231f36)
          }
        }
        village.box(j,top-.09,z,.074,.078,deep*2,0x101938)
        village.tube([j,top-.05,z+deep],[x+k,ridge,z+deep],.044,.023,0x131b39,4)
      }
      village.box(x+k,ridge-.03,z,.085,.07,deep*2,0x75a7af)
      if(r()>.42) village.box(x+w*.23,ridge-.46,z,.22,.73,.22,0x294866)
    }
    const n=spire?1:min(4,Math.floor(w/.65)), size=spire?.38:.28
    for(const sign of [-1,1]){
      for(let i=0;i<n;i++){
        const xx=x+w*((i+.5)/n-.5),zz=z+sign*(d*.5+.01)
        const yy=top-(spire?1.25:.76)
        const c=choice([0xffdd56,0xffbd36,0xffef86,0xffe898])
        light.box(xx,yy,zz,size+.1,spire?.46:.57,.04,0x07132b)
        if(close){
          shutters.box(xx,yy-.032,zz+sign*.03,size+.19,.044,.167,0x40506a)
          for(const side of [-1,1]){
            const sx=xx+side*(size*.5+.097),sz=zz+sign*.033
            const tile=col(0x224a67,detail(.45,1.23))
            shutters.quad([sx-.048,yy,sz],[sx+.048,yy,sz],[sx+.048,yy+.56,sz],[sx-.048,yy+.56,sz],tile)
          }
          if(!spire){
            const f=zz+sign*.071
            shutters.quad([xx-.15,yy+.31,f],[xx+.15,yy+.31,f],[xx+.15,yy+.335,f],[xx-.15,yy+.335,f],0x4c3626)
          }
        }
        if(r()<.76||spire){
          light.box(xx,yy+.065,zz+sign*.034,size,spire?.34:.43,.031,c)
          light.box(xx,yy+.061,zz+sign*.06,.026,spire?.34:.44,.023,0x6c4329)
          lamps.push([[xx,yy+.28,zz+sign*.11],spire?1.2:.91,col(c,.47)])
        }
      }
      if(!spire){
        const xx=x+sign*(w*.5+.022)
        light.box(xx,top-.72,z,.034,.51,.38,0x0d1c39)
        if(r()>.37) light.box(xx+sign*.023,top-.68,z,.03,.41,.29,0xffd859)
        if(close){
          light.box(xx+sign*.049,top-.482,z,.029,.034,.31,0x322639)
          light.box(xx+sign*.047,top-.69,z,.023,.43,.028,0x4a3521)
          shutters.box(xx,top-.83,z,.193,.068,.54,0x38394a)
          shutters.box(xx,top-.17,z,.117,.06,d+.09,0x365173)
          if(h>2.73){
            for(const edge of [-1,1]){
              for(let y=0;y<7;y++){
                const h0=y*.275
                shutters.box(xx,top-.46-h0,z+edge*(d*.5-.097),.035,.156,y%2?.18:.089,col(wall,.48))
              }
            }
            const at=z+d*.17
            light.box(xx,top-1.96,at,.075,.79,.39,0x203657)
            light.box(xx+sign*.039,top-1.83,at,.017,.54,.28,0xffc24b)
            light.box(xx+sign*.057,top-1.83,at,.012,.54,.017,0x713c27)
          }
        }
      }
    }
  }
  for(let ring=0;ring<4;ring++){
    const radius=14+4.8*ring,n=28+7*ring
    for(let i=0;i<n;i++){
      const a=tau*(i+.3+ring*.11)/n
      const d=radius+r(-.64,.68)
      if(cos(a)>.988||Math.hypot(sin(a)*d-10.48,-cos(a)*d-16.4)<3.31) continue
      house(sin(a)*d,-2.37+ring*.29+r(-.29,.55),-cos(a)*d,r(1.55,2.9),r(2.05,3.84),r(1.6,2.66))
    }
  }
  house(-2.21,-1.6,-19.5,2.97,2.6,4.75)
  house(-2.21,-1.5,-16.72,1.07,4.91,1.18,true)
  house(.79,-1.9,-17,2.42,2.7,2.17)
  house(4.9,-1.77,-15.2,2.67,2.58,1.96)
  // Cypress crowns are twisted, ridged volumes, each tongue grows from the silhouette.
  function tree(x:number,y:number,z:number,h:number,w:number,detail:boolean){
    const n=detail?12:5
    const sway=r(-.11,.11)
    const shoots=detail?12:3
    for(let m=0;m<shoots;m++){
      const az=m*2.39
      const l=m===0?h:h*r(.29,.91)
      const width=m===0?w*.7:w*r(.18,.39)
      const e=m===0?0:w*r(.56,1.16)
      const kink=r(0,6.3)
      const count=detail?14:6
      for(let j=0;j<=count;j++){
        const t=j/count
        const offset=sin(t*5.8+kink)*.084+sin(t*11+kink)*.035
        const px=x+l*t*t*sway+cos(az)*e*pow(t,.55)+w*offset
        const pz=z+sin(az)*e*pow(t,.55)+w*.11*cos(t*7)
        const radius=width*pow(sin(t*2.39+.74),.83)*(1-t*.29)
        for(let k=0;k<=n;k++){
          const a=k*tau/n+.3*sin(t*8+kink)
          const d=radius*(1+.12*sin(k*tau/n*3+11*t)+.076*sin(5*a-j*1.93))
          const c=col(0xffffff,.45+.58*t+.19*cos(a)+.12*sin(a)+.19*sin(4*a+3*t))
          const id=bark.vert([px+cos(a)*d,y+t*l,pz+sin(a)*d],c,k/n*(detail?1:.63),t*1.53)
          if(k&&j)bark.face(id-n-2,id-n-1,id,id-1)
        }
      }
    }
    if(detail){
      bounds.push([x,z,w*.98+.16,w*.95+.16])
      for(let i=0;i<520;i++){
        const a=r(0,tau),t=r(.06,.78),d=w*r(.63,.99)*(1-.85*t)
        const p=pt(x+cos(a)*d+h*t*t*sway,y+t*h,z+d*sin(a))
        const q=add(p,cos(a)*.135,r(.12,.48),sin(a)*.14)
        blade(prairie,p,q,r(.012,.04),a+1.57,choice([0x415f43,0x172a40,0x182d42,0x52714a,0x283e42]),.051)
      }
    }
  }
  for(let i=0;i<107;i++){
    const a=r(0,tau),d=r(15,30)
    if(cos(a)>.965)continue
    tree(sin(a)*d,-2.2,-cos(a)*d,r(2.7,6.5),r(.26,.79),false)
  }
  for(const [x,z,h,w] of [[-5.94,-4.72,8.9,1.24],[-6.48,-3.01,6.89,.74],[-5.56,-6.26,4.77,.68],[6.19,.9,6.1,.86],[7.9,-6.34,4.62,.69],[-4.7,9.17,5.91,.79],[4.74,8.8,7.8,.94],[-6.6,3.84,5.59,.85]])tree(x,-.4,z,h,w,true)
  // Uneven ochre path cut into a deep blue hillside.
  const trail=(z:number)=>1.24-1.28*sin(.32*z+.28)+.13*cos(1.1*z)
  const road=(x:number,z:number)=>abs(x-trail(z))/max(1.1,2.53+.2*sin(z*1.7)+.6*cos(z*.42))
  const height=(x:number,z:number)=>-min(3,max(0,abs(x)-6.88,abs(z)-9.4)**1.3*.49)
  const nx=92,nz=106
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const x=i/nx*29-14.5,z=j/nz*29-14.5
    const d=road(x,z)
    const c=lerp(0x826639,0x1c415a,d*.95+r(-.21,.19))
    const y=height(x,z)
    const id=fields.vert([x,y,z],col(c,1.46+.37*cos(1.93*x+z*.65)+r(-.13,.13)),x*.19,z*.196)
    if(i&&j)fields.face(id-nz-2,id-nz-1,id,id-1)
  }
  const shadows=new Sheet()
  for(const [x,z,w] of bounds){
    for(let k=0;k<3;k++)shadows.disk(x,.006,z,w*(1.87-.27*k),w*(1.28-.11*k),0x081126,17)
  }
  for(const side of [-1,1]){
    for(let k=0;k<=8;k++){
      const z=side*(k===4?9.53:9.46),x=k*1.57-6.28
      village.box(x,-.31,z,.135,1.01,.159,0x4e4e4b)
      village.box(x,.66,z,.22,.072,.213,0x7c795e)
      if(k<8){
        for(const y of [.23,.47]){
          const q=.023*sin(k*8+side)
          village.tube([x,y,z],[x+1.57,y+q,z],.053,.047,0x6a6854,6)
        }
      }
      if(k===1||k===7){
        light.box(x,.74,z,.167,.27,.17,0xffd061)
        village.box(x,1.01,z,.246,.067,.246,0x0b1d3f)
        for(const dx of [-.086,.086])for(const dz of [-.086,.086])village.box(x+dx,.74,z+dz,.021,.28,.021,0x12273a)
        lamps.push([[x,.88,z-side*.14],1.08,0xffb64a])
      }
    }
  }
  for(let j=0;j<13000;j++){
    const x=r(-8,8),z=r(-10,10),d=road(x,z),y=height(x,z)+.007
    if(d<1.05){
      const w=r(.024,.133),l=r(.008,.031)
      const angle=.37*cos(x*.87+z*.5)+.31*cos(z*1.25)
      const tone=lerp(0x907840,0x21495a,d)
      const c=col(tone,r(.41,1.98))
      const edge=(k:number,h:number)=>pt(x+w*k,y,z+w*k*angle+h*l)
      const i=flora.vert(edge(-1,0),col(c,.68))
      flora.vert(edge(-.49,-.71),c)
      flora.vert(edge(.76,-.39),c)
      flora.vert(edge(1,.11),col(c,.82))
      flora.vert(edge(.26,.81),col(c,1.32))
      flora.vert(edge(-.61,.44),col(c,1.21))
      flora.face(i,i+1,i+2,i+3);flora.face(i,i+3,i+4,i+5)
    }else{
      const h=r(.084,.42)*min(1,d-.57),q=pt(x,y-.016,z)
      const c=choice([0x30545d,0x618751,0x46839a,0x172c50,0x24426d,0x508894,0x556636])
      const bend=sin(z*1.64+x*.75)*.41
      for(let j=0;j<2;j++){
        const a=detail(0,tau),lean=detail(.056,.164)
        blade(prairie,q,add(q,h*bend+cos(a)*lean,h*r(.47,1.42),sin(a)*lean),detail(.012,.034),a+1.4,c,h*.22)
      }
      const patch=.5+.5*cos(x*2.7+sin(z*3.24))*sin(z*1.4+x*1.77)
      if(r()<patch*.235&&abs(x)<7.3){
        const center=add(q,bend*h,h+.033,0),w=r(.039,.089)
        const c=patch>.61?choice([0xffb321,0xffe776,0xffc649]):choice([0x7f91ff,0x8580e4,0xffffac])
        flora.tube(q,center,.006,.004,0x96aa55,3)
        beds.add(patch>.61?'aster':'iris',center,w,c,detail(.32,1.07),detail(0,tau))
      }
    }
  }
  // A second band of taller sunflowers, over the shorter wildflower field.
  for(let i=0;i<147;i++){
    const x=detail(-6.61,6.47),z=detail(-8.7,8.71)
    if(road(x,z)<1.39)continue
    const o=pt(x,0,z),h=detail(.54,.97),a=detail(0,tau)
    const head=add(o,.12*cos(a),h,.15*sin(a))
    flora.tube(o,head,.012,.008,0x5d783e,4)
    for(let k=0;k<4;k++){
      const p=add(o,0,h*(.22+.12*k),0),t=a+k*2.4
      blade(prairie,p,add(p,cos(t)*.21,.095,sin(t)*.21),.055,t+1.56,0x4f7847,.073)
    }
    beds.add('aster',head,detail(.112,.158),0xffc329,detail(.84,1.34),a)
  }
  shadows.mount(s,undefined,{transparent:true,opacity:.32,depthWrite:false,forceSinglePass:true})
  beds.mount(s)
  shutters.mount(s,art.paint)
  const gust=breeze(prairie,s,.036)
  fields.disk(0,-3.27,0,90,90,0x172e57,60)
  fields.mount(s,art.paint)
  village.mount(s,art.paint)
  const hearth=light.mount(s)
  const pulse={value:0}
  hearth.material.onBeforeCompile=shader=>{
    shader.uniforms.pulse=pulse
    shader.vertexShader='uniform float pulse;\n'+shader.vertexShader.replace('#include <color_vertex>',[
      '#include <color_vertex>',
      'float seed=floor(position.x*1.1)*17.817+floor(position.z)*11.1;',
      'float flame=sin(pulse*1.31+seed)*.11+.057*cos(pulse*2.7+seed*.73);',
      'vColor.rgb*=1.+step(.55,vColor.r)*flame;'
    ].join('\n'))
  }
  bark.mount(s,art.cypress)
  flora.mount(s)
  const haze=glows(s,lamps,0)
  const flies=glows(s,Array.from({length:169},()=>[[r(-7,7),r(.31,3.91),r(-10,10)],r(.049,.135),0xffdc62]),.55)
  return (t,c)=>{pulse.value=t;turning(t);gust(t);cycle(t,c);haze(t,c);flies(t,c)}
}

// The hillside behind the visitor opens onto a windmill. Each woven canvas
// blade and its shadowed timber lattice share a local rotating coordinate frame.
function mill(s:T.Scene,art:Maps){
  const wall=new Sheet(),sails=new Sheet(),light=new Sheet()
  const x=10.48,z=16.4
  const w=1.58
  wall.tube([x,-3.3,z],[x,.64,z],5.6,3.9,0x24354a,22)
  wall.tube([x,.64,z],[x,.72,z],3.91,2.84,0x375642,22)
  wall.tube([x,.5,z],[x,6.47,z],w+.43,w-.25,0xeaca88,28)
  wall.tube([x,6.4,z],[x,8.38,z],1.72,.08,0x1e3654,20)
  wall.tube([x,8.31,z],[x,8.91,z],.054,.037,0xe4b354)
  for(let j=0;j<24;j++){
    const a=j*tau/24,b=(j+1)*tau/24
    const p=(t:number,y:number,d:number)=>pt(x+d*cos(t),y,z+d*sin(t))
    wall.quad(p(a,6.29,1.6),p(b,6.29,1.6),p(b,6.53,1.59),p(a,6.53,1.59),0x223342)
    wall.quad(p(a,3.5,2.07),p(b,3.5,2.07),p(b,3.68,2.07),p(a,3.68,2.07),0x4b413d)
    wall.tube(p(a,3.64,2.03),p(a,4.14,2.03),.029,.026,0x223045,4)
    wall.tube(p(a,4.14,2.03),p(b,4.14,2.03),.027,.027,0x715e48,4)
    wall.tube(p(a,6.54,1.64),p(a,8.33,.1),.023,.013,0x416785,4)
    if(j%4===1){
      for(const y of [1.77,4.63]){
        const radius=y<3?1.94:1.61
        wall.quad(p(a,y,radius),p(b,y,radius),p(b,y+.77,radius),p(a,y+.77,radius),0x251f21)
        light.quad(p(a+.036,y+.09,radius+.01),p(b-.036,y+.09,radius+.01),p(b-.044,y+.67,radius+.01),p(a+.044,y+.67,radius+.01),0xffdf65)
        wall.tube(p(a,y+.33,radius+.02),p(b,y+.33,radius+.02),.019,.017,0x5a3f21,4)
      }
    }
  }
  for(let j=0;j<4;j++){
    const a=j*tau/4,blade=(u:number,v:number,h=0)=>pt(u*cos(a)-v*sin(a),u*sin(a)+v*cos(a),h)
    sails.tube([0,0,0],blade(3.97,0),.13,.051,0x172736,6)
    sails.tube(blade(.68,.38),blade(3.92,.78),.044,.035,0x172736,5)
    for(let k=0;k<10;k++){
      const u=.76+k*.318,h=.38+.039*k
      sails.quad(blade(u,.044),blade(u+.31,.044),blade(u+.31,h+.04,.09),blade(u,h,.073),k%3?0xdfcf9a:0xb89e7c)
      sails.tube(blade(u,-.08,.092),blade(u,h+.097,.093),.026,.018,0x1e3852,4)
      sails.tube(blade(u,.011,.12),blade(u+.31,h+.016,.11),.011,.011,0x654b43,4)
    }
  }
  sails.tube([0,0,-.17],[0,0,.19],.27,.24,0x8e6035,12)
  sails.tube([0,0,.19],[0,0,.36],.24,.019,0xd6ad58,12)
  const rotating=sails.mount(s,art.paint)
  rotating.position.set(x-.95,5.86,z-1.86)
  rotating.rotation.order='YXZ'
  rotating.rotation.y=Math.PI+.48
  wall.mount(s,art.paint)
  light.mount(s)
  return (t:number)=>{rotating.rotation.z=t*.215+.57+.04*sin(t*.4)}
}
