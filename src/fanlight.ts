import * as T from 'three'
import {Batch} from './batch'

const {sin,cos,PI}=Math
const radius=3.277
export const centre=6.34

// Twelve sections of pale mouth-blown glass. The inner arc shares its
// axis with the brass clock, the outer arc fits the masonry at both ends.
export function fanlight(batch:Batch,bronze:T.Material,lead:T.Material){
 const glass=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 glass.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 panePt;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\npanePt=(modelMatrix*vec4(position,1.)).xyz;')
  sh.fragmentShader='varying vec3 panePt;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    float band=panePt.x*35.+2.52*sin(panePt.y*5.+1.4*cos(9.*panePt.x));
    float tint=.4*sin(band)+.15*sin(2.4*band-.7*cos(panePt.y*38.));
    float midday=exp(-.63*pow(abs(panePt.x+1.75),2.)-.11*pow(abs(panePt.y-3.01),2.));
    outgoingLight+=vec3(.16,.127,.079)*midday+vec3(.027,.03,.022)*tint;
    #include <opaque_fragment>`)
 }
 glass.customProgramCacheKey=()=> 'fanlight-12'
 return (sign:number)=>{
   const pane=(g:T.BufferGeometry,x:number,y:number,hue:number,k=0)=>{
     const pts=g.attributes.position,rgba=new Float32Array(pts.count*3)
     const tint=new T.Color(hue)
     for(let j=0;j<pts.count;j++){
       const low=T.MathUtils.smoothstep(9.7-y-pts.getY(j),0,6.2)
       const color=tint.clone().lerp(new T.Color(0xfff3d7),low*.66)
        .multiplyScalar(1-.055*k+.07*sin(pts.getX(j)*3.42+1.3*pts.getY(j)+k*.15))
       color.toArray(rgba,j*3)
     }
     g.setAttribute('color',new T.BufferAttribute(rgba,3))
     batch.put(g,glass,x,y,12.106*sign)
   }
   for(let j=0;j<10;j++){
     const x=(j-4.5)*(radius/5)
     for(let r=0;r<5;r++){
       const height=(centre-.093)/5
       pane(new T.PlaneGeometry(radius/5-.034,height-.037,2,3),x,.074+height*(r+.5),r===4?0xcfdfdf:0xe5e8df,.72*sin(j*71.1+3*r))
     }
   }
   for(let i=-5;i<=5;i++)batch.box(lead,i*radius/5,centre/2,12.12*sign,.036,centre,.07)
   for(let i=0;i<=5;i++)batch.box(i===5?bronze:lead,0,.071+(centre-.071)*i/5,12.12*sign,radius*2,.036,.07)
   const hue=[0xcddfe6,0xabcfe0,0xf2e0cd,0xc8e1ed,0xc0dae5,0xe2e3dd]
   const bands=[.122,1.71,2.802,3.15,radius]
   for(let j=0;j<12;j++){
     const phi=j*PI/12
     for(let k=0;k<4;k++){
       const a=bands[k],b=bands[k+1]
       pane(new T.RingGeometry(a+.006,b-.005,9,k<2?4:1,phi+.003,PI/12-.006),
        0,centre,k===3?0xfbe4b3:hue[(j+2*k)%hue.length],.47*cos(j*3.51+k))
     }
     if(j>0)batch.box(bronze,.5*radius*cos(phi),centre+.5*radius*sin(phi),12.063*sign,radius,.028,.046,phi)
     batch.bead(bronze,3.187*cos(phi+PI/24),centre+3.187*sin(phi+PI/24),12.034*sign,.044)
   }
   for(const r of bands)batch.put(new T.TorusGeometry(r,.022,6,72,PI),bronze,0,centre,12.075*sign)
 }
}
