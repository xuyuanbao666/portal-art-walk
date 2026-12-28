// Mobile portrait: view-dependent skin wrap, profiled satin and strand highlights.
// World-space positions are actor-local. No global lights or canvas access.
export const dyes=[
 [0x124246,0x7e1a24],[0x192f67,0xad6019],[0xede6d2,0x829da7],[0x671727,0x213a39],
 [0x561b3b,0xb77945],[0xded7c5,0x1b2933],[0xbb2736,0x263964],[0xba753e,0x38526c],
 [0xddd7b9,0xa7422f],[0xfa2656,0x1c69d6],[0x14142b,0x433666],[0xf4e8bc,0x3a2232]]
export const edges=[0xffcd8e,0x629dfb,0x8be4d7,0xffbb7d,0xff863e,0xa9cbef,0xffac76,0xb4d5ed,0xff943d,0xff4588,0xff1975,0xffddb3]
export const lights=[0xfff1e2,0xffe1cc,0xfff2ea,0xffe2ca,0xffd3ac,0xfff6ec,0xffefe1,0xffe5d8,0xffdfbc,0xffe6ef,0xc8f5ff,0xfff4e6]
export const dyeIndex=[0,1,0,2,2,3,3,1,1,1,4,1]
const shared=`
VARYING mediump vec3 vN;
VARYING mediump vec3 vP;
VARYING mediump vec4 vTone;
VARYING mediump vec2 vUV;
VARYING mediump vec4 detail;
`
const cloth=`
uniform highp sampler2D weave;
vec4 sampleAt(float i){
  return TEX(weave,(vec2(mod(i,64.),floor(i/64.))+.5)/vec2(64.,15.));
}
vec3 movement(vec2 uv,float band) {
  float columns=band<1.5?24.:12.;
  float offset=band<1.5?0.:(band<2.5?312.:468.);
  vec2 st=vec2(fract(uv.x)*columns,clamp(uv.y,0.,.999999)*12.);
  vec2 f=fract(st);
  float base=offset+columns*floor(st.y);
  float x=base+floor(st.x),z=base+mod(floor(st.x)+1.,columns);
  return mix(mix(sampleAt(x).xyz,sampleAt(z).xyz,f.x),mix(sampleAt(x+columns).xyz,sampleAt(z+columns).xyz,f.x),f.y);
}
void sleeve(inout vec3 p,inout vec3 n,float row,float band){
  float i=624.+3.*(49.*(band-2.)+floor(48.*row+.5));
  vec4 a=sampleAt(i),b=sampleAt(i+1.),c=sampleAt(i+2.);
  p-=vec3(band<2.5?.269:-.269,1.099,.004);
  p=mat3(a.xyz,b.xyz,c.xyz)*p+vec3(a.w,b.w,c.w);
  n=normalize(mat3(cross(b.xyz,c.xyz),cross(c.xyz,a.xyz),cross(a.xyz,b.xyz))*n);
}
`
const v=`
ATTR vec3 P;
ATTR vec3 N;
ATTR vec4 tone;
ATTR vec4 joints;
ATTR vec2 UV;
ATTR vec2 chart;
ATTR vec4 blink;
ATTR vec4 smile;
uniform mat4 clip;
uniform vec4 bone[102];
uniform vec4 look[4];
uniform float direct;
void skin(inout vec3 p,inout vec3 n) {
  ivec3 ids=ivec3(joints.xyz/1024.)*2;
  vec3 levels=joints.xyz-vec3(ids)*512.;
  vec4 ref=bone[ids.x];
  vec4 q=ref*levels.x;
  vec4 d=bone[ids.x+1]*levels.x;
  if(levels.y>0.){
    vec4 y=bone[ids.y];
    float k=dot(ref,y)<0.?-levels.y:levels.y;
    q+=k*y;d+=k*bone[ids.y+1];
    if(levels.z>0.){
      vec4 z=bone[ids.z];
      float g=dot(z,ref)<0.?-levels.z:levels.z;
      q+=g*z;d+=g*bone[ids.z+1];
    }
  }
  float s=2./max(1.,dot(q,q));
  p+=s*(cross(q.xyz,cross(q.xyz,p)+q.w*p+d.xyz)+q.w*d.xyz-d.w*q.xyz);
  n+=s*cross(q.xyz,cross(q.xyz,n)+q.w*n);
}
void expression(inout vec3 p){
  vec3 mm=p*1000.;
  float side=smoothstep(-16.,16.,mm.x);
  float eye=mix(look[0].x,look[0].y,side);
  float x=abs(mm.x);
  float warmth=look[0].z+(side*2.-1.)*look[0].w;
  p+=.0001*(eye*blink.xyz+warmth*smile.xyz);
  float lift=mix(look[1].z,look[1].y,side);
  p.y+=.0001*(look[1].x*blink.w+lift*smile.w)+dot(chart-32768.,look[2].xy)*.000001;
  float front=smoothstep(36.,56.,mm.z);
  vec2 brow=(vec2(x,mm.y)-vec2(17.,1647.))/vec2(15.,10.);
  float knit=front*smoothstep(1635.,1643.,mm.y)*exp(-dot(brow,brow))*look[1].w;
  p+=.001*vec3((1.-2.*side)*1.45,-2.1,.84)*knit;
  float mid=1565.4+.96*exp(-.04*(x-8.)*(x-8.))+1.65*smoothstep(11.,23.,x);
  float dy=mm.y-mid;
  vec2 f=vec2(.05*mm.x,dy/7.8);
  float mouth=.001*front*exp(-dot(f,f));
  float seal=clamp(dy/3.6,-1.,1.);
  p+=mouth*(vec3(.025*mm.x,-1.22*seal,-.74*abs(seal))*look[2].z+
            vec3(-.159*mm.x,.115*dy,2.58)*look[2].w);
}
void main(){
  vec3 n=N;
  vec3 p=P*(1./30000.)+vec3(0.,1.,0.);
  float code=joints.w;
  detail=vec4(chart/65535.,code,p.z);
  if(direct>.5) p=P;
  else {
    if(code==4.)expression(p);
#if CLOTH
    if(code>1.5&&code<3.5)sleeve(p,n,chart.y/65535.,code);
    else skin(p,n);
    if(code>.5&&code<3.5)p+=movement(chart/65535.,code);
#else
    skin(p,n);
#endif
    if(code==5.)p.y=max(p.y,.0008);
  }
  vP=p;vN=n;
  vTone=vec4(tone.rgb/255.,tone.w);
  vUV=UV/2048.;
  gl_Position=clip*vec4(p,1.);
}
`
const f=`
uniform mediump sampler2D fabric;
uniform vec3 eye;
uniform vec3 silk;
uniform vec3 satin;
uniform vec3 rim;
uniform vec3 key;
uniform float opacity;
uniform float scene;
uniform float irisCue;
float lineBand(float d,float radius,float soft){
 return 1.-smoothstep(max(0.,radius-soft),radius+soft,abs(d));
}
float stitch(float a,float b,float u){
 return 1.-smoothstep(.0,.004,abs(abs(u-a)-b));
}
void main(){
  vec3 ray=eye-vP;
  float distanceToEye=length(ray);
  vec3 V=ray/max(.001,distanceToEye);
  vec3 n=normalize(vN);
  if(dot(n,V)<0.)n=-n;
  vec3 L=normalize(vec3(-.646,.887,.755)+V*.096);
  vec3 back=normalize(vec3(.912,.746,-.421));
  vec3 fill=normalize(vec3(.78,.34,.84));
  vec3 h=normalize(V+L);
  float d=dot(n,L);
  float ndv=max(0.,dot(n,V));
  float edge=pow(max(.0,1.-ndv),3.2);
  float f0=max(0.,dot(n,fill));
  float kick=max(0.,dot(n,back));
  float spec=max(dot(n,h),0.);
  float shine=max(dot(n,normalize(fill+V)),0.);
  float mat=floor(vTone.w+.5);
  float panel=floor(detail.z+.5);
  vec3 color=vTone.rgb*vTone.rgb;
  vec3 specColour=vec3(1.,.89,.79);
  vec3 fillLight=vec3(.113,.149,.195);
  float gloss=34.,strength=.065,velvet=.029;
  if(mat<.5){
    // Broad, warm skin response rolls around the unlit cheek.
    if(panel==4.){
       vec3 scan=TEX(fabric,vUV).rgb;
       float gate=smoothstep(.023,.045,detail.w);
       color=mix(color,scan*scan,.871*gate);
    }
    vec3 wrap=vec3(.438,.309,.274);
    vec3 light=(vec3(d)+wrap)/(1.+wrap);
    vec3 diffuse=color*(key*(.225+.847*max(vec3(0.),light))+fillLight*(.362+.89*f0));
    diffuse+=key*vec3(.036,.03,.025)*pow(spec,43.);
    diffuse+=vec3(.023,.022,.024)*pow(shine,41.);
    diffuse+=rim*(.011+.081*edge)*kick;
    color=diffuse+.026*edge;
  }else if(mat<2.5){
    // Geometry, gaze and corneal highlights remain independent of the head.
    float gate=max(0.,dot(n,L)*.5+.5);
    if(mat>1.5){
       float r=length(vUV);
       float t=atan(vUV.y,vUV.x+.0004);
       float spoke=.53+.235*cos(t*20.+r*3.)+.106*sin(t*7.);
       vec3 iris=mix(vec3(.212,.118,.044),vec3(.088,.102,.057),smoothstep(.35,.78,r));
       iris*=.47+.72*spoke;
       iris*=1.-.77*smoothstep(.78,.973,r);
       color=mix(vec3(.004,.003,.006),iris,smoothstep(.338+.086*irisCue,.426+.086*irisCue,r));
    }else color*=.732;
    color*=.49+.76*gate;
    vec3 k=normalize(V+normalize(vec3(-.29,.336,1.)));
    float a=max(0.,dot(n,k));
    color+=vec3(1.6,1.59,1.47)*pow(a,219.)+vec3(.52,.57,.63)*pow(shine,261.);
  }else{
    if(mat<3.5){
       float fibres=.43*TEX(fabric,vUV).a+.57*TEX(fabric,vec2(vUV.x*.119+.016*vUV.y,.83*vUV.y)).a;
       color*=.227+1.21*fibres;
       color+=vec3(.006,.003,.002)*fibres;
       velvet=.046;strength=.055*(.465+fibres);gloss=31.;
       color+=rim*(.006+.042*fibres)*kick*kick;
    }else if(mat<4.5){
       velvet=.083;strength=.044;gloss=16.;
    }else if(mat<5.5){
       color*=.86;specColour=vec3(.997,.807,.446);strength=.86;gloss=82.;velvet=.12;
       color+=vec3(.12,.062,.016)*pow(abs(n.y),4.);
    }else if(mat<6.5){
       strength=.61;gloss=79.;velvet=.123;
    }else if(mat<8.5){
       vec2 tex=TEX(fabric,vUV).rg;
       float layer=mat<7.5?tex.x:tex.y;
       vec3 dye=mat<7.5?silk:satin;
       color*=mix(dye*(.624+.563*layer),vec3(.83,.52,.229),.32*smoothstep(.61,.964,layer));
       float glint=pow(spec,17.);
       color+=key*glint*(mat<7.5?.018:.058)*(1.+.19*layer);
       gloss=mat<7.5?39.:61.;strength=mat<7.5?.072:.115;velvet=.078;
    }else if(mat<9.5){
       gloss=32.;strength=.167;
    }else if(mat<10.5){
       gloss=41.;strength=.149;
    }else if(mat<11.5){
       gloss=53.;strength=.192;
    }else if(mat<12.5){
       color=mix(vec3(.095,.91,1.36),vec3(1.3,.138,.363),step(.65,vTone.r));
       color*=1.22;strength=.49;
    }else if(mat<13.5){
       gloss=27.;strength=.033;
    }else if(mat<14.5){
       gloss=56.;strength=.238;
    }else if(mat<15.5){
       specColour=vec3(.71,.879,1.);strength=.522;gloss=65.;velvet=.137;
    }else strength=.013;
    // Piping is integrated into the same deforming surface. There is no
    // second coplanar shell to clip the compressed folds at the shoulders.
    float u=detail.x,t=detail.y;
    float gold=0.,lightStrip=0.;
    float soft=clamp(.00083*distanceToEye,.0012,.0068);
    if(panel==1.&&(mat==7.||mat==8.)){
       float hem=t-.006*sin(100.531*u);
       float wave=t+.016*abs(sin(50.265*u));
       float hemLine=min(min(abs(hem-.922),abs(hem-.938)),abs(hem-.99));
       float fillet=min(abs(wave-.9),abs(wave-.866));
       float side=abs(u-.5+.045*t),halfWidth=.058+.06*t;
       float border=min(abs(side-halfWidth),abs(side-halfWidth*.913));
       gold=max(lineBand(hemLine,.0024,soft),.72*lineBand(fillet,.001,soft));
       gold=max(gold,.95*lineBand(border,.0014,.53*soft));
       if(scene==10.)lightStrip=lineBand(abs(u-.5)-(.25-.08*t),.0029,.52*soft);
    }else if((panel==2.||panel==3.)&&(mat==7.||mat==15.)){
       float thick=soft*1.44;
       float band=smoothstep(.2708-thick,.2708+thick,t)*(1.-smoothstep(.3125-thick,.3125+thick,t));
       float cuff=smoothstep(.875-thick,.875+thick,t);
       float profile=max(band,cuff);
       float d0=min(abs(t-.2708),abs(t-.3125));
       float d1=min(min(abs(t-.875),abs(t-.896)),min(abs(t-.9792),abs(t-.997)));
       gold=lineBand(min(d0,d1),.0029,thick*.81);
       if(scene==3.||scene==4.){
          profile=max(profile,.78*smoothstep(.06,.09,t)*(1.-smoothstep(.252,.27,t))*
                    lineBand(fract(8.*u)-.5,.071,.044));
          gold=max(gold,.86*lineBand(min(min(abs(t-.2083),abs(t-.2292)),abs(t-.3542)),.00195,thick));
       }
       if(scene==10.&&panel==3.){
          lightStrip=max(gold,lineBand(fract(12.*t+.9999)-.5,.038,thick*10.)*step(.342,t)*(1.-step(.82,t)));
          gold=0.;
       }
       vec3 threading=satin*.64+vec3(.005);
       color=mix(color,threading,profile);
       strength+=profile*.064;
    }else if(panel==6.&&mat==7.){
       float x=abs(u-.5)/max(.65,1.-.28*t);
       float distanceToCord=min(min(abs(x-.06),abs(x-.128)),abs(x-.25));
       gold=.93*lineBand(distanceToCord,.00174,soft*.739);
       gold=max(gold,lineBand(min(abs(t-.961),abs(t-.997)),.0049,soft*1.35));
    }
    if(gold>.001){
      color=mix(color,vec3(.719,.398,.109),gold);
      specColour=mix(specColour,vec3(.987,.813,.421),gold);
      strength=mix(strength,.55,gold);gloss=mix(gloss,67.,gold);
    }
    float diffuse=max(0.,(d+.221)/1.221);
    vec3 lighting=key*(.154+.828*diffuse)+fillLight*(.47+f0*.957);
    if(mat==12.)lighting=vec3(1.);
    color=color*lighting+specColour*strength*(pow(spec,gloss)+.53*pow(shine,gloss*.74));
    color+=rim*kick*(velvet*.347+.186*edge);
    color+=vec3(.659,.81,1.)*edge*velvet;
    color=mix(color,vec3(.048,1.015,1.85),lightStrip);
  }
  if(scene==11.)color=mix(color,vec3(dot(color,vec3(.299,.587,.114)))*vec3(1.067,1.008,.924),.27);
  if(scene==5.)color=mix(color,vec3(dot(color,vec3(.299,.587,.114)))*vec3(1.06,.992,.906),.12);
  if(scene==10.)color+=rim*kick*edge*.105;
  color*=.63+.37*smoothstep(.001,.245,vP.y);
  color=max(vec3(.0),color);
  color=color/(.872+.365*color);
  FRAG=vec4(pow(color,vec3(.467)),opacity);
}
`
export function shaderText(gl2,stream){
 const header=(gl2?'#version 300 es\n':'')+'#define TEX '+(gl2?'texture':'texture2D')+'\n'
 const vs=header+'#define CLOTH '+(stream?1:0)+'\n#define ATTR '+(gl2?'in':'attribute')+'\n#define VARYING '+(gl2?'out':'varying')+'\nprecision highp float;\n'+shared+(stream?cloth:'')+v
 const fs=header+'#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n#define VARYING '+(gl2?'in':'varying')+'\n'+(gl2?'out vec4 imageOut;\n#define FRAG imageOut\n':'#define FRAG gl_FragColor\n')+shared+f
 return [vs,fs]
}
