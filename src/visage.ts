import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {loadModel} from './glb'
import {BIND,type BodyPose} from './rig'
import {FacialScore,loadFace5} from './face5.ts'
import {FaceAct} from './face5Act.ts'
import {FaceMorphs,driveFaceMesh} from './face5Morph.ts'
import {cornea,pigment,sclera} from './face5Optics.ts'
import {creases,flesh} from './face5Skin.ts'

let room:T.Texture
export function portraitLight(gl:T.WebGLRenderer){
 if(room)return
 const pm=new T.PMREMGenerator(gl),r=new RoomEnvironment()
 const env=pm.fromScene(r,.035)
 r.dispose();pm.dispose()
 room=env.texture
}
export const portraitEnv=()=>room
const warm=[0xfff1e3,0xffd4ae,0xfff5ed,0xffeddb,0xffcc99,0xfff6df,0xffe7d8,0xffd9ae,0xffdbbf,0xfce8d1,0xbaf3ff,0xffefd9]
const accents=[0xfce3bf,0x448dff,0x95d7df,0xffbf95,0xfe995d,0xa8bed1,0xfbd7b4,0x86744c,0xffc36a,0xf85675,0xff0077,0xcad0d2]

const {exp,max,abs,atan2,sin,hypot}=Math
const clamp=T.MathUtils.clamp

function colorGrade(i:number){
 return `
  float y_luma=dot(outgoingLight,vec3(.299,.587,.114));
  ${i===5?'outgoingLight=mix(vec3(.013,.022,.031),vec3(1.,.921,.80),smoothstep(.004,.74,y_luma));':i===11?'outgoingLight=mix(vec3(.014,.012,.009),vec3(.961,.923,.846),smoothstep(.002,.544,y_luma)); outgoingLight*=.54+.46*smoothstep(.06,.41,facing);':i===6?'outgoingLight=mix(outgoingLight,floor(outgoingLight*6.+.24)/6.,.33);':i===9?'outgoingLight=mix(outgoingLight,floor(outgoingLight*5.+.34)/5.,.53);':i===7?'outgoingLight=mix(outgoingLight,vec3(y_luma)*vec3(1.1,.85,.61),.31);':''}
 `
}

