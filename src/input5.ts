export type FacialCapture = Record<string,number>
export type TrackedHands = [Float32Array|null,Float32Array|null]
export type Capture5 = {
  room:number
  face:FacialCapture|null
  faceWeight:number
  turn:[number,number,number]
  hands:TrackedHands
  handWeights:[number,number]
}
// This bus holds only one frame of live or locally replayed performance.
// It is deliberately separate from the bundled performer and her score.
export const live5:Capture5={room:-1,face:null,faceWeight:0,turn:[0,0,0],hands:[null,null],handWeights:[0,0]}
export function clearTake5(){
  live5.room=-1;live5.face=null;live5.faceWeight=0
  live5.turn.fill(0);live5.hands.fill(null);live5.handWeights.fill(0)
}
