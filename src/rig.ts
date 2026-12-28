import * as T from 'three'

// Right-handed painter coordinates, metres, ground y=0. Anatomical left = +X
// for a performer facing +Z. Blender maps (x,y,z) here to (x,-z,y).
export const BONE_NAMES = [
  'hips','spine','chest','neck','head',
  'leftClavicle','leftArm','leftForearm','leftHand',
  'rightClavicle','rightArm','rightForearm','rightHand',
  'leftThigh','leftShin','leftFoot','rightThigh','rightShin','rightFoot'
] as const
export type BoneName=typeof BONE_NAMES[number]
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
export const BIND={
  hips:v(0,.920,0),spine:v(0,1.106,0),chest:v(0,1.300,0),neck:v(0,1.421,0),
  head:v(0,1.540,-.015),headTop:v(0,1.742,-.023),
  leftShoulder:v(.174,1.365,0),leftElbow:v(.269,1.099,.004),leftWrist:v(.33,.857,.063),leftHand:v(.345,.775,.086),
  rightShoulder:v(-.174,1.365,0),rightElbow:v(-.269,1.099,.004),rightWrist:v(-.33,.857,.063),rightHand:v(-.345,.775,.086),
  leftHip:v(.088,.920,0),leftKnee:v(.094,.493,.016),leftAnkle:v(.096,.085,-.012),leftToe:v(.096,.029,.158),
  rightHip:v(-.088,.920,0),rightKnee:v(-.094,.493,.016),rightAnkle:v(-.096,.085,-.012),rightToe:v(-.096,.029,.158)
}
export const REST=BIND
export type JointName=keyof typeof BIND
export type Joints=Record<JointName,T.Vector3>
export const JOINT_NAMES=Object.keys(BIND) as JointName[]
export const BONE_INDEX=Object.fromEntries(BONE_NAMES.map((n,i)=>[n,i])) as Record<BoneName,number>
export type BodyPose={
  p:Joints
  skin:T.Matrix4[]
  time:number
  gaze:T.Vector3
  attention:number
  affect:number
  phase:number
  active:number
  clip:string
  leftContact:number
  rightContact:number
}
export function cloneJoints(src:Joints=BIND):Joints{
  const result={} as Joints
  for(const key of JOINT_NAMES)result[key]=src[key].clone()
  return result
}
export function newPose():BodyPose{
 return {p:cloneJoints(),skin:BONE_NAMES.map(()=>new T.Matrix4()),time:0,gaze:v(0,1.63,3),
         attention:.5,affect:0,phase:0,active:0,clip:'bind',leftContact:1,rightContact:1}
}
export const createPose=newPose
export const createBodyPose=newPose
export const BONE_JOINTS:[JointName,JointName][]=[
  ['hips','spine'],['spine','chest'],['chest','neck'],['neck','head'],['head','headTop'],
  ['neck','leftShoulder'],['leftShoulder','leftElbow'],['leftElbow','leftWrist'],['leftWrist','leftHand'],
  ['neck','rightShoulder'],['rightShoulder','rightElbow'],['rightElbow','rightWrist'],['rightWrist','rightHand'],
  ['leftHip','leftKnee'],['leftKnee','leftAnkle'],['leftAnkle','leftToe'],
  ['rightHip','rightKnee'],['rightKnee','rightAnkle'],['rightAnkle','rightToe']
]
export const PARENT=[-1,0,1,2,3, 2,5,6,7, 2,9,10,11, 0,13,14, 0,16,17]

// All matrices are actor-local, expressed as pose * inverse(bind). A normal
// point on either side of a hinge therefore reaches the same pivot exactly.
const origin=new T.Vector3()
export function solveMatrices(out:BodyPose, rotations:T.Quaternion[]){
 const p=out.p
 for(let i=0;i<BONE_NAMES.length;i++){
  const [head,tail]=BONE_JOINTS[i]
  const m=out.skin[i].makeRotationFromQuaternion(rotations[i])
  m.setPosition(origin.copy(BIND[head]).applyQuaternion(rotations[i]).negate().add(p[head]))
  p[tail].copy(BIND[tail]).applyMatrix4(m)
  if(i===0){
   p.leftHip.copy(BIND.leftHip).applyMatrix4(m)
   p.rightHip.copy(BIND.rightHip).applyMatrix4(m)
  }
 }
 return out
}
export const NIB=v(.27990316,.70085249,.25863117)
export const BRUSH=v(.31727978,.74870113,.10628454)
export const PALETTE_NORMAL=v(.98367741,-.17994099,0)
export const PALM_NORMAL=v(-.98367741,-.17994099,0)
export const BRUSH_ROOMS=[0,1,2,5,10]
export const hasBrush=(i:number)=>BRUSH_ROOMS.includes(i)
export const hasPalette=(i:number)=>i===0