// Skin tone is authored on the neutral scan, preserving every pore, mole
// and makeup mark when jaw, brows and eyelids move independently.
const skinShade=`
 vec3 mm=scanPoint*1000.;
 vec2 xy=vec2(abs(mm.x),mm.y);
 float frontal=smoothstep(25.,48.,mm.z);
 float lip=spot(xy,vec2(0.,1565.4),vec2(20.,7.6))*frontal;
 float cheek=spot(xy,vec2(38.,1610.),vec2(25.,19.))*frontal;
 float nose=spot(xy,vec2(3.,1603.),vec2(12.,17.))*frontal;
 float sockets=spot(xy,vec2(31.,1633.),vec2(20.,8.6))*frontal;
 ${creases}
 vec3 k=normalize(stageKey+vec3(-.078,.018,.218));
 vec3 side=normalize(stageEdge);
 float d=dot(normal,k);
 vec3 wrap=vec3(.469,.326,.283);
 vec3 faceDiffuse=clamp((d+wrap)/(1.+wrap),0.,1.);
 float velvet=pow(1.-facing,3.6);
 vec3 faceIrradiance=keyTint*(.123+.936*faceDiffuse);
 faceIrradiance+=vec3(.051,.061,.091)*max(0.,dot(normal,normalize(vec3(.8,.2,.31))));
 vec3 dyed=base*scanTint;
 vec3 core=dyed*faceIrradiance;
 // Wider, redder diffusion at the terminator. Preserve local occlusion.
 core+=dyed*vec3(.097,.024,.013)*max(0.,faceDiffuse.r-max(0.,d));
 vec3 pbr=outgoingLight*scanTint;
 pbr/=1.+max(0.,dot(pbr,vec3(.29,.58,.13))-.34)*1.10;
 float blendPbr=.237-.072*sockets;
 vec3 result=mix(core,pbr,blendPbr);
 // Split the broad dermal response and the clear surface lobe. Both
 // retain the roughness of the high-resolution cheek and lip samples.
 float gloss=max(0.,dot(normal,normalize(k+V)));
 float oil=clamp((.562-roughnessFactor)*3.2,.0,.86);
 float clear=pow(gloss,mix(69.,149.,oil))*(.046+.057*nose+.037*cheek+.13*lip);
 float soft=pow(gloss,16.)*(.031+.033*cheek+.024*nose);
 result+=keyTint*(soft+clear*(.77+.67*oil))*smoothstep(.018,.65,scanTint.r)*(1.-.74*sockets);
 result+=velvet*.033*vec3(1.,.78,.66)*max(.36,d);
 float nearSide=spot(xy,vec2(56.,1608.),vec2(26.,44.))*smoothstep(-13.,31.,mm.z);
 float contour=max(0.,dot(side,normal));
 result+=edgeTint*(.032+.178*velvet)*contour*(1.-.39*nearSide);
 // A small amount of warm light travels around the zygomatic arch, with
 // a cooler, broad reflected lobe on the side facing away from the key.
 float bounce=nearSide*(1.-.64*max(0.,d))*smoothstep(.083,.61,scanTint.r);
 result+=bounce*(dyed*vec3(.073,.039,.021)+vec3(.005,.010,.016));
 vec3 fillDirection=normalize(V+normalize(vec3(.61,.41,.86)));
 float fillGlow=pow(max(0.,dot(normal,fillDirection)),38.);
 result+=vec3(.025,.025,.026)*fillGlow*cheek*(.61+.38*oil);
 float eyeFold=spot(xy,vec2(33.,1622.),vec2(16.,4.6))*frontal;
 result+=eyeFold*vec3(.028,.018,.015);
 result+=vec3(.017,.011,.009)*sockets*(1.-.63*velvet);
 ${flesh}
 // A split, feathered shadow where the wavy fringe crosses the temple.
 float right=smoothstep(-17.,9.,mm.x);
 float bow=1683.5-9.*right-16.8*smoothstep(30.,66.,xy.x);
 float fringeShadow=smoothstep(bow-12.8,bow+7.4,xy.y)*frontal;
 result*=1.-.321*fringeShadow-.282*smoothstep(49.,78.,xy.x)*smoothstep(1573.,1654.,xy.y);
 // The narrow shadow at the part follows the measured scalp contour.
 // Fine, irregular roots are filtered in rest coordinates, never in screen
 // coordinates. This keeps the hairline stationary under facial motion.
 float curveL=1685.-.0157*pow(abs(min(mm.x+24.,0.)),2.);
 float curveR=1686.-.57*mm.x;
 float hairAt=mix(curveL,curveR,smoothstep(-5.,2.,mm.x));
 hairAt-=1.65*spot(xy,vec2(18.,1685.),vec2(4.,9.));
 float temple=smoothstep(49.,71.,xy.x);
 float fringeGate=(1.-.17*smoothstep(-3.,19.,mm.x))*smoothstep(11.,39.,mm.z);
 float hairDepth=mm.y-hairAt+.364*sin(.96*mm.x)+.414*sin(mm.x*.48);
 float hairAO=smoothstep(-9.6,1.32,hairDepth)*fringeGate;
 float hairSlope=mix(-.38,.44,smoothstep(-22.,-13.,mm.x));
 float crownCoord=(mm.x-hairSlope*hairDepth)*1.69+.32*sin(.85*mm.x+hairDepth*.23)+.25*sin(1.83*mm.x+.34*hairDepth);
 float strandPhase=fract(floor(crownCoord)*.6180339+fract(floor(crownCoord)*.2167)*.427);
 float root=1.-smoothstep(.068,.357,abs(fract(crownCoord)-.5));
 root*=1.-smoothstep(.19,.91,fwidth(crownCoord));
 float density=smoothstep(-3.26-3.85*strandPhase,.74,hairDepth)*fringeGate;
 result*=1.-vec3(.52,.56,.53)*hairAO;
 result*=1.-density*(.305+.29*root*(.65+.5*strandPhase));
 // Blend the fine growth at the temple into the hair tucked over the ear.
 float templeDepth=mm.y-1633.-.37*mm.z;
 float veil=temple*smoothstep(-17.,-5.,mm.z)*(1.-smoothstep(11.,39.,mm.z));
 result*=1.-.47*veil*smoothstep(-8.,6.,templeDepth);
 result*=1.-.24*spot(xy,vec2(2.,1525.),vec2(54.,19.))*(1.-smoothstep(26.,68.,mm.z));
 result*=1.-.061*sockets;
 // Soft freckles sit in the rest-space texture. Fade before they shimmer.
 float level=1.-smoothstep(.15,.83,max(fwidth(mm.x),fwidth(mm.y)));
 vec2 raw=vec2(.44*mm.x+.14*mm.z,.46*(mm.y-1601.));
 vec2 tile=floor(raw);
 vec3 seed=fract(vec3(tile.xyx)*vec3(.1031,.1030,.0973));
 seed+=dot(seed,seed.yzx+33.33);
 vec3 rnd=fract((seed.xxy+seed.yzz)*seed.zyx);
 vec2 fleck=(fract(raw)-.25-.50*rnd.xy)/(.069+.106*rnd.y);
 float stain=(cheek+.57*nose)*level*smoothstep(.54,.90,rnd.z)*exp(-dot(fleck,fleck));
 result*=1.-vec3(.109,.189,.226)*stain;
 outgoingLight=result;
 if(epoch==10)outgoingLight=mix(outgoingLight,outgoingLight*vec3(.59,1.12,1.26)+edgeTint*.106*pow(max(0.,dot(normal,rim)),2.),.71);
 if(epoch==1||epoch==2){
  float paint=sin(1.23*mm.x+.71*mm.z+2.6*sin(mm.y*.18));
  outgoingLight*=1.+.031*paint*(1.-smoothstep(1.,5.,fwidth(mm.x)))*smoothstep(.19,1.33,scaleMM);
 }
 if(epoch==7){
  vec3 faceN=normalize(cross(dFdx(-vViewPosition),dFdy(-vViewPosition)));
  outgoingLight*=.88+.18*step(.54,dot(faceN,key));
 }
`

