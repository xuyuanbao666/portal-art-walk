import * as T from 'three'

// The glTF contains one pairwise shape for each lid motion. A signed half-
// difference lets left and right follow separate channels while reusing the
// same nine GPU textures at every LOD. Blender receives ordinary shape keys.
export class FaceMorphs {
 readonly delta={value:new T.Vector4()}
 readonly muscles={value:new T.Vector4()}
 readonly emotion={value:new T.Vector4()}
 readonly pose={value:new T.Vector4()}
 readonly opening=[{value:new T.Vector4()},{value:new T.Vector4()}]
 set(m:Record<string,number>){
  this.delta.value.set(m.BlinkDelta,m.SquintDelta,m.WarmthDelta,m.LookUpDelta)
  this.muscles.value.set(m.LookDownDelta,m.BrowKnit,m.LipPress,m.LipRound)
  this.emotion.value.set(m.Warmth,m.Squint,m.BrowL,m.BrowR)
  this.pose.value.set(m.Blink,m.LookDown,m.LookUp,m.Thought)
  for(let j=0;j<2;j++){
   // Existing node labels refer to the screen, +X is anatomical left.
   const side=j===0?-1:1
   this.opening[j].value.set(m.Blink+side*m.BlinkDelta,m.Squint+side*m.SquintDelta,
     m.LookUp+side*m.LookUpDelta,m.LookDown+side*m.LookDownDelta)
  }
 }
}
const sided:Record<string,string>={
 Blink:'fcDelta.x',Squint:'fcDelta.y',Warmth:'fcDelta.z',
 LookUp:'fcDelta.w',LookDown:'fcMuscles.x'
}

// These masks stay in neutral mesh coordinates. This prevents eyelash roots
// from slipping when the brows pull up or the mouth tightens. Keep in sync
// with atelier/face5/morphs.py, including the per-point signed blend.
const softTissue=`
 vec3 fcMM=position*1000.;
 float fcAx=abs(fcMM.x);
 float fcSide=2.*smoothstep(-16.,16.,fcMM.x)-1.;
 float fcLift=smoothstep(1635.,1643.,fcMM.y);
 float fcCheek=1.-smoothstep(1612.,1623.,fcMM.y);
 float fcFront=smoothstep(36.,56.,fcMM.z);
 vec3 fcDef=vec3(0.),fcNormal=vec3(0.);
`
const brow=`
 vec2 fcB=(vec2(fcAx,fcMM.y)-vec2(17.,1647.))/vec2(15.,10.);
 float fcKnot=fcFront*fcLift*exp(-dot(fcB,fcB))*fcMuscles.y;
 fcDef+=vec3(-1.45*fcSide,-2.1,.8+.24*fcSide)*fcKnot;
 fcNormal.xy+=vec2(.115*fcB.x*fcSide,.164*fcB.y)*fcKnot;
`
const lips=`
 float fcBow=(fcAx-8.)*.2;
 float fcMid=1565.4+.9*exp(-fcBow*fcBow)+1.65*smoothstep(11.,23.,fcAx);
 float fcDY=fcMM.y-fcMid;
 vec2 fcLip=vec2(fcMM.x*.05,fcDY/7.8);
 float fcMouth=fcFront*exp(-dot(fcLip,fcLip));
 float fcSeal=clamp(fcDY/3.6,-1.,1.);
 fcDef+=(vec3(.025*fcMM.x,-1.22*fcSeal,-.74*abs(fcSeal))*fcMuscles.z
        +vec3(-.159*fcMM.x,.115*fcDY,2.58)*fcMuscles.w)*fcMouth;
 fcNormal.xy+=vec2(.1,.2564)*fcLip*fcMouth*(2.58*fcMuscles.w-.74*abs(fcSeal)*fcMuscles.z);
`
type Shader={uniforms:Record<string,T.IUniform>,vertexShader:string}
export function driveFaceMesh(sh:Shader,controls:FaceMorphs,dict?:Record<string,number>){
 if(!dict||dict.Blink===undefined)return
 const skin=dict.Warmth!==undefined
 sh.uniforms.fcDelta=controls.delta
 sh.uniforms.fcMuscles=controls.muscles
 let setup=softTissue+(dict.BrowL!==undefined?brow:'')+(skin?lips:'')
 let normal='',position=''
 for(const [key,i] of Object.entries(dict)){
  const delta=sided[key]?' + fcSide * '+sided[key]:''
  const mask=skin?(key==='BrowL'||key==='BrowR'?' * fcLift':key==='Warmth'||key==='Thought'?' * fcCheek':''):''
  setup+='float fcW'+i+'=(morphTargetInfluences['+i+']'+delta+')'+mask+';\n'
  const term=(mode:number)=>'getMorph(gl_VertexID,'+i+','+mode+').xyz * fcW'+i+';\n'
  normal+='if(fcW'+i+'!=0.)objectNormal += '+term(1)
  position+='if(fcW'+i+'!=0.)transformed += '+term(0)
 }
 sh.vertexShader='uniform vec4 fcDelta,fcMuscles;\n'+sh.vertexShader
  .replace('#include <morphnormal_vertex>',setup+'\n'+normal+'\nobjectNormal+=fcNormal;')
  .replace('#include <morphtarget_vertex>',position+'\ntransformed+=.001*fcDef;')
}
