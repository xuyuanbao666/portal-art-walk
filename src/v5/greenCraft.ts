import * as T from 'three'
import {Inlay,Workshop,TAU,cos,sin,abs,add,pt,type P,type Ink,type Hue} from './workshop'

// Positions in the garden are always world-space, even in the oblique and
// reflected cameras. The same vertex clock drives a whole bed of plants.
export function paintWind(space:Workshop,batch:Inlay,name:string,wind:string,finish:string,shader?:{
  header?:string,vertex?:string,uniforms?:Record<string,T.IUniform>,transparent?:boolean
}){
  const obj=batch.mount(space.group,'flat',name)
  const clock={value:0}
  const mat=new T.ShaderMaterial({
    uniforms:{clock,...shader?.uniforms},vertexColors:true,side:T.DoubleSide,
    transparent:!!shader?.transparent,depthWrite:!shader?.transparent,forceSinglePass:true,
    vertexShader:`
      uniform float clock;
      varying vec3 wp,norm,paint;
      ${shader?.vertex??''}
      void main(){
        vec3 p=position;
        paint=color;
        norm=normal;
        ${wind}
        wp=p;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec3 wp,norm,paint;
      ${shader?.header??''}
      void main(){
        vec3 v=normalize(cameraPosition-wp);
        vec3 n=normalize(norm+vec3(.00001));
        if(dot(n,v)<0.)n=-n;
        vec3 c=paint;
        float opacity=1.;
        ${finish}
        gl_FragColor=vec4(c,opacity);
        #include <colorspace_fragment>
      }`
  })
  mat.name=name
  obj.material=mat
  obj.geometry.boundingSphere!.radius+=.68
  space.ticks.push(t=>{clock.value=t})
  return obj
}

// Frame on an inclined flower head. 'up' is the angle above horizontal,
// 'azimuth' is measured around the stalk, starting towards the entry door.
export function frame(p:P,size:number,azimuth:number,up:number){
 const s=sin(azimuth),c=cos(azimuth),h=sin(up),l=cos(up)
 return (x:number,y:number,z:number)=>add(p,
   size*(c*x-s*h*y+s*l*z),size*(l*y+h*z),size*(-s*x-c*h*y+c*l*z))
}

export function line(g:Ink,points:number[][],width:number,colour:string,opacity:number){
 g.save();g.lineCap='round';g.lineJoin='round';g.globalAlpha*=opacity
 g.strokeStyle=colour;g.lineWidth=width;g.beginPath();g.moveTo(points[0][0],points[0][1])
 for(let j=1;j<points.length;j++)g.lineTo(points[j][0],points[j][1])
 g.stroke();g.restore()
}

// A pointed wash with a curved midrib. Used in the floor masks, never as a
// camera-facing substitute for the actual branches.
export function stroke(g:Ink,x:number,z:number,w:number,h:number,angle:number,colour:string,opacity:number,bow=.2){
 g.save();g.translate(x,z);g.rotate(angle);g.scale(w,h)
 g.fillStyle=colour;g.globalAlpha*=opacity;g.beginPath();g.moveTo(-1,0)
 g.bezierCurveTo(-.26,bow-1,.46,bow-.62,1,.14)
 g.bezierCurveTo(.32,bow+.39,-.43,bow+1,-1,0);g.fill()
 g.restore()
}

export function disk(g:Ink,x:number,z:number,w:number,h:number,angle:number,colour:string,opacity:number){
 g.save();g.globalAlpha*=opacity;g.fillStyle=colour
 g.beginPath();g.ellipse(x,z,w,h,angle,0,TAU);g.fill();g.restore()
}

// A small closed bud with a strong silhouette from all sides.
export function lentil(batch:Inlay,p:P,w:number,h:number,c:Hue,n=4){
 batch.surface(n,2,(u,v)=>{
   const a=TAU*u,r=(1-abs(2*v-1))*w
   return [pt(p[0]+r*cos(a),p[1]+h*(2*v-1),p[2]+r*sin(a)),c]
 })
}