type Lab={basis:T.Matrix3[],pupil:{value:number},morphs:FaceMorphs,stageKey:T.Vector3,stageEdge:T.Vector3}
function portraitSurface(m:T.MeshStandardMaterial,i:number,lab:Lab,eye:number,dict?:Record<string,number>){
 const k=m.name,skin=k==='Camellia_Skin',ocular=k==='Iris'||k==='Sclera'
 const filament=k==='VelvetLash'||k==='VelvetBrow'
 m.envMap=room
 m.envMapIntensity=.32
 m.side=ocular||k.startsWith('Velvet')||k==='Tearline'?T.DoubleSide:T.FrontSide
 if(k==='Cornea'){
   m.opacity=.025;m.transparent=true;m.depthWrite=false;m.roughness=.092;m.envMapIntensity=.24
 }
 if(skin){
   m.color.setRGB(1.,.91,.919)
   if(m.map){m.map.channel=1;m.map.anisotropy=4}
   m.roughness=.933
   m.normalScale.set(1.03,Math.sign(m.normalScale.y)*1.03)
   if(m.normalMap){m.normalMap.channel=1;m.normalMap.anisotropy=4}
   if(m.roughnessMap)m.roughnessMap.channel=1
 }
 if(k==='Iris')m.roughness=.38
 if(k==='WetEdge'||k==='Tearline')m.roughness=.289
 if(k.startsWith('Velvet'))m.envMapIntensity=.15
 m.customProgramCacheKey=()=> 'portrait-v5-'+k+'-'+(i===5||i>=6&&i!==8&&i!==10?i:0)
 m.onBeforeCompile=sh=>{
   sh.uniforms.keyTint={value:new T.Color(warm[i])}
   sh.uniforms.edgeTint={value:new T.Color(accents[i])}
   sh.uniforms.epoch={value:i}
   if(skin||ocular){
     sh.uniforms.portraitKey={value:lab.stageKey}
     sh.uniforms.portraitEdge={value:lab.stageEdge}
   }
   if(skin){
     sh.uniforms.fcEmotion=lab.morphs.emotion
     sh.uniforms.fcPose=lab.morphs.pose
     sh.uniforms.fcDelta=lab.morphs.delta
     sh.uniforms.fcMuscles=lab.morphs.muscles
   }
   if(ocular){
     sh.uniforms.orbBasis={value:lab.basis[eye]}
     sh.uniforms.lidState=lab.morphs.opening[eye]
     sh.uniforms.orbSide={value:eye===0?-1:1}
     sh.uniforms.pupilDilation=lab.pupil
   }
   const transfer=`
      varying vec3 scanPoint;
      ${filament?'varying vec2 filament;':''}
      ${skin||ocular?'uniform vec3 portraitKey,portraitEdge; varying vec3 stageKey,stageEdge;':''}
      ${skin?'varying vec3 scanTint;':ocular?'varying vec3 viewInOrb;':''}
   `
   sh.vertexShader=transfer+(skin?'attribute vec3 _tint;\n':'')+sh.vertexShader.replace('#include <project_vertex>',`
      scanPoint=position;
      ${filament?`
       const int fibrePts=${k==='VelvetLash'?7:5};
       int fibre=gl_VertexID/(3*fibrePts);
       filament=vec2(float((gl_VertexID/3)%fibrePts)/float(fibrePts-1),fract(float(fibre)*.618034));
      `:''}
      ${skin?'scanTint=_tint;':ocular?'viewInOrb=transpose(mat3(modelViewMatrix))*(-vec3(modelViewMatrix*vec4(position,1.)));':''}
      ${skin||ocular?`
       stageKey=normalize(mat3(viewMatrix)*portraitKey);
       stageEdge=normalize(mat3(viewMatrix)*portraitEdge);
      `:''}
      #include <project_vertex>`)
   driveFaceMesh(sh,lab.morphs,dict)
   sh.fragmentShader=transfer+`
      uniform vec3 keyTint,edgeTint;
      uniform int epoch;
      ${ocular?'uniform mat3 orbBasis; uniform float orbSide,pupilDilation; uniform vec4 lidState;':''}
      ${skin?'uniform vec4 fcEmotion,fcMuscles,fcDelta,fcPose;':''}
      float spot(vec2 x,vec2 o,vec2 sigma){vec2 p=(x-o)/sigma;return exp(-dot(p,p));}
   `+sh.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 V=normalize(vViewPosition);
     vec3 key=normalize(mat3(viewMatrix)*vec3(-.16,.73,.84));
     vec3 rim=normalize(mat3(viewMatrix)*vec3(1.,.52,-.36));
     float lift=clamp((dot(normal,key)+.51)/1.51,0.,1.);
     float facing=clamp(dot(normal,V),0.,1.);
     vec3 base=diffuseColor.rgb;
     ${skin?skinShade:ocular?cornea+(k==='Iris'?pigment:sclera):k==='Cornea'?`
      outgoingLight=vec3(.121,.15,.174)*(.58+.42*lift);
      diffuseColor.a=.013+.082*pow(1.-facing,3.2);
     `:k==='WetEdge'?`
      vec2 localMM=vec2(abs(scanPoint.x),scanPoint.y)*1000.;
      float bulb=spot(localMM,vec2(21.39,1628.85),vec2(1.92,1.16));
      float lightMoist=spot(localMM,vec2(21.74,1628.35),vec2(.79,.26));
      float nearWhite=smoothstep(22.16,24.54,localMM.x);
      vec3 caruncle=base*vec3(.66,.59,.55)*(.391+.28*lift+.29*bulb);
      outgoingLight=mix(caruncle,vec3(.164,.092,.071),nearWhite);
      outgoingLight+=vec3(.079,.062,.059)*lightMoist;
      outgoingLight+=vec3(.115)*pow(max(0.,dot(normal,normalize(V+vec3(-.25,.48,.97)))),103.);
     `:k==='Tearline'?`
      outgoingLight=base*.57+vec3(.53,.47,.44)*pow(max(0.,dot(normal,normalize(V+vec3(-.22,.74,1.)))),14.);
     `:`
      outgoingLight=base*(.39+.36*lift)+.094*outgoingLight;
      ${filament?`
       float tip=smoothstep(.31,.96,filament.x);
       float fibreLight=pow(max(0.,dot(normal,normalize(V+vec3(-.42,.68,.33)))),12.);
       outgoingLight*=.685+.426*filament.y+.197*tip;
       outgoingLight+=vec3(.041,.022,.015)*(tip+.27*fibreLight);
       ${k==='VelvetBrow'?'outgoingLight+=vec3(.041,.022,.011)*(1.-smoothstep(.012,.021,abs(scanPoint.x)));':
         'outgoingLight+=vec3(.052,.028,.017)*(1.-smoothstep(1.625,1.629,scanPoint.y));'}
      `:''}
     `}
     ${colorGrade(i)}
     #include <opaque_fragment>`)
 }
 return m
}
const smooth=T.MathUtils.smoothstep
const eyeMid=new T.Vector3(0,1.63011,.046757).sub(BIND.head)
export async function visage(i:number,studioPalette=i){
 const [model,reel]=await Promise.all([loadModel('portrait.glb'),loadFace5()])
 const tape=new FacialScore(reel,i),performance=new FaceAct(tape)
 const root=new T.Group(),pivot=new T.Group()
 root.add(pivot);pivot.name='Atlanto-occipital';pivot.position.copy(BIND.head)
 model.position.copy(BIND.head).negate();pivot.add(model)
 const lab:Lab={basis:[new T.Matrix3(),new T.Matrix3()],pupil:{value:0},morphs:new FaceMorphs(),
    stageKey:new T.Vector3(-.62,.68,.85),stageEdge:new T.Vector3(.91,.62,-.41)}
 const eyes=['EyeL','EyeR'].map(n=>model.getObjectByName(n)!)
 const shapes:{mix:number[],keys:[string,number][]}[]=[]
 const values=performance.values
 model.traverse(obj=>{
   const o=obj as T.Mesh
   if(!o.isMesh)return
   const mat=o.material as T.MeshStandardMaterial
   o.material=portraitSurface(mat.clone(),studioPalette,lab,o.parent===eyes[1]?1:0,o.morphTargetDictionary)
   if(mat.name==='Cornea')o.renderOrder=1
   if(o.morphTargetDictionary)shapes.push({mix:o.morphTargetInfluences!,keys:Object.entries(o.morphTargetDictionary)})
 })
 const viewer=new T.Vector3(),origin=new T.Vector3(),direction=new T.Vector3(),attention=new T.Vector3()
 const base=new T.Quaternion(),inverse=new T.Quaternion(),q=new T.Quaternion(),turn=new T.Quaternion()
 const euler=new T.Euler(0,0,0,'YXZ'),mat=new T.Matrix4()
 const pitches=[0,0]
 let last=Number.NaN,focus=1
 function update(t:number,cam:T.Camera,pose?:BodyPose){
   const dt=t-last
   const reset=!Number.isFinite(dt)||dt<0||dt>.38
   last=t
   if(pose){
     base.setFromRotationMatrix(pose.skin[4]).normalize()
     pivot.position.copy(pose.p.head)
   }else{
     base.identity();pivot.position.copy(BIND.head)
   }
   root.worldToLocal(cam.getWorldPosition(viewer))
   lab.stageKey.set(-.71,.633,.74).transformDirection(root.matrixWorld)
   lab.stageEdge.set(.91,.62,-.41).transformDirection(root.matrixWorld)
   origin.copy(eyeMid).applyQuaternion(base).add(pivot.position)
   inverse.copy(base).invert()
   viewer.sub(origin).applyQuaternion(inverse)
   const distance=max(.18,viewer.length())
   const toViewer=atan2(viewer.x,viewer.z)
   const available=1-smooth(abs(toViewer),1.02,1.69)
   const desired=clamp(pose?.attention??1,0,1)*available
   focus=reset?desired:focus+(desired-focus)*(1-exp(-dt*14))
   let reach=2.8
   if(pose){
    direction.copy(pose.gaze).sub(origin).applyQuaternion(inverse)
    reach=max(.38,direction.length())
    if(direction.lengthSq()<.001)direction.set(0,-.36,.78)
   }else direction.set(-.027,-.025,1)
   direction.normalize()
   attention.copy(viewer).multiplyScalar(1/distance)
   direction.lerp(attention,focus)
   const yaw=atan2(direction.x,direction.z)
   const pitch=atan2(direction.y,hypot(direction.x,direction.z))
   const affect=clamp(pose?.affect??(.35+.19*sin(t*.84+i)),-1,1)
   const targetRange=(1.-focus)*reach+focus*distance
   performance.play(t,pose?.phase,focus,affect,targetRange,yaw,pitch,!!pose)
   q.setFromEuler(euler.set(performance.headX,performance.headY,performance.tilt,'YXZ'))
   turn.slerp(q,reset?1:1-exp(-dt*8.2))
   pivot.quaternion.copy(base).multiply(turn).normalize()
   // Recalculate the optical axis after the head has turned. Convergence
   // depends on actual distance and remains independent of the face mesh.
   direction.normalize().multiplyScalar(targetRange)
   direction.add(eyeMid).applyQuaternion(inverse.copy(turn).invert()).sub(eyeMid)
   const residual=atan2(direction.x,direction.z)
   for(let j=0;j<2;j++){
    const eye=eyes[j]
    const x=direction.x-eye.position.x
    const elevation=atan2(direction.y,hypot(x,direction.z))
    const convergence=clamp(atan2(x,direction.z)-residual,-.117,.117)
    const eyeYaw=clamp((1-tape.live)*clamp(residual,-.395,.395)+performance.yaw[j],-.442,.442)+convergence
    pitches[j]=clamp(-(1-tape.live)*elevation+performance.pitch[j],-.298,.383)
    q.setFromEuler(euler.set(pitches[j],eyeYaw,performance.roll[j],'YXZ'))
    const gain=33+23*smooth(1-abs(eye.quaternion.dot(q)),.00005,.0028)
    eye.quaternion.slerp(q,reset?1:1-exp(-dt*gain))
    lab.basis[j].setFromMatrix4(mat.makeRotationFromQuaternion(eye.quaternion))
   }
   performance.close(pitches[0],pitches[1])
   lab.morphs.set(values)
   lab.pupil.value+=(performance.pupil-lab.pupil.value)*(reset?1:1-exp(-dt*3.6))
   for(const {mix,keys} of shapes)for(const [key,n] of keys)mix[n]=values[key]??0
 }
 const state=()=>({pivot:pivot.position.toArray(),q:pivot.quaternion.toArray(),
     eyes:eyes.map(e=>e.quaternion.toArray()),morphs:{...values}})
 root.userData.faceState=state
 root.userData.resetFace=()=>{last=Number.NaN}
 root.userData.faceReport=()=>({...tape.report(),focus,pupil:lab.pupil.value})
 return {root,pivot,update,state}
}
