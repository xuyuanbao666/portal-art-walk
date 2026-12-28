import * as T from 'three'

type Beam=[number,number,number,number,number,number,number,number,number]
// Base, direction endpoint, thin and long cross-axis radii, light density.
// A ray integral through each volume stops at the first visible surface.
const banks:Beam[][]=[
 [[-2.91,.25,-2.61,5.24,9.95,.89,.49,3.10,.046],[-.91,.1,-1.12,6.66,9.76,2.45,.17,2.62,.036],[2.71,.39,3.64,7.22,8.84,5.9,.32,2.5,.044]],
 [[-5,.49,-4.26,-7.24,5.21,-4.31,1.7,3.4,.046],[1.45,.2,-5.4,-5.58,10.36,-9.65,.36,1.59,.027],[5,.99,-2.7,8.2,8.,-8.32,1.77,2.63,.039]],
 [[-2.28,0,-2.96,4.89,9.9,-5.17,.56,2.03,.104],[-.36,.13,1.,7.77,10.74,-1.29,.19,.98,.069],[1.03,.33,-.47,9.21,10.87,-2.36,.377,1.45,.071]],
 [[-1.38,.21,-3.96,8.1,6.34,-6.2,.68,1.86,.078],[1.87,.05,1.48,13.4,7.81,-1.61,.343,1.68,.077],[-3.4,.3,3.6,5.86,6.91,.7,.19,1.21,.061]],
 [[-1.81,.05,-.26,5.46,5.4,-3.17,.65,1.92,.091],[.21,.03,1.75,6.24,5.04,-.58,.14,1.46,.114],[3.76,.33,-2.05,-4.81,5.3,-4.96,.348,.922,.079]],
 [[-4.3,.6,-2.2,6,.8,-4.,.413,1.6,.131],[-4.3,.95,-7.37,4.,1.41,-5.56,.62,2.56,.148],[-3.56,1.,1.37,-7.,6.1,-3.3,.38,1.9,.059]],
 [[1.24,.49,-5.89,-7.25,8.2,-10.3,.77,2.76,.069],[3.98,.12,-.66,7.,6.22,-.58,.67,.98,.056],[-4.2,.55,-4.9,4.43,.7,-4.67,.52,1.83,.039]],
 [[2.11,0,-3.84,-4.84,6.17,-4.81,.72,1.84,.103],[-.5,.36,.4,4.76,6.,-2.04,.212,1.3,.075],[-2.53,.21,-1.42,-4.31,4.92,3.73,.16,3.61,.069]],
 [[3.1,.37,-.82,-6.,4.11,-6.22,1.62,1.05,.096],[1.14,.68,-3.75,-8.2,5.51,-9.3,.362,2.85,.118],[-3.26,.13,-1.17,4.32,1.38,-7.78,.41,3.06,.076]],
 [[.8,.18,-1.86,6.14,5.5,-3.61,.23,2.91,.038],[-1.,.21,-2.1,-4.35,5.2,-3.7,.53,1.,.033],[4.32,.57,-7.,-4.32,.58,-7.2,.57,1.27,.046]],
 [[-2.28,.48,-2.48,4.26,5.93,-5.,.319,1.47,.125],[2.42,.31,-.58,-4.55,4.28,-2.66,.437,1.23,.103],[-4.32,.37,2.42,4.51,.45,-3.24,.64,1.27,.059]],
 [[2.,.39,-1.2,-9.,6.56,-2.75,.42,1.32,.067],[-5.4,.29,-5.9,.1,6.98,-7.21,.83,2.1,.08],[.8,.16,1.26,-5.31,6.99,.23,.18,1.12,.075]]
]
const colours=[
 [0xffe3ae,0xfff4e3,0xc0e2fc],[0x81a3f4,0xffc848,0xf9da8c],[0xffefbc,0xd5ffe9,0xc3f2ff],
 [0xffdda0,0xffefda,0xffcc85],[0xffbb57,0xffebad,0xff7145],[0xe8e3d7,0xfdfcf1,0xffad71],
 [0xffecc8,0xffaca5,0xe4e9ed],[0xffb145,0x76d1f8,0xff704b],[0xffbf69,0xfefaaf,0xff7f4a],
 [0xeb41c9,0xffec05,0x44b6f2],[0xfd316f,0x16c4ff,0xf482db],[0xffe8c0,0xfffdf3,0xb5d8ef]
].map(line=>line.map(n=>new T.Color(n)))
const vector=()=>[new T.Vector4(),new T.Vector4(),new T.Vector4()]
const airA=vector(),airB=vector(),hue=[new T.Color(),new T.Color(),new T.Color()]
export const air5={
 airA:{value:airA},airB:{value:airB},hue:{value:hue},eyeSpace:{value:new T.Matrix4()},airLens:{value:new T.Vector4()},airShift:{value:new T.Vector2()}
}
export const optics5={contact:true,volume:true}
export function exposeAir(room:number,cam:T.PerspectiveCamera,t:number,q:number,gate:number){
 const f=1/cam.projectionMatrix.elements[5]
 air5.airShift.value.set(cam.projectionMatrix.elements[8],cam.projectionMatrix.elements[9])
 const fade=q<2?0:T.MathUtils.smootherstep(gate,1.025,2.045)
 air5.eyeSpace.value.copy(cam.matrixWorld)
 const depth=[.86,.68,.62,.78,.73,.69,.61,.57,.75,.43,.68,.89][room]
 air5.airLens.value.set(f*cam.aspect,f,optics5.contact?depth*fade:0,optics5.volume?fade:0)
 if(fade===0)return
 for(const [k,d] of banks[room].entries()){
    const sweep=room===10&&k<2?Math.sin(.31*t+k)*1.34:room===5&&k<2?.54*Math.cos(t*.28+k):0
    const pulse=room===4?.91+.09*Math.sin(6.56*t+k):room===2?.88+.12*Math.sin(t*1.3+k*3.41):1.
    airA[k].set(d[0]+sweep,d[1],d[2],d[6])
    airB[k].set(d[3],d[4],d[5],d[7])
    hue[k].copy(colours[room][k]).multiplyScalar(d[8]*pulse)
 }
}

