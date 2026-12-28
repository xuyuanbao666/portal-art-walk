/* Camellia • Mobile cast. Actor, motion credits and build notes in tools/players/README.md. */
function de(e,r){let s=new Uint8Array(e,8),c=new Uint8Array(r);if(s[0]!==120||((s[0]<<8)+s[1])%31!==0||s[1]&32)throw Error("Unsupported player compression");let o=16,i=0;function n(m){let w=o>>>3;if(w>=s.length)throw Error("Truncated player stream");let T=(s[w]|s[w+1]<<8|s[w+2]<<16)>>>(o&7)&(1<<m)-1;return o+=m,T}function f(m){let w=Math.max(...m),U=1<<w,T=new Uint16Array(16),x=new Uint16Array(16),z=new Uint16Array(U);for(let v of m)v&&x[v]++;for(let v=1;v<=w;v++)T[v]=T[v-1]+x[v-1]<<1;for(let v=0;v<m.length;v++){let p=m[v];if(p===0)continue;let L=T[p]++,E=0;for(let I=0;I<p;I++)E=E<<1|L&1,L>>>=1;for(let I=E;I<U;I+=1<<p)z[I]=v<<4|p}return()=>{let v=z[n(w)],p=v&15;if(!p)throw Error("Invalid player data");return o+=p-w,v>>>4}}let l=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],d=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],u=0;for(;!u;){u=n(1);let m=n(2);if(m===0){o=o+7&-8;let T=n(16);if((T^n(16))!==65535||i+T>r)throw Error("Invalid player block");c.set(s.subarray(o/8,o/8+T),i),i+=T,o+=T*8;continue}let w,U;if(m===1)w=f(Array.from({length:288},(T,x)=>x<144?8:x<256?9:x<280?7:8)),U=f(Array(32).fill(5));else if(m===2){let T=n(5)+257,x=n(5)+1,z=n(4)+4,v=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],p=new Uint8Array(19);for(let I=0;I<z;I++)p[v[I]]=n(3);let L=f(p),E=[];for(;E.length<T+x;){let I=L();if(I<16){E.push(I);continue}let R=I===16?3+n(2):I===17?3+n(3):11+n(7),t=I===16?E[E.length-1]:0;for(;R--;)E.push(t)}if(E.length!==T+x)throw Error("Invalid code table");w=f(E.slice(0,T)),U=f(E.slice(T))}else throw Error("Invalid deflate block");for(;;){let T=w();if(T===256)break;if(T<256){if(i>=r)throw Error("Invalid decoded length");c[i++]=T;continue}let x=T-257;if(x>28)throw Error("Invalid distance code");let z=l[x]+n(x<8||x===28?0:(x>>2)-1),v=U(),p=d[v]+n(v<4?0:(v>>1)-1);if(v>=30||p>i||i+z>r)throw Error("Invalid player reference");for(;z--;)c[i]=c[i-p],i++}}if(r!==i)throw Error("Incomplete player data");let a=1,h=0;for(let m=0;m<c.length;m++)a=(a+c[m])%65521,h=(h+a)%65521;if((h<<16|a)!==new DataView(e).getInt32(e.byteLength-4))throw Error("Damaged player data");return c.buffer}async function ee(e,r=!1){let s=new DataView(e);if(s.getUint32(0,!0)!==894585936)throw Error("Invalid PLR5 asset");let c=s.getUint32(4,!0);if(c<32||c>8e6)throw Error("Unsupported PLR5 asset");let o;if(!r&&typeof DecompressionStream=="function")try{let l=new Blob([new Uint8Array(e,8)]).stream().pipeThrough(new DecompressionStream("deflate"));o=await new Response(l).arrayBuffer()}catch{}if(o||(o=de(e,c)),o.byteLength!==c)throw Error("Wrong PLR5 length");let i=new DataView(o).getUint32(0,!0),n=new Uint8Array(o,4,i);return{meta:JSON.parse(typeof TextDecoder=="function"?new TextDecoder().decode(n):String.fromCharCode(...n)),data:o,base:i+4}}function q(e){let{meta:r,data:s,base:c}=e,{n:o,m:i,stride:n}=r;if(o<=0||o>65535||n!==40||i%3!==0)throw Error("Bad mesh table");let f=new Uint8Array(s,c),l=new Uint8Array(o*n);for(let h=0;h<n;h++){let m=h<9||h===22||h===24||h===26||h===28,w=0;for(let U=0;U<o;U++){let T=f[h*o+U];w=m?w+T&255:T,l[U*n+h]=w}}let d=new Uint16Array(i),u=0;for(let h=0;h<i;h++){let m=o*n+h;if(u=u+f[m]+(f[m+i]<<8)&65535,u>=o)throw Error("Invalid player index");d[h]=u}let a=r.size?f.subarray(o*n+2*i):null;if(a&&a.length!==r.size*r.size*(r.portrait?2.5:1))throw Error("Missing weave atlas");return{meta:r,v:l,idx:d,atlas:a}}function te(e,r,s,c){let o=new Uint8Array(e.data,e.base+r,s*c*2),i=new Int16Array(s*c),n=new Int16Array(c);for(let f=0;f<s*c;f++){let l=o[f]|o[f+s*c]<<8,d=l>>>1^-(l&1);n[f%c]+=d,i[f]=n[f%c]+(f>=c?i[f-c]:0)}return i}function ue(e,r,s){if(!r)return null;let{width:c,rank:o}=r,i=new Float32Array(e.data,e.base+r.origin,c),n=new Int8Array(e.data,e.base+r.weights,c*o),f=new Float32Array(e.data,e.base+r.scales,o),l=te(e,r.coeff,s,o),d=new Float32Array(c),u,a,h;if(r.fix){let[m,w,U,T]=r.fix;u=new Uint32Array(e.data,e.base+w,s+1),a=new Uint16Array(e.data,e.base+U,m),h=new Int16Array(e.data,e.base+T,m)}return{x:d,evaluate(m,w,U){d.set(i);let T=0;for(let x=0;x<o;x++){let z=l[o*m+x],v=(z+(l[o*w+x]-z)*U)*f[x];for(let p=0;p<c;p++)d[p]+=v*n[T++]}if(u){let x=(1-U)/32e3,z=U/32e3;for(let v=u[m];v<u[m+1];v++)d[a[v]]+=x*h[v];for(let v=u[w];v<u[w+1];v++)d[a[v]]+=z*h[v]}return d}}}function oe(e){let{meta:r,data:s,base:c}=e,o=r.frames;if(r.width!==105||r.hz!==30||o<2||o>512)throw Error("Unsupported motion");let i={meta:r,body:te(e,r.body,o,r.width)};for(let n of["left","right","hair","train","cuff","fingers"])i[n]=ue(e,r[n],o);return r.sun!==void 0&&(i.sun=new Int16Array(s,c+r.sun,o*3)),i}var me=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,0,16,17],X=[!0,!0,!0,!1,!1,!0,!1,!1,!1,!1,!0,!1],V=()=>[0,0,0],G=()=>[0,0,0,1],K=(e,r)=>Array.from({length:e},r);function W(e,r,s){let c=r[0],o=r[1],i=r[2],n=r[3],f=s[0],l=s[1],d=s[2],u=s[3];return e[0]=n*f+c*u+o*d-i*l,e[1]=n*l+o*u+i*f-c*d,e[2]=n*d+i*u+c*l-o*f,e[3]=n*u-c*f-o*l-i*d,e}function D(e,r,s){let c=r[0],o=r[1],i=r[2],n=r[3],f=s[0],l=s[1],d=s[2],u=o*d-i*l+n*f,a=i*f-c*d+n*l,h=c*l-o*f+n*d;return e[0]=f+2*(o*h-i*a),e[1]=l+2*(i*u-c*h),e[2]=d+2*(c*a-o*u),e}function Z(e){let r=1/Math.sqrt(e[0]**2+e[1]**2+e[2]**2+e[3]**2);for(let s=0;s<4;s++)e[s]*=r;return e}function J(e,r,s,c,o){let i=r[s],n=r[s+1],f=r[s+2],l=r[s+3],d=r[c],u=r[c+1],a=r[c+2],h=r[c+3],m=1/Math.sqrt(i*i+n*n+f*f+l*l),w=1/Math.sqrt(d*d+u*u+a*a+h*h),U=(i*d+n*u+f*a+l*h)*m*w,T=Math.min(1,Math.abs(U)),x=1-o,z=o;if(T<.9996){let L=Math.acos(T),E=1/Math.sin(L);x=Math.sin((1-o)*L)*E,z=Math.sin(o*L)*E}let v=x*m,p=z*(U<0?-w:w);return e[0]=i*v+d*p,e[1]=n*v+u*p,e[2]=f*v+a*p,e[3]=l*v+h*p,Z(e)}function F(e,r,s,c){let o=8*r,i=s[0],n=s[1],f=s[2],l=s[3],d=c[0]*.5,u=c[1]*.5,a=c[2]*.5;e[o]=i,e[o+1]=n,e[o+2]=f,e[o+3]=l,e[o+4]=d*l+u*f-a*n,e[o+5]=u*l+a*i-d*f,e[o+6]=a*l+d*n-u*i,e[o+7]=-d*i-u*n-a*f}function H(e,r,s,c){D(e,r,c);for(let o=0;o<3;o++)e[o]+=s[o];return e}function he(e,r){let{body:s,meta:c,sun:o}=e,{room:i,frames:n,start:f}=c,l=G(),d=V(),u=V(),a=V(),h=V(),m=x=>((x*30/n+f)%1+1)%1*n;function w(x,z,v,p,L){let E=r.pairs[z],I=z===8&&X[i]?r.nib:E[1];for(let t=0;t<3;t++)d[t]=I[t]-E[0][t];let R=3+z*4;J(l,s,v+R,p+R,L),D(d,l,d);for(let t=0;t<3;t++)x[t]+=d[t]}function U(x){let z=m(x),v=Math.floor(z),p=(v+1)%n,L=z-v,E=v*105,I=p*105;for(let t=0;t<3;t++)u[t]=(s[E+t]+(s[I+t]-s[E+t])*L)*1e-4;for(let t=0;t<3;t++)w(u,t,E,I,L);for(let t=0;t<3;t++)a[t]=h[t]=u[t];for(let t=5;t<=8;t++)w(a,t,E,I,L);if(X[i])return a.slice();for(let t=9;t<=12;t++)w(h,t,E,I,L);let R=[(a[0]+h[0])*.5,(a[1]+h[1])*.5,(a[2]+h[2])*.5];return o&&(R[0]+=(o[3*v]+(o[3*p]-o[3*v])*L)*1e-4,R[2]+=(o[3*v+1]+(o[3*p+1]-o[3*v+1])*L)*1e-4),R}function T(x){if(!o)return 0;let z=m(x),v=Math.floor(z),p=(v+1)%n;return(o[3*v+2]+(o[3*p+2]-o[3*v+2])*(z-v))*1e-4}return{marker:U,radius:T}}function re(e,r){let{meta:s,body:c}=e,o=s.room,i=K(21,G),n=K(21,V),f=K(19,V),l=V(),d=V(),u=G(),a=G(),h=G(),m=V(),w=new Float32Array(408),U=new Float32Array(368),T=new Float32Array(16),x=new Float32Array(960*4),z=NaN,v=!1,p=0,L=0,E=0;function I(t){if(z===t)return;z=t,v=!1;let P=s.frames,S=((t*30/P+s.start)%1+1)%1*P;p=Math.min(P-1,Math.floor(S)),L=(p+1)%P,E=S-p;let _=p*105,A=L*105;for(let b=0;b<19;b++){let y=r.pairs[b][0],k=f[b],M=me[b];if(b===0)for(let B=0;B<3;B++)k[B]=(c[_+B]+(c[A+B]-c[_+B])*E)*1e-4;else H(k,i[M],n[M],y);let N=b===4?79:3+b*4;J(i[b],c,_+N,A+N,E),D(n[b],i[b],y);for(let B=0;B<3;B++)n[b][B]=k[B]-n[b][B];F(w,b,i[b],n[b])}for(let b=0;b<2;b++){let y=19+b,k=83+4*b,M=r.eyeCenters[b];W(i[y],i[4],J(u,c,_+k,A+k,E)),H(d,i[4],n[4],M),D(n[y],i[y],M);for(let N=0;N<3;N++)n[y][N]=d[N]-n[y][N];F(w,y,i[y],n[y])}for(let b=0;b<14;b++){let y=91+b;T[b]=(c[_+y]+(c[A+y]-c[_+y])*E)/32767}T[13]*=2}function R(t){if(I(t),v)return;v=!0;let P=e.fingers?.evaluate(p,L,E);for(let A=0;A<30;A++){let b=A<15?8:12;if(!P){F(w,A+21,i[b],n[b]);continue}A%3===0&&(m[0]=m[1]=m[2]=0,h[0]=h[1]=h[2]=0,h[3]=1),u[0]=P[A*3],u[1]=P[A*3+1],u[2]=P[A*3+2],u[3]=Math.sqrt(Math.max(0,1-u[0]**2-u[1]**2-u[2]**2)),D(l,h,r.pivots[A]),D(d,u,r.pivots[A]);for(let y=0;y<3;y++)m[y]+=l[y]-d[y];W(a,i[b],u),H(l,i[b],n[b],m),F(w,21+A,a,l);for(let y=0;y<4;y++)h[y]=u[y]}let S=e.hair.evaluate(p,L,E);F(U,0,i[4],n[4]);for(let A=0;A<45;A++){let b=r.rest[A],y=7*A;for(let k=0;k<3;k++)d[k]=b[k]+S[y+k];for(let k=0;k<4;k++)u[k]=S[y+3+k];W(a,i[4],Z(u)),H(l,i[4],n[4],d),D(d,a,b);for(let k=0;k<3;k++)l[k]-=d[k];F(U,A+1,a,l)}let _=0;for(let A of[e.train,e.cuff]){let b=A.evaluate(p,L,E);for(let y=0;y<b.length;y+=3,_+=4)x[_]=b[y],x[_+1]=b[y+1],x[_+2]=b[y+2]}for(let A of[e.left,e.right]){let b=A.evaluate(p,L,E);for(let y=0;y<b.length;y+=12)for(let k=0;k<3;k++,_+=4)x[_]=b[y+k*3]/.144,x[_+1]=b[y+k*3+1]/.144,x[_+2]=b[y+k*3+2]/.144,x[_+3]=b[y+9+k]}for(let A=0;A<2;A++){let b=A?11:7,y=r.pairs[b],k=f[b],M=2496+12*(A*49+43),N=A===0&&X[o];if(N){for(let C=0;C<3;C++)u[C]=y[1][C]-y[0][C];u[3]=0,Z(u),W(a,i[b],u)}let B=N?a:i[b];for(let C=0;C<3;C++){d[0]=d[1]=d[2]=0,d[C]=1,D(l,B,d);for(let j=0;j<6;j++){let g=M+12*j+C*4;x[g]=l[0],x[g+1]=l[1],x[g+2]=l[2],x[g+3]=k[C]}}}}return{skin:w,locks:U,face:T,field:x,update:R,bodyPose:I,meta:s,...he(e,r)}}var Q=[[1196614,8264228],[1650535,11362329],[15591122,8560039],[6756135,2177593],[5643067,12024133],[14604229,1780019],[12265270,2505060],[12219710,3691116],[14538681,10961455],[16393814,1862102],[1315883,4404838],[16050364,3809842]],ae=[16764302,6462971,9168087,16759677,16746046,11127791,16755830,11851245,16749629,16729480,16718197,16768435],se=[16773602,16769484,16773866,16769738,16765868,16774892,16773089,16770520,16768956,16770799,13170175,16774374],$=[0,1,0,2,2,3,3,1,1,1,4,1],ne=`
VARYING mediump vec3 vN;
VARYING mediump vec3 vP;
VARYING mediump vec4 vTone;
VARYING mediump vec2 vUV;
VARYING mediump vec4 detail;
`,ve=`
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
`,xe=`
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
`,pe=`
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
`;function ie(e,r){let s=(e?`#version 300 es
`:"")+"#define TEX "+(e?"texture":"texture2D")+`
`,c=s+"#define CLOTH "+(r?1:0)+`
#define ATTR `+(e?"in":"attribute")+`
#define VARYING `+(e?"out":"varying")+`
precision highp float;
`+ne+(r?ve:"")+xe,o=s+`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#define VARYING `+(e?"in":"varying")+`
`+(e?`out vec4 imageOut;
#define FRAG imageOut
`:`#define FRAG gl_FragColor
`)+ne+pe;return[c,o]}function be(e,r,s,c,o){let i=c[o],n=(i>>>10)*8,f=i&1023,l=s[n]*f,d=s[n+1]*f,u=s[n+2]*f,a=s[n+3]*f,h=s[n+4]*f,m=s[n+5]*f,w=s[n+6]*f,U=s[n+7]*f;for(let x=1;x<3;x++){let z=c[o+x],v=z&1023;if(!v)break;let p=(z>>>10)*8,E=s[n]*s[p]+s[n+1]*s[p+1]+s[n+2]*s[p+2]+s[n+3]*s[p+3]<0?-v:v;l+=s[p]*E,d+=s[p+1]*E,u+=s[p+2]*E,a+=s[p+3]*E,h+=s[p+4]*E,m+=s[p+5]*E,w+=s[p+6]*E,U+=s[p+7]*E}let T=2/Math.max(1,l*l+d*d+u*u+a*a);for(let x=1;x>=0;x--){let z=r+x*3,v=e[z],p=e[z+1],L=e[z+2],E=d*L-u*p+a*v+(x?0:h),I=u*v-l*L+a*p+(x?0:m),R=l*p-d*v+a*L+(x?0:w);e[z]+=T*(d*R-u*I+(x?0:a*h-U*l)),e[z+1]+=T*(u*E-l*R+(x?0:a*m-U*d)),e[z+2]+=T*(l*I-d*E+(x?0:a*w-U*u))}}function ye(e,r,s,c,o){let i=e[r]-(o===2?.269:-.269),n=e[r+1]-1.099,f=e[r+2]-.004,l=s,d=l[c],u=l[c+1],a=l[c+2],h=l[c+4],m=l[c+5],w=l[c+6],U=l[c+8],T=l[c+9],x=l[c+10];e[r]=i*d+n*h+f*U+l[c+3],e[r+1]=i*u+n*m+f*T+l[c+7],e[r+2]=i*a+n*w+f*x+l[c+11];let z=e[r+3],v=e[r+4],p=e[r+5];e[r+3]=z*(m*x-w*T)+v*(T*a-x*u)+p*(u*w-a*m),e[r+4]=z*(w*U-h*x)+v*(x*d-U*a)+p*(a*h-d*w),e[r+5]=z*(h*T-m*U)+v*(U*u-T*d)+p*(d*m-u*h);let L=1/Math.hypot(e[r+3],e[r+4],e[r+5]);e[r+3]*=L,e[r+4]*=L,e[r+5]*=L}function ce(e,r){let s=e.buffer,c=new Int16Array(s),o=new Uint16Array(s),i=new Int8Array(s),n=new Float32Array(r*6),f=new Float32Array(r*6),l=new Uint16Array(r*5),d=new Float32Array(4*r);for(let u=0;u<r;u++){let a=u*20,h=u*6;n[h]=c[a]/3e4,n[h+1]=1+c[a+1]/3e4,n[h+2]=c[a+2]/3e4,n[h+3]=i[2*a+6]/127,n[h+4]=i[2*a+7]/127,n[h+5]=i[2*a+8]/127;let m=o[a+10];if(m>=1&&m<=3){let w=o[a+13]/65535,U=o[a+14]/65535,T=m===1?24:12,x=m===1?0:m===2?312:468,z=T*(w%1),v=Math.min(.999999,U)*12,p=Math.floor(z),L=Math.floor(v);l[5*u+4]=4*(624+3*(49*(m-2)+Math.round(U*48)));for(let E=0;E<4;E++)l[u*5+E]=4*(x+(L+(E>>1))*T+(p+(E&1))%T),d[u*4+E]=(E&1?z-p:1-z+p)*(E&2?v-L:1-v+L)}}return(u,a)=>{f.set(n);for(let h=0;h<r;h++){let m=o[h*20+10],w=6*h;if(m===2||m===3?ye(f,w,a,l[h*5+4],m):be(f,w,u,o,h*20+7),m>=1&&m<=3)for(let U=0;U<4;U++){let T=l[h*5+U],x=d[h*4+U];f[w]+=a[T]*x,f[w+1]+=a[T+1]*x,f[w+2]+=a[T+2]*x}m===5&&(f[w+1]=Math.max(8e-4,f[w+1]))}return f}}var O=new Map,we=e=>Number.isInteger(e)&&e>=0&&e<12,Y=e=>Number.isFinite(e)?e:0;function Pe(e,r){return O.get(e)?.marker(Y(r))??null}function Ie(e,r){return O.get(e)?.radius(Y(r))??0}var fe=["P","N","tone","joints","UV","chart","blink","smile"];async function le(e,r,s,c){let o=e.getExtension("KHR_parallel_shader_compile"),i=e.createProgram(),n=[];try{let[f,l]=ie(r,s);for(let[a,h]of[[e.VERTEX_SHADER,f],[e.FRAGMENT_SHADER,l]]){let m=e.createShader(a);n.push(m),e.shaderSource(m,h),e.compileShader(m),e.attachShader(i,m)}for(let a=0;a<fe.length;a++)e.bindAttribLocation(i,a,fe[a]);if(e.linkProgram(i),o)for(let a=0;a<480;a++){if(await new Promise(h=>setTimeout(h,a>40?22:10)),c())throw Error("Player compilation superseded");if(e.getProgramParameter(i,o.COMPLETION_STATUS_KHR))break}else if(await new Promise(a=>setTimeout(a,16)),c())throw Error("Player compilation superseded");if(!e.getProgramParameter(i,e.LINK_STATUS)){let a=n.map(h=>e.getShaderInfoLog(h)).join(" ")+" "+e.getProgramInfoLog(i);throw Error("Player pipeline: "+a)}let d=["clip","eye","key","rim","silk","satin","weave","fabric","opacity","scene","irisCue","direct","bone[0]","look[0]"],u={};for(let a of d)u[a.split("[")[0]]=e.getUniformLocation(i,a);return{p:i,loc:u}}catch(f){throw e.deleteProgram(i),f}finally{for(let f of n)e.deleteShader(f)}}async function Te(e,r,s){let c=typeof e.texStorage2D=="function",o=!r&&e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS)>0&&(c||!!e.getExtension("OES_texture_float")),i;try{i=await le(e,c,o,s)}catch(R){if(!o||s())throw R;o=!1,i=await le(e,c,!1,s)}let{p:n,loc:f}=i,l=!c&&e.getExtension("OES_vertex_array_object"),d=c?{create:()=>e.createVertexArray(),bind:R=>e.bindVertexArray(R),drop:R=>e.deleteVertexArray(R)}:l?{create:()=>l.createVertexArrayOES(),bind:R=>l.bindVertexArrayOES(R),drop:R=>l.deleteVertexArrayOES(R)}:null,u=new Map,a=e.ARRAY_BUFFER,h=e.ELEMENT_ARRAY_BUFFER,m=e.TEXTURE_2D,w=null;o&&(w=e.createTexture(),e.activeTexture(e.TEXTURE1),e.bindTexture(m,w),e.texParameteri(m,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(m,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(m,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(m,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(m,0,c?e.RGBA32F:e.RGBA,64,15,0,e.RGBA,e.FLOAT,null),e.bindTexture(m,null),e.activeTexture(e.TEXTURE0));let U=[[3,e.SHORT,!1,0],[3,e.BYTE,!0,6],[4,e.UNSIGNED_BYTE,!1,9],[4,e.UNSIGNED_SHORT,!1,14],[2,e.SHORT,!1,22],[2,e.UNSIGNED_SHORT,!1,26],[4,e.BYTE,!1,30],[4,e.BYTE,!1,34]];function T(R){e.bindBuffer(h,R.element),e.bindBuffer(a,R.array);for(let t=0;t<U.length;t++){e.enableVertexAttribArray(t);let P=U[t];e.vertexAttribPointer(t,P[0],P[1],P[2],40,P[3])}R.dynamic&&(e.bindBuffer(a,R.dynamic),e.vertexAttribPointer(0,3,e.FLOAT,!1,24,0),e.vertexAttribPointer(1,3,e.FLOAT,!1,24,12))}function x(R){if(u.has(R))return u.get(R);let{meta:t,v:P,idx:S,atlas:_}=R,A={range:t.ranges,low:t.low||t.ranges};if(A.array=e.createBuffer(),A.element=e.createBuffer(),A.vao=d?.create(),d&&d.bind(A.vao),e.bindBuffer(a,A.array),e.bufferData(a,P,e.STATIC_DRAW),e.bindBuffer(h,A.element),e.bufferData(h,S,e.STATIC_DRAW),!o&&_&&!t.portrait&&(A.dynamic=e.createBuffer(),A.deform=ce(P,t.n),e.bindBuffer(a,A.dynamic),e.bufferData(a,24*t.n,e.DYNAMIC_DRAW)),_){let b=t.size*t.size,y=new Uint8Array(4*b);if(t.portrait)for(let k=0;k<b;k++){let M=_[2*k]+_[2*k+1]*256;y[4*k]=Math.round((M>>>11)*255/31),y[4*k+1]=Math.round((M>>>5&63)*255/63),y[4*k+2]=Math.round((M&31)*255/31),y[4*k+3]=(_[2*b+(k>>>1)]>>>(k&1)*4&15)*17}else for(let k=0;k<_.length;k++){let M=_[k];y[4*k]=(M&15)*17,y[4*k+1]=(M>>>4)*17,y[4*k+3]=255}A.atlas=e.createTexture(),e.activeTexture(e.TEXTURE0),e.bindTexture(m,A.atlas),e.texParameteri(m,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(m,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(m,e.TEXTURE_WRAP_S,e.REPEAT),e.texParameteri(m,e.TEXTURE_WRAP_T,e.REPEAT),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(m,0,e.RGBA,t.size,t.size,0,e.RGBA,e.UNSIGNED_BYTE,y),e.generateMipmap(m),e.bindTexture(m,null)}return d?(T(A),d.bind(null)):e.bindBuffer(h,null),e.bindBuffer(a,null),u.set(R,A),A}function z(R){d?d.bind(R.vao):T(R)}let v=!1;function p(R,t){let P=(v?R.low:R.range)[t];e.drawElements(e.TRIANGLES,P.size,e.UNSIGNED_SHORT,P.first*2)}function L(R,t){e.uniform3f(R,(t>>16&255)/255,(t>>8&255)/255,(t&255)/255)}function E(R,t,P,S,_,A,b){v=b;let y=x(R.actor),k=x(R.dress),M=R.pose;if(M.update(P),e.enable(e.DEPTH_TEST),e.depthFunc(e.LEQUAL),e.depthMask(!0),e.colorMask(!0,!0,!0,!0),e.disable(e.CULL_FACE),A<.999?(e.enable(e.BLEND),e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA)):e.disable(e.BLEND),e.useProgram(n),e.uniformMatrix4fv(f.clip,!1,S),e.uniform3f(f.eye,_[0],_[1],_[2]),e.uniform1f(f.opacity,A),e.uniform1f(f.scene,t),e.uniform4fv(f.look,M.face),e.uniform1f(f.irisCue,M.face[13]),L(f.key,se[t]),L(f.rim,ae[t]),L(f.silk,Q[t][0]),L(f.satin,Q[t][1]),e.activeTexture(e.TEXTURE0),e.bindTexture(m,k.atlas),e.uniform1i(f.fabric,0),o?(e.activeTexture(e.TEXTURE1),e.bindTexture(m,w),e.uniform1i(f.weave,1),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.texSubImage2D(m,0,0,0,64,15,e.RGBA,e.FLOAT,M.field)):(e.bindBuffer(a,k.dynamic),e.bufferSubData(a,0,k.deform(M.skin,M.field))),e.uniform4fv(f.bone,M.skin),e.uniform1f(f.direct,o?0:1),z(k),p(k,"dress"),e.uniform1f(f.direct,0),z(y),p(y,X[t]?"brush":"left"),p(y,t===0?"palette":t===10?"machine":"right"),y.atlas&&(e.activeTexture(e.TEXTURE0),e.bindTexture(m,y.atlas)),p(y,"head"),e.uniform4fv(f.bone,M.locks),p(y,"hair"),d)d.bind(null);else{for(let N=0;N<8;N++)e.disableVertexAttribArray(N);e.bindBuffer(h,null)}e.bindBuffer(a,null),o&&(e.activeTexture(e.TEXTURE1),e.bindTexture(m,null)),e.activeTexture(e.TEXTURE0),e.bindTexture(m,null),e.disable(e.BLEND),e.depthMask(!0),e.colorMask(!0,!0,!0,!0)}function I(){for(let R of u.values())d&&d.drop(R.vao),e.deleteBuffer(R.array),e.deleteBuffer(R.element),R.atlas&&e.deleteTexture(R.atlas),R.dynamic&&e.deleteBuffer(R.dynamic);u.clear(),w&&e.deleteTexture(w),e.deleteProgram(n)}return{field:o,draw:E,upload:x,close:I}}function Se(e,r,s,c){let o=new Map,i=new Map,n=new Map,f=typeof AbortController=="function"?new AbortController:null,l=!1,d=null,u=null,a=0,h="balanced";function m(t){h=t==="economy"||t==="full"?t:"balanced"}let w=()=>{!l&&s&&s()},U=new URL(r||"./",globalThis.document?.baseURI||globalThis.location?.href||import.meta.url);U.pathname.endsWith("/")||(U.pathname+="/");let T=U.searchParams.get("v")||new URL(import.meta.url).searchParams.get("v"),x=t=>{let P=new URL(t,U);return T&&P.searchParams.set("v",T),P.href};function z(t,P){let S=o.get(t);return S||(S=fetch(x(t),{mode:"same-origin",credentials:"same-origin",signal:f?.signal}).then(async _=>{if(!_.ok)throw Error("Missing player "+t+" ("+_.status+")");let A=await ee(await _.arrayBuffer());return P(A)}).catch(_=>{throw o.delete(t),_}),o.set(t,S)),S}async function v(t){if(!(l||e.isContextLost())){if(!d){if(!u){let P=a,S=()=>l||P!==a||e.isContextLost();u=Te(e,!1,S).then(_=>{if(S()){e.isContextLost()||_.close();return}d=_}).finally(()=>{a===P&&(u=null)})}await u}l||e.isContextLost()||!d||(d.upload(t.actor),d.upload(t.dress))}}function p(t){if(!we(t))return Promise.reject(new RangeError("Unknown room"));if(l)return Promise.resolve();if(i.has(t))return i.get(t);if(n.has(t))return Promise.resolve();let P=Promise.all([z("actor.bin",q),z("dress"+$[t]+".bin",q),z("act"+String(t+1).padStart(2,"0")+".bin",oe)]).then(async([S,_,A])=>{if(l)return;if(A.meta.room!==t||_.meta.style!==$[t])throw Error("Wrong player asset");let b=re(A,S.meta.rig),y={actor:S,dress:_,pose:b};typeof c=="function"&&await c(),!l&&(await v(y),!l&&(n.set(t,y),O.set(t,b),w()))}).catch(S=>{if(!l)throw S}).finally(()=>i.delete(t));return i.set(t,P),P}function L(t,P,S,_,A=1){let b=n.get(t);if(!b||l||A<=1e-4||!S||!_||e.isContextLost()||!d)return;let y=Math.hypot(_[0],_[1]-1,_[2]);b.low=h==="full"?!1:h==="economy"?y>=(b.low?2.65:3.1):y>=(b.low?6.6:7.2),d.draw(b,t,Y(P),S,_,Math.min(1,A),b.low)}function E(){a++,d=null,u=null}async function I(){if(!(l||!n.size))try{typeof c=="function"&&await c();for(let t of n.values())await v(t);w()}catch(t){!l&&!e.isContextLost()&&console.warn(t)}}e.canvas?.addEventListener?.("webglcontextlost",E),e.canvas?.addEventListener?.("webglcontextrestored",I);function R(){if(!l){l=!0,a++,f?.abort(),e.canvas?.removeEventListener?.("webglcontextlost",E),e.canvas?.removeEventListener?.("webglcontextrestored",I),d&&!e.isContextLost()&&d.close();for(let[t,P]of n)O.get(t)===P.pose&&O.delete(t);d=null,o.clear(),n.clear(),i.clear()}}return{request:p,draw:L,dispose:R,setBudget:m,has:t=>!l&&n.has(t),marker:(t,P)=>n.get(t)?.pose.marker(Y(P))??null,radius:(t,P)=>n.get(t)?.pose.radius(Y(P))??0}}export{Se as cast,Pe as marker,Ie as radius};
