import * as T from 'three'
import {BONE_NAMES,newPose,type BodyPose} from './rig.ts'

/** Shared CPU/WebGL dual-quaternion palette in model space.
 * _DART stores three 5-bit bone / 11-bit weight pairs as unsigned shorts.
 * The dominant influence fixes the hemisphere for each blended quaternion.
 */
export class DressSkin {
 readonly data=new Float32Array(BONE_NAMES.length*8)
 readonly bind=newPose()
 private q=new T.Quaternion()
 constructor(){this.update()}
 update(pose:BodyPose=this.bind){
   const f=this.data
   for(let i=0;i<pose.skin.length;i++){
     const m=pose.skin[i],k=i*8,e=m.elements,tx=.5*e[12],ty=.5*e[13],tz=.5*e[14]
     const {x,y,z,w}=this.q.setFromRotationMatrix(m).normalize()
     f[k]=x;f[k+1]=y;f[k+2]=z;f[k+3]=w
     f[k+4]=tx*w+ty*z-tz*y;f[k+5]=ty*w+tz*x-tx*z;f[k+6]=tz*w+tx*y-ty*x
     f[k+7]=-tx*x-ty*y-tz*z
   }
 }
 transform(rest:Float32Array,weights:Uint16Array,out:Float32Array){
   const f=this.data
   for(let i=0;i<rest.length;i+=3){
     const j=(weights[i]>>11)*8,a=weights[i]&2047
     let x=f[j]*a,y=f[j+1]*a,z=f[j+2]*a,w=f[j+3]*a
     let X=f[j+4]*a,Y=f[j+5]*a,Z=f[j+6]*a,W=f[j+7]*a
     for(let k=i+1;k<=i+2;k++){
       let b=weights[k]&2047
       if(!b)break
       const index=(weights[k]>>11)*8
       const sign=f[index]*f[j]+f[index+1]*f[j+1]+f[index+2]*f[j+2]+f[index+3]*f[j+3]
       if(sign<0)b=-b
       x+=f[index]*b;y+=f[index+1]*b;z+=f[index+2]*b;w+=f[index+3]*b
       X+=f[index+4]*b;Y+=f[index+5]*b;Z+=f[index+6]*b;W+=f[index+7]*b
     }
     const scale=2/(x*x+y*y+z*z+w*w)
     const px=rest[i],py=rest[i+1],pz=rest[i+2]
     const u=y*pz-z*py+w*px+X,v=z*px-x*pz+w*py+Y,r=x*py-y*px+w*pz+Z
     out[i]=px+(y*r-z*v+w*X-W*x)*scale
     out[i+1]=py+(z*u-x*r+w*Y-W*y)*scale
     out[i+2]=pz+(x*v-y*u+w*Z-W*z)*scale
   }
 }
}

export const dressSkinShader=`
attribute vec4 _dart;
uniform vec4 dobby[${BONE_NAMES.length*2}];
// The inferred rigid transform preserves elbow circumference during a bend.
vec3 fitCostume(vec3 coords,inout vec3 n) {
 ivec3 ids=ivec3(_dart.xyz/2048.)*2;
 vec3 wt=_dart.xyz-1024.*vec3(ids);
 vec4 ref=dobby[ids.x];
 vec4 q=ref*wt.x,dual=dobby[ids.x+1]*wt.x;
 if(wt.y>0.){
   vec4 b=dobby[ids.y];
   float d=dot(ref,b)<0.?-wt.y:wt.y;
   q+=d*b;dual+=d*dobby[ids.y+1];
   if(wt.z>0.){
     vec4 c=dobby[ids.z];
     float e=dot(ref,c)<0.?-wt.z:wt.z;
     q+=e*c;dual+=e*dobby[ids.z+1];
   }
 }
 float s=2./max(1.,dot(q,q));
 n+=s*cross(q.xyz,cross(q.xyz,n)+q.w*n);
 return coords+s*(cross(q.xyz,cross(q.xyz,coords)+q.w*coords+dual.xyz)
                 +q.w*dual.xyz-dual.w*q.xyz);
}
`

