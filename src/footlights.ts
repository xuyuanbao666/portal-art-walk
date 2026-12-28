import * as T from 'three'
import type {BodyPose,JointName} from './rig'

// A ground-space penumbra formed from the same bone points as the visible
// costume. It belongs to the room, so portals and reflections agree on it.
const keys:JointName[]=['hips','chest','head','headTop','leftShoulder','leftElbow','leftHand','rightShoulder','rightElbow','rightHand','leftKnee','rightKnee']
const shadeDir=[
 [-.70,-.390],[-.38,.23],[.47,-.44],[.8,-.51],[-.33,.21],[-.61,-.28],[.54,.15],[-.33,-.28],[1.04,-.63],[.33,-.63],[.15,-.39],[.43,-.1]
]
const ink=[0x514357,0x101736,0x172f48,0x382839,0x210d17,0x10191b,0x512837,0x2c1c22,0x3f2b47,0x221838,0x120e27,0x57555b]
const footprint=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
const project=new T.Vector3()
export function footlights(i:number,root:T.Group){
 const points=Array.from({length:12},()=>new T.Vector3())
 const axis=new T.Vector3()
 const soles=[new T.Vector3(),new T.Vector3(),new T.Vector3(),new T.Vector3()]
 const alpha=[.55,.57,.44,.53,.39,.39,.52,.55,.59,.54,.3,.24][i]
 const uniforms={pen:{value:new T.Color(ink[i])},p:{value:points},sole:{value:soles},ink:{value:alpha},w:{value:new T.Vector2()},stepWeight:{value:new T.Vector2()}}
 const mat=new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
   vertexShader:`
     varying vec2 xy;
     void main(){
       xy=(modelMatrix*vec4(position,1.)).xz;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     uniform vec3 pen;
     uniform float ink;
     uniform vec3 p[12],sole[4];
     uniform vec2 w,stepWeight;
     varying vec2 xy;
     float capsule(vec3 a,vec3 b,float ra,float rb){
       vec2 axis=b.xy-a.xy,delta=xy-a.xy;
       float t=clamp(dot(delta,axis)/(dot(axis,axis)+.00001),0.,1.);
       float d=length(delta-axis*t)-mix(ra,rb,t);
       float soft=.009+.060*mix(a.z,b.z,t);
       return 1.-smoothstep(-soft,soft,d);
     }
     float boot(vec3 a,vec3 b,float weight){
       vec2 d=b.xy-a.xy;
       float t=clamp(dot(xy-a.xy,d)/(dot(d,d)+.00001),0.,1.);
       float y=max(0.,mix(a.z,b.z,t));
       float r=length(xy-a.xy-d*t);
       return (1.-smoothstep(.01,.096+.58*y,r))*(.57+.39*weight)*exp(-8.*y);
     }
     void main(){
       float figure=capsule(p[0],p[1],.13,.179);
       figure=max(figure,capsule(p[2],p[3],.081,.095));
       figure=max(figure,capsule(p[2],p[1],.063,.17));
       figure=max(figure,capsule(p[4],p[5],.078,.046));
       figure=max(figure,capsule(p[5],p[6],.053,.033));
       figure=max(figure,capsule(p[7],p[8],.078,.046));
       figure=max(figure,capsule(p[8],p[9],.053,.033));
       vec3 hem=vec3((sole[0].xy+sole[2].xy)*.5,.044);
       vec3 knees=mix(p[10],p[11],.5);
       float cloth=max(capsule(p[0],knees,.148,.235),capsule(knees,hem,.237,.279));
       float spread=length(sole[0].xy-sole[2].xy);
       cloth=max(cloth,capsule(sole[0],sole[2],.204,.204)*.94);
       float size=.335+.13*spread;
       float halo=exp(-pow(length(xy-w)/size,2.));
       float contact=max(boot(sole[0],sole[1],stepWeight.x),boot(sole[2],sole[3],stepWeight.y));
       float opacity=max(contact,max(halo*.72,max(figure*.65,cloth*.81)*ink));
       gl_FragColor=vec4(pen,opacity);
       #include <colorspace_fragment>
     }`
 })
 const plane=new T.Mesh(footprint,mat)
 plane.name='Ink · contact and cast'
 plane.renderOrder=-2
 root.add(plane)
 return (pose:BodyPose)=>{
   const [dx,dz]=shadeDir[i],s=Math.sin(root.rotation.y),c=Math.cos(root.rotation.y)
   axis.set(dx*c-dz*s,0,dx*s+dz*c)
   function cast(a:T.Vector3,out:T.Vector3,projected=true){
     const z=projected?a.y:0
     out.set(root.position.x+c*a.x+s*a.z+dx*z,root.position.z-s*a.x+c*a.z+dz*z,a.y)
   }
   keys.forEach((k,j)=>cast(pose.p[k],points[j]))
   for(let side=0;side<2;side++){
     const sign=side?-1:1
     const m=pose.skin[15+side*3]
     cast(project.set(sign*.096,.002,-.043).applyMatrix4(m),soles[side*2],false)
     cast(project.set(sign*.096,.002,.144).applyMatrix4(m),soles[side*2+1],false)
   }
   const p=pose.p.hips
   uniforms.w.value.set(root.position.x+c*p.x+s*p.z,root.position.z-s*p.x+c*p.z)
   uniforms.stepWeight.value.set(pose.leftContact,pose.rightContact)
   plane.position.set(p.x+.89*axis.x,.016,p.z+.89*axis.z)
   plane.scale.set(2.95+1.7*Math.abs(axis.x),1,2.95+1.7*Math.abs(axis.z))
 }
}
