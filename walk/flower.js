import {colour,TAU,blend} from './space.js'

// Curled petal edges are projected from polar control points. Each visit
// supplies the pigment of the corresponding outer petal.
export function paint(canvas,order,t){
 const p=canvas.getContext('2d'),r=canvas.width/2
 p.setTransform(r,0,0,r,r,r);p.clearRect(-1,-1,2,2)
 p.lineWidth=.0018
 for(let j=0;j<144;j++){
   p.rotate(TAU/144)
   if(j%12===0){
      p.fillStyle=colour[order[j/12]]
      p.beginPath();p.arc(.905,0,.019,0,TAU);p.fill()
   }else{
      p.strokeStyle='#efc88478'
      p.beginPath();p.moveTo(.878,0);p.lineTo(j%3===0?.894:.886,0);p.stroke()
   }
 }
 for(let j=0;j<12;j++){
   p.rotate(TAU/12);p.strokeStyle='#efc88432'
   p.beginPath();p.ellipse(0,0,.85,.585,0,0,TAU);p.stroke()
 }
 for(let j=0;j<57;j++){
   const a=blend((t-.013*j)/.42),size=(.865-.0127*j)*(.04+.96*a),n=order[j%12]
   p.save()
   p.rotate(j*2.39996+.4*a+Math.sin(j*3.27)*.18)
   p.scale(size,size)
   const paint=p.createLinearGradient(0,0,.23,-1)
   paint.addColorStop(0,'#2b0912')
   paint.addColorStop(.55,colour[n]+'dd')
   paint.addColorStop(1,j>35?'#ffcf77e6':colour[order[(j+5)%12]]+'e0')
   p.fillStyle=paint;p.strokeStyle='#ffdc918a'
   p.beginPath();p.moveTo(.04,.04)
   p.bezierCurveTo(-.24,-.31,-.52,-.85,-.19,-.91)
   p.bezierCurveTo(.05,-1.05,.04,-.81,.247,-.855)
   p.bezierCurveTo(.49,-.77,.58,-.41,.04,.04);p.fill();p.stroke()
   p.restore()
 }
 for(let j=0;j<130;j++){
  const a=blend((t-.65)/.35),h=a*.0084*Math.sqrt(j+.6)
  p.rotate(2.39996);p.fillStyle=j%2?'#ffe693':'#e27b33'
  p.beginPath();p.arc(h,0,.0068*a,0,TAU);p.fill()
 }
}