export const airChunk=`
uniform vec4 airLens,airA[3],airB[3];
uniform vec2 airShift;
uniform vec3 hue[3];
uniform mat4 eyeSpace;
float column5(vec3 ray,float extent,vec4 start,vec4 end){
 vec3 axis=end.xyz-start.xyz;
 float len=length(axis);axis/=len;
 vec3 lateral=normalize(cross(axis,vec3(.0,1.,.0)));
 vec3 other=cross(axis,lateral);
 vec3 offset=eyeSpace[3].xyz-.5*(start.xyz+end.xyz);
 vec3 invRadius=1./vec3(start.w,end.w,len*.73);
 vec3 v=vec3(dot(offset,lateral),dot(offset,other),dot(offset,axis))*invRadius;
 vec3 u=vec3(dot(ray,lateral),dot(ray,other),dot(ray,axis))*invRadius;
 float speed2=dot(u,u);
 float centre=-dot(v,u)/speed2;
 vec3 delta=v+u*centre;
 float span=1.-dot(delta,delta);
 if(span<=.0)return 0.;
 float radius=sqrt(span/speed2);
 float enter=clamp(-centre/radius,-1.,1.);
 float leave=clamp((extent-centre)/radius,-1.,1.);
 vec2 v2=vec2(enter,leave);
 vec2 t2=v2*v2;
 vec2 accum=v2*(1.+t2*(-.6666666667+.2*t2));
 return (accum.y-accum.x)*span*span*min(2.3,radius/max(.3,start.w));
}
vec3 viewSample5(vec2 uv,float z){
 return vec3((2.*uv-1.+airShift)*airLens.xy,-1.)*z;
}
vec3 mist5(vec3 colour){
 if(airLens.z+airLens.w<.0001)return colour;
 float z=distanceAt(st);
 vec3 p=viewSample5(st,z);
 vec3 dx=dFdx(p),dy=dFdy(p);
 vec3 cp=cross(dx,dy);
 vec3 n=cp*inversesqrt(max(1.e-18,dot(cp,cp)));
 float occ=0.;
 if(airLens.z>.0&&z<18.&&length(dx)+length(dy)<z*.038){
  float unit=z*airLens.y*texel.y*2.;
  float range=clamp(z*.038,.011,.224);
  float spread=clamp(range/max(unit,.00002),3.,38.);
  float recurrence=0.;
  vec2 shaft=vec2(.894427,.447214);
  for(int j=0;j<10;j++){
    float radius=spread*(.102+float(j)*.093);
    vec2 p2=clamp(st+texel*shaft*radius,vec2(.0001),vec2(.9999));
    vec3 delta=viewSample5(p2,distanceAt(p2))-p;
    float metric=length(delta);
    float azimuth=dot(delta,n)/(metric+.00005);
    occ+=max(0.,azimuth-.113)*max(0.,1.-metric/(range*1.54));
    shaft=mat2(-.73736887,.67549029,-.67549029,-.73736887)*shaft;
  }
  occ=min(.43,occ*.191)*airLens.z;
  colour*=1.-occ*vec3(.92,.973,1.);
 }
 if(airLens.w>.0){
    vec3 travel=mat3(eyeSpace)*p;
    float extent=length(travel);
    vec3 ray=travel/max(.0001,extent);
    vec3 fog=vec3(.0);
    for(int j=0;j<3;j++)fog+=hue[j]*column5(ray,extent,airA[j],airB[j]);
    colour+=(1.-.875*colour)*min(vec3(.26),fog)*airLens.w;
 }
 return colour;
}
`
