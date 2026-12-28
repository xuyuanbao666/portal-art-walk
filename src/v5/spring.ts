import * as T from 'three'
import type {Workshop,P} from './workshop'
import {PI} from './workshop'

const waterVertex=`
 varying vec3 surface;
 void main(){
  surface=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
 }`
const waterFragment=`
 varying vec3 surface;
 uniform float clock;
 uniform vec2 centre;
 uniform vec4 jet;
 float field(vec2 p){
    float fine=sin(24.*p.x+clock*1.43)*sin(27.*p.y-clock*1.83);
    float broad=sin(10.*p.x+8.*p.y+clock*2.6)+sin(17.*p.y-5.*p.x-clock*1.6);
    return broad*.0036+fine*.00215;
 }
 vec2 impact(vec2 p){
    float a=6.2831853/jet.x;
    float t=atan(p.y,p.x);
    float phi=floor(t/a+.5)*a;
    vec2 source=jet.y*vec2(cos(phi),sin(phi));
    float d=length(p-source);
    float band=sin(d*95.-clock*12.+phi*4.)*.5+.5;
    float froth=exp(-d*d*360.)*(.58+.47*cos(50.*d-clock*13.+phi*7.));
    return vec2(.0041*band*exp(-14.*d),froth+.43*band*band*band*exp(-10.*d));
 }
 void main(){
    vec2 p=surface.xz-centre;
    float radius=length(p),t=clock;
    vec2 a=impact(p);
    float h=a.x+field(p);
    vec2 k=vec2(.003,0.);
    float dx=field(p+k)+impact(p+k).x-h;
    float dy=field(p+k.yx)+impact(p+k.yx).x-h;
    vec3 N=normalize(vec3(-dx,.003,-dy));
    vec3 view=normalize(cameraPosition-surface);
    vec3 reflectDir=reflect(-view,N);
    vec2 q=(p+.078*N.xz);
    float theta=atan(q.y,q.x);
    vec2 tile=vec2(theta*10.1859,length(q)*12.);
    vec2 border=abs(fract(tile)-.5);
    float grout=smoothstep(.438,.494,max(border.x,border.y));
    float glint=sin(dot(q,vec2(24.,21.))+t*1.7)+.5*cos(23.*q.x-8.*q.y-t);
    float caustic=exp(-4.*abs(glint+sin(26.*q.y+.93*t)));
    float band=sin(3.1415926*(floor(tile.x)+floor(tile.y))+.6);
    vec3 green=mix(vec3(.026,.127,.116),vec3(.083,.349,.248),.53+.42*band);
    vec3 gold=vec3(.69,.392,.126);
    vec3 base=mix(green,gold,1.-smoothstep(.012,.024,abs(length(q)-jet.z*.76)));
    base=mix(base,vec3(.141,.203,.172),.61*grout);
    base+=vec3(.115,.229,.188)*caustic;
    float sky=smoothstep(.24,.69,reflectDir.y+.12*cos(7.56*reflectDir.x));
    vec3 light=mix(vec3(.36,.22,.127),vec3(.666,.84,.97),sky);
    float fresco=sin(36.*reflectDir.x+12.*reflectDir.z);
    light*=.838+.162*smoothstep(-.78,.31,fresco);
    float fres=.104+.635*pow(1.-max(0.,dot(N,view)),3.1);
    vec3 c=mix(base,light,fres);
    float sun=max(0.,dot(reflectDir,normalize(vec3(.68,.72,-.3))));
    c+=vec3(1.,.79,.57)*(pow(sun,104.)*.92+pow(sun,16.)*.06);
    c+=a.y*vec3(.484,.647,.654);
    c*=.45+.55*smoothstep(0.,.12,min(jet.z-radius,radius-jet.w));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
 }`
export function springWater(space:Workshop,origin:P,spray:T.Mesh){
 const time={value:0}
 for(const [y,r,count,d,start] of [[.624,.986,16,.877,.235],[1.425,.6,8,.443,.119]]){
   const geo=new T.CircleGeometry(r,80).rotateX(-PI/2)
   const material=new T.ShaderMaterial({vertexShader:waterVertex,fragmentShader:waterFragment,
     uniforms:{clock:time,centre:{value:new T.Vector2(origin[0],origin[2])},jet:{value:new T.Vector4(count,d,r,start)}}})
   const pool=new T.Mesh(geo,material)
   pool.name='Fountain · impact rings and mosaic'
   pool.position.fromArray(origin);pool.position.y+=y;space.group.add(pool)
 }
 spray.material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{clock:time},
   vertexShader:waterVertex.replace('varying vec3 surface;','varying vec3 surface,N;').replace('surface=(modelMatrix','N=mat3(modelMatrix)*normal;surface=(modelMatrix'),
   fragmentShader:`varying vec3 surface,N;
    uniform float clock;
    void main(){
      vec3 V=normalize(cameraPosition-surface);
      vec3 n=normalize(N);
      float glint=pow(abs(dot(normalize(vec3(.42,.55,.71)+V),n)),14.);
      float a=.5+.5*sin(83.*surface.y+4.*sin(surface.z*21.)+clock*14.);
      float edge=pow(1.-abs(dot(V,n)),2.);
      float visibility=clamp(.21+edge*.71+.22*a+.49*glint,.02,.94);
      gl_FragColor=vec4(vec3(.274,.587,.635)+vec3(.54,.398,.281)*(glint+edge+.33*a),visibility);
      #include <colorspace_fragment>
    }`
 })
 space.ticks.push(t=>time.value=t)
}
