import * as T from 'three'
import {Sheet,col,pt,sin,cos,tau,rand,type Maps,type Pt,type RGB} from './atelier'

export function footlight(s:T.Scene,index:number,art:Maps){
  // Only the small area enclosing each sill is shaded. The opposing door
  // camera sees the very same world coordinates when crossing the threshold.
  const pos=[[0,5],[index===5?1.65:2.5,-5]]
  if(index===5)pos.push([-3.57,1.35])
  const sheet=new Sheet()
  for(const [j,[x,z]] of pos.entries()){
    const yaw=j===2?Math.PI*.5:0
    const w=index===5?2.57:2.13
    const p=(dx:number,dz:number)=>pt(x+dx*cos(yaw)+dz*sin(yaw),.016,z-dx*sin(yaw)+dz*cos(yaw))
    sheet.quad(p(-w,-w),p(w,-w),p(w,w),p(-w,w),0xffffff)
  }
  const mat=new T.ShaderMaterial({
    uniforms:{clock:{value:0},grain:{value:index===1||index===2?art.paint:art.wood}},
    vertexShader:'varying vec2 plane;varying vec3 wp; void main(){wp=position;plane=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    fragmentShader:[
      'uniform sampler2D grain;uniform float clock;varying vec2 plane;varying vec3 wp;',
      'float stroke(float x,float w){return 1.-smoothstep(w,w+max(.001,fwidth(x)),abs(x));}',
      'void main(){vec2 p=plane*2.;float t=clock;float d=length(p);float a=atan(p.y,p.x);',
      'float mask=1.-smoothstep(.73,1.,d);float cloud=texture2D(grain,wp.xz*.65).r;',
      'float light=exp(-p.y*p.y*12.)*(1.-smoothstep(.53,.88,abs(p.x)));',
      'float foot=1.-smoothstep(.09,.36,length((abs(p)-vec2(.78,.0))*vec2(1.,1.4)));',
      index===1?[
        'vec2 turn=vec2(cos(3.*d),sin(3.*d));vec2 q=mat2(turn.x,turn.y,-turn.y,turn.x)*p;',
        'float paint=texture2D(grain,q*.9+vec2(.024*sin(.34*t),.021*cos(t*.52))).r;',
        'float swirl=pow(max(0.,cos(31.*d-3.*a+.44*sin(.78*t)-.37*paint)),3.);',
        'float power=.46*mask*paint*(.43+.5*swirl)+.24*light*paint;',
        'vec3 c=mix(vec3(.061,.21,.45),vec3(1.,.58,.14),.5+.5*cos(2.*a+4.2*d));'
      ].join('\n'):
      index===2?[
        'float bloom=texture2D(grain,wp.zx*.172+vec2(sin(t*.42+p.x)*.021,.015*cos(t*.29))).g;',
        'float power=mask*(.17+.23*cloud)*smoothstep(.21,.76,bloom)+.17*light*cloud;',
        'vec3 c=vec3(.98,.81,.45);'
      ].join('\n'):
      index===5?[
        'float line=stroke(d-.69,.0011)+stroke(d-.706,.002)+stroke(d-.736,.0021);',
        'float curl=.55+.046*sin(7.*a)+.026*cos(14.*a);',
        'float w=stroke(d-curl,.0011)+stroke(d-curl-.02,.001);',
        'float cut=stroke(sin(a*48.),.036)*smoothstep(.71,.72,d)*(1.-smoothstep(.744,.751,d));',
        'float power=mask*(.58*line+.44*w+.49*cut)*cloud+.082*light;',
        'vec3 c=vec3(.092,.062,.031);'
      ].join('\n'):[
        'vec2 q=p*vec2(5.,8.);q.y=abs(q.y);q.x+=mod(floor(q.y),2.)*.5;',
        'vec2 arc=vec2(fract(q.x)-.5,fract(q.y)*.47);float r=length(arc);',
        'float band=abs(fract(r*8.)-.5);float stripe=(1.-smoothstep(.046,.065+fwidth(r)*3.,band))*(1.-smoothstep(.47,.494,r));',
        'float power=mask*(.39*stripe*cloud+.16*light);vec3 c=vec3(1.,.56,.21);'
      ].join('\n'),
      'c=mix(c,vec3(.014,.009,.011),foot);gl_FragColor=vec4(c,clamp(power+.45*foot,0.,.79));',
      '#include <colorspace_fragment>','}'
    ].join('\n')
  })
  const mesh=new T.Mesh(sheet.geom(),mat);mesh.renderOrder=1;s.add(mesh)
  return (t:number)=>{mat.uniforms.clock.value=t}
}

// Tangible fragments on the path differ between worlds: fallen sunflower
// petals, washed-out pink blossom and a trough of red maple leaves.
export function litter(s:T.Scene,style:1|2|5|6){
  const r=rand(199+style),sh=new Sheet()
  const choice=(a:number[])=>a[Math.floor(r()*a.length)]
  const color:Record<number,number[]>={
    1:[0xf5b236,0xfbc44a,0xe2a23c,0xdf8619,0xd6c672],
    2:[0xd7698e,0xd498bd,0xefe6b7,0xffebde,0xe9cdea],
    5:[0x87281f,0xd35625,0x9d2c14,0xea5e27,0xb63b28],
    6:[0xffebd1,0xfbb9ab,0xf7d1b1,0xc68582,0xdca996]
  }
  const dark:RGB=style===5?0x691611:0xac624a
  for(let i=0;i<(style===5?74:46);i++){
    const x=r(style===2?-2.72:-4.06,4.31),z=r(-7.82,7.84)
    for(let j=0;j<r(4,9);j++){
      const ox=x+r(-.55,.55),oz=z+r(-.57,.57),w=r(.023,.063),a=r(0,tau)
      const c=choice(color[style])
      const p=(x:number,y:number,z:number):Pt=>pt(ox+w*(x*cos(a)-z*sin(a)),.018+w*y,oz+w*(x*sin(a)+z*cos(a)))
      if(style===5){
        for(let j=-2;j<3;j++){
          const q=j*.72
          const l=1.36-.13*Math.abs(j)
          sh.quad(p(0,.026,0),p(.53*cos(q-.46),.022,.53*sin(q-.46)),p(l*cos(q),.097,l*sin(q)),p(.51*cos(q+.47),.03,.51*sin(q+.47)),col(c,.76),1,1,c)
        }
        sh.tri(p(.12,0,.063),p(.16,0,-.044),p(-1,.03,.13),dark)
      }else{
        sh.quad(p(-.67,.03,0),p(.32,.08,-.48),p(.81,.26,-.23),p(.64,.09,.0),col(c,.59),1,1,c)
        sh.quad(p(-.67,.03,0),p(.32,.08,.48),p(.83,.24,.28),p(.64,.09,.0),col(c,.68),1,1,col(c,1.19))
      }
    }
  }
  sh.mount(s)
}

