var Ve=2*Math.PI,Y=t=>(t%12+12)%12,Ne=(t,e=0,o=1)=>Math.min(o,Math.max(e,t)),re=t=>(t=Ne(t),t*t*(3-2*t)),Ue=(t,e,o)=>t+o*(e-t);var Fe=[0,0,2.38,4.62,7.07,9.25,10.94,13.31,15.54,17.88,20.14,22.54],q=t=>Fe[Y(t)]+Math.floor(t/12)*24.8,$=t=>[1,0,0,1,1,1,2,0,1,0,0,1][Y(t)];function pe(t){let e=Y(t);return[Ue(q(t),q(t+1),.662)-[1.46,1.45,1.41,1.46,1.61,1.43,1.47,1.52,1.43,1.51,1.48,1.42][e],0,-(t+.735)*7.8,.46+(q(t)-q(t+1))*.148]}var ne=(t,e)=>t[0]*e[0]+t[1]*e[1]+t[2]*e[2];function ue(t,e){let o=Math.cos(t.yaw),d=Math.sin(t.yaw),n=Math.cos(t.tilt),A=Math.sin(t.tilt),u=[o,0,d],s=[-d*A,n,o*A],i=[d*n,A,-o*n],x=[t.x,t.y,-t.s],m=Math.tan(t.fov*Math.PI/360),w=m*e,k=.011,O=105,B=(O+k)/(O-k),D=-2*O*k/(O-k),F=new Float32Array(16);for(let l=0;l<3;l++)F[4*l]=u[l]/w,F[4*l+1]=s[l]/m,F[4*l+2]=i[l]*B,F[4*l+3]=i[l];return F[12]=-ne(u,x)/w,F[13]=-ne(s,x)/m,F[14]=D-B*ne(i,x),F[15]=-ne(i,x),{mat:F,p:x,right:u,up:s,fwd:i,w,h:m,v:t}}function ee(t,e,o,d,n=0,A=1){let u=t.mat,s=new Float32Array(16),i=Math.sin(n),x=Math.cos(n);for(let m=0;m<4;m++)s[m]=(x*u[m]-i*u[8+m])*A,s[m+4]=u[m+4]*A,s[m+8]=(i*u[m]+x*u[8+m])*A,s[m+12]=u[m]*e+u[m+4]*o+u[m+8]*d+u[m+12];return s}function me(t,e,o,d){let n=t[3]*e+t[7]*o+t[11]*d+t[15];return[(t[0]*e+t[4]*o+t[8]*d+t[12])/n,(t[1]*e+t[5]*o+t[9]*d+t[13])/n,n]}function ce(t,e,o,d,n,A){let u=31;for(let s=0;s<4;s++){let i=e+(s&1?n:-n),x=o+(s&2?A:-A),m=t[0]*i+t[4]*x+t[8]*d+t[12],w=t[1]*i+t[5]*x+t[9]*d+t[13],k=t[3]*i+t[7]*x+t[11]*d+t[15];if(u&=(m<-k?1:0)|(m>k?2:0)|(w<-k?4:0)|(w>k?8:0)|(k<0?16:0),!u)return!0}return!1}function le(t){let e=[],o=[],d=[],n=t===2,A=t===1,u=n?1.9:A?2.5:3.9,s=n?2:1.4,i=Math.sin,x=Math.cos,m=Math.PI,w=(f,a,p,c,E,R,r)=>(e.push(f,a,p,c,E,R,r),e.length/7-1),k=(f,a,p)=>o.push(f,a,a+p,f,a+p,f+p),O=(f,a)=>[a*x(f),u+a*i(f)],B=[];if(n||B.push([-s,0],[s,0],[s,u]),n||A){let f=n?112:64;for(let a=0;a<=f;a++)B.push(O(a*m*(n?2:1)/f,s))}else B.push([-s,u]);for(let f=0;f<B.length;f++){let a=B[f],p=B[(f+1)%B.length];d.push(0,1.89,0,a[0],a[1],0,p[0],p[1],0)}let D=[[0,-.107,2],[0,.107,2],[.018,.137,1],[.044,.137,2],[.056,.102,1],[.076,.099,0],[.09,.146,2],[.12,.146,1],[.135,.118,1],[.226,.118,3],[.241,.152,1],[.262,.153,2],[.281,.123,1],[.299,.123,0],[.337,.155,1],[.364,.155,2],[.388,.122,1],[.388,-.122,0]],F=(f,a,p,c)=>{if(f===0)return[c*(s+p),a*(u+(A?0:p)),c,0];if(f===1)return[(2*a-1)*(s+p),u+p,0,1];let E=a*m*(n?2:1);return[(s+p)*x(E),u+(s+p)*i(E),x(E),i(E)]};function l(f,a){let p=f===2?n?120:72:1;for(let c=0;c<D.length-1;c++){let[E,R]=D[c],[r,h,M]=D[c+1],S=Math.hypot(E-r,h-R),y=(R-h)/S,V=(r-E)/S;for(let H of[-1,1])if(!(E===r&&H===-1))for(let _=0;_<=p;_++){let[I,C,K,G]=F(f,_/p,E,a),[b,P]=F(f,_/p,r,a),N=w(I,C,R*H,y*K,y*G,V*H,M);w(b,P,h*H,y*K,y*G,V*H,M),_&&k(N-2,N,1)}}}n||(l(0,-1),l(0,1)),l(n||A?2:1,1);function X(f,a,p,c,E,R,r,h,M=4){let S=x(r),y=i(r),V=(_,I,C)=>[f+S*_-y*I,a+y*_+S*I,p+C],H=(_,I,C,K)=>{let G=I[0]-_[0],b=I[1]-_[1],P=I[2]-_[2],N=C[0]-_[0],z=C[1]-_[1],U=C[2]-_[2],L=b*U-P*z,T=P*N-G*U,W=G*z-b*N,j=1/(Math.hypot(L,T,W)||1);for(let Q of[_,I,C])o.push(w(...Q,L*j,T*j,W*j,K))};for(let _=0;_<M;_++){let I=_*2*m/M,C=(_+1)*2*m/M,K=V(c*x(I),E*i(I),0),G=V(c*x(C),E*i(C),0);H(K,G,V(0,.14*E,R),h),H(G,K,V(0,.14*E,-R),h)}}function v(f,a,p,c,E,R,r){for(let h=0;h<3;h++)for(let M of[-1,1]){let S=[0,0,0],y=[f,a,p],V=[c/2,E/2,R/2];S[h]=M;for(let H=0;H<4;H++){let _=y.map((C,K)=>C+V[K]*(K===h?M:K===(h+1)%3?H&1?1:-1:H&2?1:-1)),I=w(..._,...S,r);H===3&&k(I-3,I-1,1)}}}for(let f of[-1,1]){let a=f*(n?.97:s+.198);for(let[p,c,E,R,r]of[[.066,.65,.132,.536,0],[.146,.62,.048,.51,1],[.221,.52,.11,.438,3],[.281,.58,.024,.488,2],[.329,.47,.082,.396,1]])v(a,p+(n?.045:0),0,c,E,R,r);if(!n)for(let p of[.419,u-.196,u-.111,u-.03])v(a,p,0,.444,.072,.35,1),v(a,p+.044,0,.468,.018,.388,2)}v(0,.009,0,n?1.43:2.789,.018,.24,1);for(let f of[-1,1])for(let a of n?[2]:[0,A?2:1]){let p=a===2?n?104:49:a===0?A?16:28:26;for(let c=0;c<p;c++){let E=(c+.5)/p,[R,r,h,M]=F(a,E,.18,f),S=a===2?Math.atan2(M,h):a===1?m/2:0;if(!(r<.29))for(let y of a===0?[-1,1]:[f])X(R,r,.122*y,.033,.048,.019,S,c%4===0?5:4),c%4===0&&X(R,r,.142*y,.019,.02,.013,S,2,6)}}for(let f of[-1,1]){let a=u+(n||A?s:0)+.203;for(let p=0;p<20;p++){let c=p*m/10;X(.207*x(c),a+.207*i(c),f*.178,.029,p%2?.072:.116,.046,c+m/2,1)}X(0,a,f*.174,.192,.192,.091,0,1,20),X(0,a,f*.211,.159,.159,.073,0,3,16),X(0,a,f*.251,.094,.094,.069,0,5,12);for(let p of[-1,1])for(let c=0;c<10;c++){let E=c/9,R=.378+.73*E,r=.09*i(E*m);X(R*p,a+r-(A||n?R*R*.34:0),.134*f,.035,.115-.064*E,.034,-p*.9,4)}if(!n&&!A)for(let p of[-1,1]){let c=p*(s+.195);v(c,u+.19,.139*f,.291,.291,.052,1),X(c,u+.19,.204*f,.164,.164,.079,0,3),X(c,u+.19,.238*f,.103,.103,.07,0,5)}}return{vertices:new Float32Array(e),indices:new Uint16Array(o),opening:new Float32Array(d)}}var he=`
attribute vec2 pos;
varying vec2 screen;
void main(){
 screen=pos;gl_Position=vec4(pos,1.,1.);
}`,xe=`
uniform mat4 clip;
attribute vec3 pos;
void main(){gl_Position=clip*vec4(pos,1.); gl_Position.z=0.;}
`,ve="precision mediump float;void main(){gl_FragColor=vec4(0.);}",Ee=`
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
}`,be=`
attribute vec3 pos,n;
attribute float kind;
uniform mat4 clip;
varying vec3 point,normal;
varying float material;
void main(){
 point=pos;normal=n;material=kind;
 gl_Position=clip*vec4(pos,1.);
}`,we=`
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
}`,ye=`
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
}`,Te=`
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
}`;var ae=t=>[(t>>16)/255,(t>>8&255)/255,(t&255)/255],Be=[12946773,14129991,14398049,14065754,15775838,8413251,14566695,14853698,14858076,16764729,3561076,12944963].map(ae),De=[5647391,6961174,3821633,7026985,7214866,3352863,5576729,3221285,7158305,4202040,1248818,4535861].map(ae),Ae=[16770986,16769160,14942190,16770484,16765808,16373924,16759150,16633993,16774333,16730265,7405559,16768929].map(ae),_e=[16767880,16769929,16758488,16767656,16757304,14107427,16757169,16027703,16768125,16769335,7203327,16643300].map(ae),ze=[[7.9,8.7,14],[17,20,29],[15,16,27],[12,17,24],[6.6,6.8,17],[21,24,36],[18,24,36],[11,14,19],[26,32,42],[8.8,11,19],[8.2,14,17],[10,12,18]],Oe=[-1,-1,3,-1,-1,3];async function ie(t,e,o){let d=t.getExtension("KHR_parallel_shader_compile"),n=t.createProgram();for(let[s,i]of[[t.VERTEX_SHADER,e],[t.FRAGMENT_SHADER,o]]){let x=t.createShader(s);t.shaderSource(x,i),t.compileShader(x),t.attachShader(n,x),t.deleteShader(x)}t.bindAttribLocation(n,0,"pos"),t.linkProgram(n);let A={id:n,use(){t.useProgram(n)}};if(d){let s=performance.now()+8e3;for(;!t.getProgramParameter(n,d.COMPLETION_STATUS_KHR)&&!t.isContextLost()&&performance.now()<s;)await new Promise(i=>setTimeout(i,7))}if(!t.getProgramParameter(n,t.LINK_STATUS))throw Error(t.getProgramInfoLog(n)||"Shader link");let u=t.getProgramParameter(n,t.ACTIVE_UNIFORMS);for(let s=0;s<u;s++){let i=t.getActiveUniform(n,s).name;A[i]=t.getUniformLocation(n,i)}return A}function oe(t,e,o=t.ARRAY_BUFFER){let d=t.createBuffer();return t.bindBuffer(o,d),t.bufferData(o,e,t.STATIC_DRAW),d}function te(t,e,o,d=0,n=0){t.enableVertexAttribArray(e),t.vertexAttribPointer(e,o,t.FLOAT,!1,d*4,n*4)}function Ke(){let t=31413,e=()=>((t=Math.imul(t,1664525)+1013904223)>>>0)/4294967296,o=[];for(let d=0;d<308;d++)o.push((e()*2-1)*4.35,e(),(e()*2-1)*3.79,e());return new Float32Array(o)}function Xe(t,e,o,d,n){let A=1,u=-1,s=1,i=-1,x=$(d)===2?3.92:3.93,m=$(d)===2?2.02:1.42;for(let w of[-m,m])for(let k of[-.025,x]){let O=me(t,e+w,k,o);if(O[2]<1e-5)return n;A=Math.min(A,O[0]),u=Math.max(u,O[0]),s=Math.min(s,O[1]),i=Math.max(i,O[1])}return[Math.max(n[0],A-.003),Math.max(n[1],s-.003),Math.min(n[2],u+.003),Math.min(n[3],i+.003)]}var Re=[-1,-1,1,1];async function Me(t,e,o){let d=Promise.all([ie(e,he,Ee),ie(e,be,we),ie(e,xe,ve),ie(e,ye,Te)]),n=oe(e,new Float32Array(Oe)),A=oe(e,Ke()),u=[],s=r=>{if(u[r])return u[r];let h=le(r),M={v:oe(e,h.vertices),i:oe(e,h.indices,e.ELEMENT_ARRAY_BUFFER),n:h.indices.length,a:oe(e,h.opening),count:h.opening.length/3};return u[r]=M,M};s(0),s(1),s(2);let[i,x,m,w]=await d,k=e.getAttribLocation(x.id,"n"),O=e.getAttribLocation(x.id,"kind"),B=e.getAttribLocation(w.id,"spark"),D=new Map,F=r=>{if(D.has(r))return D.get(r);let h=e.createTexture();return e.bindTexture(e.TEXTURE_2D,h),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,r),D.set(r,h),h},l=0,X=0,v,f,a,p;function c(r,h,M,S){let y=s($(r));e.disable(e.DEPTH_TEST),e.disable(e.BLEND),e.depthMask(!1),e.colorMask(!1,!1,!1,!1),e.stencilFunc(e.EQUAL,M,255),e.stencilOp(e.KEEP,e.KEEP,S),m.use(),e.uniformMatrix4fv(m.clip,!1,ee(v,q(r),0,h)),e.bindBuffer(e.ARRAY_BUFFER,y.a),te(e,0,3),e.drawArrays(e.TRIANGLES,0,y.count),e.colorMask(!0,!0,!0,!0),e.stencilOp(e.KEEP,e.KEEP,e.KEEP)}let E=r=>{if(r===Re){e.disable(e.SCISSOR_TEST);return}let h=t.width/2,M=t.height/2,S=Math.floor((1+r[0])*h),y=Math.floor((1+r[1])*M);e.enable(e.SCISSOR_TEST),e.scissor(S,y,Math.max(0,Math.ceil((1+r[2])*h)-S),Math.max(0,Math.ceil((1+r[3])*M)-y))};function R(r,h,M,S){var U;let y=Y(r),V=q(r),H=q(r+1),_=(V+H)*.5,I=-(r+.5)*7.8,C=o[y],K=pe(r),G=v.v.economy?re((14.3-Math.abs(v.p[2]-K[2]))/1.8):1,b=a!=null&&a.has(y)?G*re((l-((U=C.entrance)!=null?U:C.entrance=l))/.47):0,P=re((l-C.change)/.52);E(S),e.stencilFunc(e.EQUAL,h,255),e.disable(e.DEPTH_TEST),e.depthMask(!1),e.disable(e.BLEND),i.use(),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,F(C.img)),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,F(P<1&&C.prev?C.prev:C.img)),e.activeTexture(e.TEXTURE0),e.uniform1i(i.picture,0),e.uniform1i(i.previous,1),e.uniform1f(i.ratio,P),e.uniform3fv(i.forward,v.fwd),e.uniform3f(i.across,v.right[0]*v.w,0,v.right[2]*v.w),e.uniform3f(i.up,v.up[0]*v.h,v.up[1]*v.h,v.up[2]*v.h),e.uniform3f(i.origin,v.p[0]-_,v.p[1]-1.62,v.p[2]-I),e.uniform4f(i.hall,...ze[y],V-_);let N=v.fwd[2]<0?r+1:r;e.uniform4f(i.plane,q(N)-_,-N*7.8-I,$(N)===2?1.93:1.4,0),e.uniform3f(i.figure,K[0]-_,K[2]-I,b),e.uniform3fv(i.tone,_e[Y(N)]),e.uniform1f(i.id,y),e.uniform1f(i.seconds,l),e.bindBuffer(e.ARRAY_BUFFER,n),te(e,0,2),e.drawArrays(e.TRIANGLES,0,3);let z=[];for(let L of[1,-1]){if(M&&L!==M)continue;let T=r+(L===1?1:0),W=q(T),j=-T*7.8,Q=Math.abs(v.p[2]-j);if(h>=3||Q>7.8*2.9||!ce(v.mat,W,2.08,j,$(T)===2?2.65:2.14,2.49)&&Q>.56)continue;z.push(T);let g=Q<2e-4?v.p[2]-L*2e-4:j,J=Xe(v.mat,W,g,T,S);J[0]>=J[2]||J[1]>=J[3]||(E(J),c(T,g,h,e.INCR),R(r+L,h+1,L,J),E(J),c(T,g,h+1,e.DECR),E(S),e.stencilFunc(e.EQUAL,h,255))}if(e.disable(e.BLEND),e.enable(e.DEPTH_TEST),e.depthFunc(e.LEQUAL),e.depthMask(!0),e.disable(e.CULL_FACE),z.length){x.use();for(let L of z){let T=Y(L),W=s($(L)),j=q(L),Q=-L*7.8;e.uniformMatrix4fv(x.clip,!1,ee(v,j,0,Q)),e.uniform3f(x.eye,v.p[0]-j,v.p[1],v.p[2]-Q),e.uniform3fv(x.gold,Be[T]),e.uniform3fv(x.shadowColor,De[T]),e.uniform3fv(x.lamp,Ae[T]),e.uniform1f(x.style,T),e.uniform1f(x.seconds,l),e.bindBuffer(e.ARRAY_BUFFER,W.v),te(e,0,3,7),te(e,k,3,7,3),te(e,O,1,7,6),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,W.i),e.drawElements(e.TRIANGLES,W.n,e.UNSIGNED_SHORT,0)}e.disableVertexAttribArray(k),e.disableVertexAttribArray(O)}if(b>.001&&h<=2&&ce(v.mat,K[0],1,K[2],1.5,1.25)){let[L,T,W,j]=K,Q=v.p[0]-L,g=v.p[2]-W,J=Math.sin(j),fe=Math.cos(j),de=ee(v,...K);if(e.activeTexture(e.TEXTURE0),a.draw(y,l,de,[fe*Q-J*g,v.p[1],J*Q+fe*g],b),e.enable(e.STENCIL_TEST),e.stencilFunc(e.EQUAL,h,255),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.disable(e.CULL_FACE),e.colorMask(!0,!0,!0,!0),E(S),y===8&&a.radius(y,l)>0){let Ie=a.marker(y,l);w.use(),e.uniformMatrix4fv(w.clip,!1,de),e.uniform1f(w.k,18),e.uniform1f(w.t,b),e.uniform1f(w.px,t.height*.5/v.h),e.uniform3fv(w.glow,Ae[y]),e.disableVertexAttribArray(B),e.vertexAttrib4f(B,...Ie,a.radius(y,l)),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),e.depthMask(!1),e.drawArrays(e.POINTS,0,1),e.disable(e.BLEND),e.depthMask(!0)}}h<=1&&(p&&p.room(y,ee(v,_,0,I),l,v,r),e.enable(e.DEPTH_TEST),e.depthMask(!1),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,[0,1,3,4,8,10].includes(y)?e.ONE:e.ONE_MINUS_SRC_ALPHA),w.use(),e.uniformMatrix4fv(w.clip,!1,ee(v,_,0,I)),e.uniform1f(w.k,y),e.uniform1f(w.t,l),e.uniform1f(w.px,t.height*.5/v.h),e.uniform3fv(w.glow,_e[y]),e.bindBuffer(e.ARRAY_BUFFER,A),B!==0&&e.disableVertexAttribArray(0),te(e,B,4),e.drawArrays(e.POINTS,0,y===10?308:y===4?185:118),e.disableVertexAttribArray(B),e.disable(e.BLEND),e.depthMask(!0))}return{setActor(r){a=r},setArt(r){p=r},upload(r){e.activeTexture(e.TEXTURE0),F(r)},discard(r){r&&D.has(r)&&(e.deleteTexture(D.get(r)),D.delete(r))},count(){return D.size},draw(r,h,M){v=r,l=h,X++,e.viewport(0,0,t.width,t.height),e.disable(e.SCISSOR_TEST),e.enable(e.STENCIL_TEST),e.stencilMask(255),e.clearStencil(0),e.colorMask(!0,!0,!0,!0),e.depthMask(!0),e.clear(e.DEPTH_BUFFER_BIT|e.STENCIL_BUFFER_BIT|e.COLOR_BUFFER_BIT),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),R(M,0,0,Re),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.activeTexture(e.TEXTURE0)}}}var se=typeof document=="undefined",Se=()=>!se&&document.hidden;function Pe(t){return se?fetch(t).then(e=>{if(!e.ok)throw Error("Missing panorama");return e.blob()}).then(e=>createImageBitmap(e)):new Promise((e,o)=>{let d=new Image;d.decoding="async",d.onload=()=>{!t.startsWith("data:")&&d.decode?d.decode().then(()=>e(d),()=>e(d)):e(d)},d.onerror=o,d.src=t})}async function ke(t){return Promise.all(t.map(async e=>{let o=await Pe(e);return{base:o,img:o,prev:null,change:-100,rank:0,queued:0,mid:null}}))}function Le(t,e,o,d,n=location.href,A=()=>{}){let u=0,s=!0,i=0,x=1,m=!1,w=[],k=[],O=new Map,B=new Set,D=new Set,F=o.coarse,l,X=0;function v(){return o.t}let f=b=>Math.min(Y(b-i),Y(i-b)),a=()=>{u--,p()};function p(){if(!(!s||Se()||E()))for(;u<2&&w.length;){let b=w.shift(),P=t[b.id],{id:N,key:z,rank:U}=b;if(B.has(z)||D.has(z)||P.rank>=U||U===2&&f(N)>2||(O.get(z)||0)>Date.now())continue;let L=new URL("./walk/rooms/"+z+".webp?v=019f8824c47d",n).href;u++,B.add(z),Pe(L).then(T=>{B.delete(z),!(!s||P.rank>=U||U===2&&f(N)>2)&&(D.add(z),k.push({id:N,img:T,rank:U}))},()=>{B.delete(z),O.set(z,Date.now()+1e4),setTimeout(()=>{s&&f(N)<2&&c()},10200)}).then(a,a)}}function c(){w.length=0;let b=(P,N=1)=>{let z=Y(i+P*x);if(t[z].rank>=N)return;let U=(N===2?"h":"m")+z;!B.has(U)&&!D.has(U)&&w.push({id:z,rank:N,key:U})};if(b(0),b(1),b(2),m&&b(-1),o.hi&&(b(0,2),b(1,2)),m){for(let P of[3,-2,4,-3,5,-4,6,-5])b(P);o.hi&&b(-1,2)}p()}let E=()=>Math.abs(o.s-Math.round(o.s/7.8)*7.8)<.94&&Math.abs(o.speed)>.25,R=[],r=()=>new Promise(b=>R.push(b)),h=!1,M=!1;function S(){if(!(!l||X>0||!s||Se()||E()))for(let b of m?[0,1,-1,2]:[0,1]){let P=Y(i+b*x);if(!(l.has(P)||(O.get("p"+P)||0)>Date.now())){X++,l.request(P).then(()=>{h||(A("artist-visible"),h=!0)}).catch(()=>{O.set("p"+P,Date.now()+18e3)}).finally(()=>{X--,setTimeout(S,180)});return}}}if(d){let b=new URL("./walk/players/",n).href;setTimeout(async()=>{if(s)try{let P=await import(b+"index.js?v=019f8824c47d");if(!s)return;l=d(P,b,r),S()}catch(P){console.warn("Character layer unavailable",P)}},150)}let y=0,V=!1,H=o.hi,_=1,I=0,C=0;function K(){let b=v();if(i=Y(Math.floor(o.s/7.8)),m=o.active,Math.abs(o.speed)>.2&&(x=o.speed>0?1:-1),E())return;if((y!==i||V!==m||H!==o.hi||_!==x)&&(y=i,V=m,H=o.hi,_=x,c()),w.length&&u<2&&p(),R.length&&b-I>.13){I=b,R.shift()();return}if(b-C>.48){C=b,S();for(let L=0;L<12;L++){let T=t[L];T.prev&&b-T.change>1&&(e.discard(T.prev),T.prev=null),T.rank===2&&(!o.hi||f(L)>1)&&(f(L)>(F?1:2)||!o.hi)&&(e.discard(T.img),T.prev&&e.discard(T.prev),T.img=T.mid||T.base,T.rank=T.mid?1:0,T.prev=null,T.change=-5,D.delete("h"+L))}}if(k.length===0||b-I<.13)return;k.sort((L,T)=>f(L.id)-f(T.id)||L.rank-T.rank);let{id:P,rank:N,img:z}=k[0],U=t[P];if(!(N===2&&b-U.change<.55)&&(k.shift(),!(U.rank>=N))){if(N===2&&(f(P)>2||!o.hi)){D.delete("h"+P);return}I=b,U.prev&&e.discard(U.prev),N===1&&(U.mid=z),U.prev=U.img,U.img=z,U.change=b,U.rank=N,f(P)<=1&&(e.upload(z),!M&&N===2&&(A("first-hd"),M=!0))}}c();let G=()=>{document.hidden||(c(),S())};return se||document.addEventListener("visibilitychange",G),{frame:K,stop(){s=!1,se||document.removeEventListener("visibilitychange",G),l==null||l.dispose();for(let b of R)b()}}}async function He(t,e){let{canvas:o,sources:d,state:n,root:A,check:u,opts:s}=t,i=c=>e({mark:c}),x=ke(d),m={alpha:!1,antialias:!s.noAA,depth:!0,stencil:!0,powerPreference:n.coarse?"default":"high-performance"};i("context-start");let w=!s.first&&o.getContext("webgl2",m)||o.getContext("webgl",m);if(!w||w.getParameter(w.STENCIL_BITS)<1)throw Error("No stencil context");i("context-created");let k=u&&w.getExtension("WEBGL_debug_renderer_info"),O=k?w.getParameter(k.UNMASKED_RENDERER_WEBGL):"",B=w.createVertexArray?"webgl2":"webgl";o.addEventListener("webglcontextlost",c=>{c.preventDefault(),e({lost:!0})});let D=await x,F=await Me(o,w,D);i("programs");let l=null,X=0,v=0,f=!0,a=Le(D,F,n,(c,E,R)=>(l=c.cast(w,E,()=>{},R),F.setActor(l),l),A,i);return{draw:c=>{var S;if(!f)return;let E=performance.now();Object.assign(n,c.pose),n.economy=c.scale<.67||!n.hi,(S=l==null?void 0:l.setBudget)==null||S.call(l,n.economy?"economy":n.coarse?"balanced":"full"),(c.w!==o.width||c.h!==o.height)&&(o.width=c.w,o.height=c.h);let R=ue(n,n.aspect);F.draw(R,n.t,Math.floor(n.s/7.8));let r=performance.now();a.frame(),X++;let h=performance.now()-E,M={frame:X,api:B,changed:h>14?[+E.toFixed(1),+(r-E).toFixed(1),+(h-r+E).toFixed(1)]:null};X===1&&(M.chip=O),u&&X%15===0&&(M.info={textures:F.count(),current:D[n.room].rank,actor:!!(l!=null&&l.has(n.room))}),c.save&&(o.convertToBlob?o.convertToBlob().then(y=>e({blob:y})).catch(()=>{}):o.toBlob(y=>e({blob:y}))),e(M)},stop(){f=!1,a.stop()},rooms:D,render:F,get actor(){return l}}}if(typeof document=="undefined"){let t,e=o=>self.postMessage(o);self.onmessage=async({data:o})=>{try{if(o.init){t=await He(o,e),e({booted:!0});return}if(o.stop){t==null||t.stop();return}t==null||t.draw(o)}catch(d){e({error:String((d==null?void 0:d.message)||d).slice(0,250)})}}}export{He as createBackend};
