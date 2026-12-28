import {MathUtils} from 'three'
import type {FacialScore} from './face5.ts'

const {clamp,smoothstep:smooth,lerp}=MathUtils
const {abs,min,max,cos,sin,tanh}=Math
const lid=(d:number)=>1-smooth(abs(d),d<0?.012:.014,d<0?.09:.161)
const hold=(t:number,a:number,b:number,width:number)=>smooth(t,a,a+.052)*(1-smooth(t,b,b+width))
const unit=(x:number)=>clamp(x,0,1)
const dilation=[.11,.78,.25,.42,.65,.19,.04,.14,.51,.13,.68,.38]

// Convert the dimensional capture to the compact portrait. 'L' means +X
// throughout the acting layer. The original glTF calls that node EyeR.
export class FaceAct {
 private score:FacialScore
 readonly values:Record<string,number>={}
 readonly roll=[0,0]
 readonly yaw=[0,0]
 readonly pitch=[0,0]
 private readonly wide=[0,0]
 private readonly lids=[0,0]
 headY=0
 headX=0
 tilt=0
 pupil=0
 constructor(score:FacialScore){this.score=score}
 play(t:number,phase:number|undefined,focus:number,affect:number,reach:number,
      yaw:number,pitch:number,body:boolean){
  const score=this.score,i=score.room,w=score.sample(t,phase)
  const a=score.mix,live=score.live,m=this.values
  // Independent control version for A/B inspection. None of its artificial
  // blinks or gaze accents contribute to the normal captured take.
  const loop=((t+i*.23)%8.46+8.46)%8.46
  const blink=max(lid(loop-2.74),lid(loop-5.65),.79*lid(loop-6.013))
  const dart=hold(loop,1.16,1.58,.077)-.63*hold(loop,3.52,3.84,.067)
  const glance=hold(loop,5.55,6.34,.094)
  const controlTilt=(.018+.019*focus)*sin(.65*t+.27*i)+.009*sin(1.67*t+i)-.031*glance
  const controlBias=-.044*dart+.085*glance+.0038*sin(9.91*t+i)+.0021*cos(13.17*t+i*.12)
  const controlDrop=.021*dart+.047*glance+.0026*cos(7.31*t+i*.43)
  const controlWarmth=unit(.25+.49*affect+.146*focus+.057*sin(.77*t+i))
  const controlSquint=clamp(.036+.096*controlWarmth+.049*glance+.029*max(0,-affect),0,.22)
  const headYaw=clamp(yaw*.54,body?-.346:-.504,body?.346:.504)
  const headPitch=-clamp(pitch*.48,-.191,.17)
  // Preserve the recorded body pivot. Only the small residual motion of the
  // face capture belongs on the base of the skull, not its camera rest angle.
  this.headY=lerp(headYaw+lerp(.016*sin(t*.93+i)-.029*glance,.052*tanh(4.7*w.turn),a),score.local.turn,live)
  this.headX=lerp(headPitch+lerp(.012*cos(t*1.13+i)+.016*glance,.041*tanh(4.3*w.nod),a),score.local.nod,live)
  this.tilt=lerp(lerp(controlTilt,.069*tanh(5.6*w.tilt),a),score.local.tilt,live)

  const frown=.5*(w.frownL+w.frownR),smile=.5*(w.smileL+w.smileR)
  const cheek=.5*(w.cheekL+w.cheekR),nose=.5*(w.noseL+w.noseR)
  // Small asymmetric pulls stay visible at the corners without exaggerating
  // the source signers' mouthings into spoken dialogue.
  const neutral=lerp(.135+.341*affect+.136*focus,.072,live)
  const bright=unit(neutral+(.60+.24*live)*smile+.14*cheek-.16*frown-.06*w.knit)
  const pull=.44*(w.smileL-w.smileR)-.16*(w.frownL-w.frownR)+.29*(w.dimpleL-w.dimpleR)+.18*w.skew
  const asymmetric=clamp(pull,-min(.24,bright,1-bright),min(.24,bright,1-bright))
  m.Warmth=lerp(controlWarmth,bright,a)
  m.WarmthDelta=a*asymmetric
  m.Thought=lerp(.017+.066*max(0,-affect)+.016*sin(.81*t+.29*i),
   clamp(.012+.103*frown+.077*w.shrug+.31*max(0,-w.skew)+.041*nose,0,.245),a)
  m.Breath=lerp(clamp(.16+.205*sin(1.75*t+i)+.28*(1-controlWarmth),0,.79),
   unit((.115+.204*(1-bright))*(1-live)+(.75+.6*live)*w.jaw-.15*w.press),a)
  m.LipPress=a*unit(1.34*w.press+.16*w.shrug+.095*frown)
  m.LipRound=a*unit((.65+.52*live)*w.round+.12*w.jaw-.13*smile)

  // The sculpt's wide-open neutral has a larger aperture than a relaxed
  // face. A small resting drop keeps the upper lid on the iris. Release it
  // for eye-widening and remove the offset entirely for a live performance.
  const resting=(.037+.032*bright)*(1-live)
  const left=lerp(blink,lerp(resting*(1-w.wideL),1,w.blinkL),a)
  const right=lerp(blink,lerp(resting*(1-w.wideR),1,w.blinkR),a)
  this.lids[0]=right;this.lids[1]=left
  m.Blink=.5*(left+right);m.BlinkDelta=.5*(left-right)
  const browLift=.145*w.inner+.02*(1-live)
  const variation=.068*(w.squintR-w.squintL)+.11*(w.cheekR-w.cheekL)
  m.BrowL=lerp(.047+.084*glance+.021*sin(t*1.41+i)+.062*max(0,-affect),
    unit((browLift+(.197+.15*live)*w.browL+variation)*(1-.52*left)),a)
  m.BrowR=lerp(.04+.067*max(0,cos(t*.79+i))+.051*max(0,affect),
    unit((.953*browLift+(.172+.15*live)*w.browR-variation)*(1-.52*right)),a)
  m.BrowKnit=a*unit((.587+.25*live)*w.knit+.15*nose)
  const strength=.222+.108*live
  const squintL=(1-left)*lerp(controlSquint,.019+strength*w.squintL+.146*w.cheekL+.026*bright,a)
  const squintR=(1-right)*lerp(controlSquint,.019+strength*w.squintR+.146*w.cheekR+.026*bright,a)
  m.Squint=.5*(squintL+squintR);m.SquintDelta=.5*(squintL-squintR)
  this.wide[0]=a*w.wideR;this.wide[1]=a*w.wideL
  // Hold intentional eye contact when the viewer is the focus. Away from
  // that fixation let the measured inter-saccade plateaux read more broadly.
  const travel=.76-.698*focus
  for(let j=0;j<2;j++){
   const horizontal=j===0?w.eyeYawR:w.eyeYawL
   const vertical=j===0?w.eyeDownR:w.eyeDownL
   const torsion=j===0?w.eyeRollR:w.eyeRollL
   this.yaw[j]=lerp(lerp(controlBias,.206*tanh(horizontal/.206)*travel,a),score.local.eyeYawL,live)
   this.pitch[j]=lerp(lerp(controlDrop,.17*tanh(vertical/.17)*travel,a),score.local.eyeDownL,live)+.042*m.Blink
   this.roll[j]=-.09*this.tilt+.32*a*torsion
  }
  // The source does not measure pupil diameter. This response is authored
  // for the brightness of each room, focus distance and lid aperture.
  this.pupil=clamp(dilation[i]+.158*(1-focus)+.113*(w.wideL+w.wideR)*a
   -.33*(1-smooth(reach,.31,1.26))-.071*m.Squint,-.35,1.1)
 }
 close(pitchR:number,pitchL:number){
  const m=this.values
  const upR=unit(-pitchR/.25+.263*this.wide[0])*(1-this.lids[0])
  const upL=unit(-pitchL/.25+.263*this.wide[1])*(1-this.lids[1])
  const lowR=unit(pitchR/.35-.139*this.wide[0])*(1-this.lids[0])
  const lowL=unit(pitchL/.35-.139*this.wide[1])*(1-this.lids[1])
  m.LookUp=.5*(upL+upR);m.LookUpDelta=.5*(upL-upR)
  m.LookDown=.5*(lowL+lowR);m.LookDownDelta=.5*(lowL-lowR)
 }
}
