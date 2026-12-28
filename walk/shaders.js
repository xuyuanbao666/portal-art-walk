// Small WebGL 1 shader set so the foyer is interactive before the large
// three.js studio is requested. The cuboid projection anchors floor texture
// to a world position; the distant sky gets its own parallax radius.
export const quad=`
attribute vec2 pos;
varying vec2 screen;
void main(){
 screen=pos;gl_Position=vec4(pos,1.,1.);
}`
export const mask=`
uniform mat4 clip;
attribute vec3 pos;
void main(){gl_Position=clip*vec4(pos,1.); gl_Position.z=0.;}
`
export const plain=`precision mediump float;void main(){gl_FragColor=vec4(0.);}`
export const environment=`
precision highp float;
uniform sampler2D picture,previous;
uniform vec3 forward,across,up,origin;
uniform vec4 hall;
uniform vec4 plane;

uniform vec3 tone;
uniform vec3 figure;
uniform float id,seconds,ratio;
varying vec2 screen;
vec2 panel(vec3 p){
 vec3 a=abs(p);
 vec2 cell,uv;
 float width=1.;
 if(a.z>=max(a.x,a.y)){
   uv=vec2(p.z<0.?p.x:-p.x,-p.y)/max(.001,a.z);
   if(p.z<0.){cell=vec2(0.);width=2.;}
   else cell=vec2(2.,1.);
 }else if(a.x>a.y){
   uv=vec2(p.x>0.?p.z:-p.z,-p.y)/a.x;
   cell=p.x>0.?vec2(2.,0.):vec2(2.,2.);
 }else{
   uv=vec2(p.x,p.y>0.?-p.z:p.z)/a.y;
   cell=p.y>0.?vec2(0.,2.):vec2(1.,2.);
 }
 return (cell+width*(.5+.487329*uv))/3.;
}
float shade(vec2 a){return exp(-dot(a,a));}
void main(){
 vec3 rd=normalize(forward+across*screen.x+up*screen.y);
 // The room capture is taken near the entrance. Limit the disparity of
 // distant scenery without applying that constraint to actors or portals.
 vec3 parallax=origin-vec3(hall.w,0.,3.07);
 parallax*=inversesqrt(1.+dot(parallax,parallax)*.49);
 parallax.x*=.50;
 parallax.z*=.66;
 vec3 side=mix(vec3(-hall.x,-1.62,-hall.z),vec3(hall.x,hall.y,hall.z),step(0.,rd));
 vec3 dist=(side-parallax)/(rd+vec3(.000001));
 float range=min(dist.x,dist.z);
 float bound=min(range,dist.y);
 // Smooth the floor/wall corner, retaining an orthogonal horizon.
 float softness=.17;
 float h=max(0.,1.-abs(range-dist.y)*softness);
 bound-=h*h*.25/softness;
 vec3 at=parallax+rd*max(bound,.001);
 vec2 uv=panel(at);
 vec3 color=texture2D(picture,uv).rgb;
 if(ratio<.9999)color=mix(texture2D(previous,uv).rgb,color,ratio);
 float fog=clamp(rd.y+.14,0.,1.);
 if(rd.y<-.0001){
   float ground=-1.62/rd.y;
   vec3 hit=origin+rd*ground;
   float floorMask=1.-smoothstep(range-.42,range+1.,ground);
   vec2 xy=hit.xz;
   vec2 gate=xy-plane.xy;
   vec2 door=abs(gate);
   float wide=plane.z;
   vec2 edge=vec2((door.x-wide-.17)*2.,door.y*3.1);
   float foot=shade(edge)*.46+.23*shade(edge*.46);
   float shadow=shade((xy-figure.xy)*vec2(1.78,2.75));
   float shadeLong=shade((xy-figure.xy-vec2(.23,-.22))*vec2(1.29,1.76));
   float shadeMark=shade((xy-figure.xy-vec2(.045,.02))*vec2(3.36,5.3));
   float contact=foot+(.38*shadow+.21*shadeLong+.30*shadeMark)*figure.z;
   color*=1.-floorMask*min(.79,contact);
   if(door.y<5.4&&door.x<3.2){
     float stain=exp(-.5*door.y)*(1.-smoothstep(wide-.27,wide+.58,door.x));
     float reflection=sin(xy.x*5.4+.79*cos(13.*xy.y+seconds*.7));
     color+=floorMask*tone*stain*(.225+.058*reflection)*(1.-color);
     color+=floorMask*vec3(.22,.155,.063)*exp(-11.*abs(edge.x)-1.15*door.y);
   }
   if(id==2.||id==10.){
     float water=sin(xy.x*16.+xy.y*47.+seconds*2.56+sin(xy.y*23.+xy.x*20.-2.21*seconds)*1.8);
     float ripples=sin(xy.y*23.+seconds+sin(xy.x*9.8+seconds));
     color+=floorMask*mix(vec3(.95,1.,.86),tone,.45)*(.016*(water+ripples)+.071*pow(max(0.,water*ripples),5.));
   }
 }
 if(id==1.||id==10.)color+=tone*(.024+.027*sin(3.1*seconds+at.x*1.7+at.y))*(.12+.88*fog)*color;
 if(id==4.)color*=1.+.016*sin(seconds*5.7+at.y*1.6)+.007*cos(seconds*13.3+at.x);
 vec2 vignette=screen*screen;
 color*=1.-.105*dot(vignette,vignette);
 gl_FragColor=vec4(color,1.);
}`
export const metalV=`
attribute vec3 pos,n;
attribute float kind;
uniform mat4 clip;
varying vec3 point,normal;
varying float material;
void main(){
 point=pos;normal=n;material=kind;
 gl_Position=clip*vec4(pos,1.);
}`
export const metalF=`
precision highp float;
uniform vec3 eye,gold,shadowColor,lamp;
uniform float style,seconds;
varying vec3 point,normal;
varying float material;
void main(){
 vec3 V=normalize(eye-point),N=normalize(normal);
 if(dot(V,N)<0.)N=-N;
 vec3 S=normalize(vec3(-.64,.91,.42));
 float diff=dot(S,N)*.27+.79;
 vec3 R=reflect(-V,N);
 float beam=dot(R,normalize(vec3(.67,.66,.49)));
 float shine=pow(max(0.,dot(N,normalize(V+S))),27.);
 float silk=.37+.27*sin(R.y*8.+R.x*4.)+.24*sin(R.x*11.-5.*R.y);
 vec3 base=gold;
 float g=.028*sin(75.*point.y+sin(point.x*22.))+.011*sin(159.*point.x+13.*cos(point.y*9.));
 if(material<.5)base=shadowColor*.52;
 else if(material>2.5&&material<3.5)base=shadowColor;
 else if(material>1.5&&material<2.5)base=mix(gold,vec3(1.),.37);
 else if(material>3.5&&material<4.5)base=mix(gold,lamp,.28);
 float metal=material<.5||abs(material-3.)<.49?.22:1.;
 vec3 color=base*(diff+.025+metal*.34*(silk-.25)+g);
 color+=vec3(1.,.98,.89)*metal*(.39*shine+.44*pow(max(0.,beam),26.));
 float height=point.y+.37*point.x;
 float pulse=sin(3.*height-seconds*1.3);
 if(material>4.5)color=lamp*(.74+.31*diff+.11*pulse);
 if(abs(material-2.)<.49){
   color+=lamp*.17;
   color+=vec3(.51,.41,.29)*pow(max(0.,pulse),24.);
 }
 if(style==10.&&abs(material-2.)<.49)color=mix(color,lamp,.64);
 gl_FragColor=vec4(color,1.);
}`
export const pointsV=`
attribute vec4 spark;
uniform mat4 clip;
uniform float t,k,px;
varying float seed,alpha;
void main(){
 seed=spark.w;
 if(k==18.){
   gl_Position=clip*vec4(spark.xyz,1.);
   gl_PointSize=clamp(2.5*spark.w*px/max(.06,gl_Position.w),1.,450.);
   alpha=t;return;
 }
 float h=fract(spark.y+t*(.05+.035*seed));
 vec3 p=vec3(spark.x+.17*sin(11.*seed+3.*h+t*.56),h*3.9+.12,spark.z+.15*sin(t+seed*46.));
 float size=.012+.025*seed*seed;
 if(k==1.){
   p.x=sin(6.28*h+53.*seed)*(.9+2.15*seed);
   p.y=1.94+(1.-h)*sin(6.28*h+53.*seed+1.571)*1.53;
   size=.016+.045*seed;
 }
 if(k==2.||k==5.||k==6.||k==11.){
   p.y=4.8-4.86*h;
   p.x+=sin(h*11.+seed*26.+t*.72)*.35;
   size=.035+.057*seed;
 }
 if(k==10.){
   h=fract(spark.y+t*(.72+seed*.35));p.y=4.-4.*h;
   size=.08+.20*seed;
 }
 if(k==8.){p.y=.51+.53*sin(t*.27+seed*6.28);p.x+=.6*sin(t*.54+seed*93.);}
 if(k==7.||k==9.)size=.018+.077*seed;
 gl_Position=clip*vec4(p,1.);
 gl_PointSize=clamp(size*px/max(.31,gl_Position.w),1.,78.);
 alpha=smoothstep(.02,.19,h)*(1.-smoothstep(.78,.99,h))*smoothstep(.33,1.9,gl_Position.w);
 alpha*=.74+.24*sin(t*1.93+seed*27.);
}`
export const pointsF=`
precision highp float;
uniform float k,t;
uniform vec3 glow;
varying float seed,alpha;
void main(){
 vec2 d=gl_PointCoord*2.-1.;
 vec3 col=glow;
 float s=dot(d,d),a=exp(-4.*s)+.08;
 if(k==18.){
    float r=length(d);
    float l=max(0.,.91-r+.22*dot(d,vec2(-1.)));
    gl_FragColor=vec4(mix(vec3(1.,.44,.063),glow,min(1.,l*1.8)),alpha*(1.-smoothstep(.78,.81,r)+.23*exp(-14.*abs(r-.8))));
    return;
 }
 if(k==10.){
   float x=d.x-.21*d.y;
   a=(1.-smoothstep(.01,.059,abs(x)))*.53*(1.-abs(d.y));
 }else if(k==2.||k==5.||k==6.||k==11.||k==7.||k==9.){
   float w=t*(1.+1.8*seed)+seed*37.;
   vec2 e=mat2(cos(w),sin(w),-sin(w),cos(w))*d;
   e.y*=1.6+sin(w*1.13);
   a=1.-smoothstep(.54,.76,dot(e,e));
   if(k==7.||k==9.)a=1.-smoothstep(.55,.66,abs(e.x)+abs(e.y));
   if(k==5.&&seed<.63)col=vec3(.68,.09,.024);
   else if(seed<.32)col=mix(col,vec3(1.),.82);
   col*=.88+.12*sign(e.y);
 }else if(k==1.){
   float l=length(d);
   a=.76*exp(-3.*s)+.96*exp(-24.*min(abs(d.x),abs(d.y)))*(1.-l);
 }
 if(a*alpha<.016||s>.999)discard;
 gl_FragColor=vec4(col,alpha*a);
}`
