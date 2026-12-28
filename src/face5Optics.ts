// Millimetre profiles fitted to the neutral glTF LidMargin and Meniscus,
// centered on each globe. The lid moves in head space, the pigment in eye
// space. The specular reflections remain fixed to the actual room and view.
export const cornea=`
 vec3 mm=orbBasis*(scanPoint*1000.);
 float x=mm.x*orbSide/12.04;
 float x2=x*x;
 float edge=1.-smoothstep(.44,1.19,abs(x));
 float top=4.54+.58*x-3.91*x2-.79*x2*x2;
 float bottom=-4.88+.91*x+4.15*x2-1.18*x2*x2;
 float opening=top-bottom;
 top+=(-2.61*lidState.y+2.12*lidState.z-3.72*lidState.w)*(.39+.61*edge);
 bottom+=(1.94*lidState.y+.73*lidState.z-1.29*lidState.w)*(.21+.79*edge);
 top-=(opening+.09)*lidState.x;
 bottom+=(.24-.83*x2)*lidState.x;
 float fromTop=top-mm.y;
 float fromBottom=mm.y-bottom;
 float lateral=smoothstep(.42,1.08,abs(x));
 float lid=1.-smoothstep(-.28,5.37,fromTop);
 float lower=1.-smoothstep(-.21,2.27,fromBottom);
 float shade=(1.-.633*lid)*(1.-.234*lower)*(1.-.337*lateral);
 float visible=smoothstep(-.12,1.13,min(fromTop,fromBottom))*(1.-smoothstep(.69,.96,lidState.x));
 vec3 softbox=normalize(vec3(-.41,.406,1.)+.16*stageKey);
 vec3 kick=normalize(vec3(.43,.087,.88)+.18*stageEdge);
 vec3 H=normalize(V+softbox);
 vec3 H2=normalize(V+kick);
 vec2 offset=normal.xy-H.xy;
 float pixel=max(.0007,.5*(fwidth(offset.x)+fwidth(offset.y)));
 vec2 o=mat2(.966,-.259,.259,.966)*offset;
 float horizon=smoothstep(.49,.92,normal.z);
 // A broad window reflection, a small split in the diffuser, and a weaker
 // return from the opposite wall. Maintain brightness at low pixel coverage.
 float sharpness=clamp(.046/pixel,.11,1.);
 vec2 pane=o/(vec2(.063,.047)+.48*pixel);
 float glint=exp(-.99*dot(pane,pane)-.48*dot(pane*pane,pane*pane));
 glint*=1.-.57*sharpness*(1.-smoothstep(.0,.24,abs(pane.x-.385)));
 float halo=exp(-153.*dot(o,o));
 vec2 returnPoint=(normal.xy-H2.xy)/(.030+pixel*.36);
 float secondary=exp(-dot(returnPoint,returnPoint));
 vec3 reflectors=(vec3(.98,.997,1.)*(1.42*glint*sharpness+.057*halo)
                 +mix(vec3(.154),edgeTint,.126)*secondary*sharpness)*horizon;
 vec3 roomGlare=vec3(0.);
 #ifdef USE_ENVMAP
   roomGlare=min(vec3(1.35),getIBLRadiance(V,normal,.123));
 #endif
 float skylight=exp(-5.3*o.x*o.x-73.*o.y*o.y)*horizon;
 reflectors+=vec3(.032,.044,.056)*skylight+roomGlare*.022;
 reflectors*=visible*(1.-.27*lid);
`

export const pigment=`
 // Refract the viewing ray through the curved front surface. Its virtual
 // pigment plane is recessed by at most 1.77 mm and joins the limbus.
 vec3 surface=normalize(vec3(scanPoint.xy*vec2(1.,1.034),scanPoint.z-.0024));
 vec3 refracted=refract(-normalize(viewInOrb),surface,1./1.376);
 vec2 disk=vec2(scanPoint.x,scanPoint.y/.967)/.006086;
 float rr=dot(disk,disk);
 vec2 q=disk+.291*max(0.,1.-rr)*refracted.xy/max(.45,-refracted.z);
 float r=max(.0001,length(q));
 float theta=atan(q.y,q.x);
 float px=max(.0014,max(fwidth(q.x),fwidth(q.y)));
 float detail=1.-smoothstep(.033,.126,px);
 float fine=1.-smoothstep(.011,.043,px);
 float pupil=.392+.087*pupilDilation;
 float stroma=clamp((r-pupil)/(1.-pupil),0.,1.);
 vec2 ray=q/r;
 float spiral=theta+.017*sin(9.*theta+2.*stroma)+.014*sin(4.*theta-6.*stroma);
 float radial=.5+.206*cos(spiral*27.+3.1*stroma)+.127*sin(theta*15.-stroma*6.);
 radial+=.126*detail*sin(spiral*69.+3.6*stroma)+.101*fine*sin(spiral*129.-8.2*stroma);
 float ringR=.259+.052*cos(11.*theta)+.032*sin(19.*theta)+.017*cos(27.*theta);
 float collar=1.-smoothstep(.018,.061+px,abs(stroma-ringR));
 vec3 scan=base;
 #ifdef USE_MAP
   // Contract and expand the same photographed fibres with the pupil.
   vec2 uvIris=.5+vec2(.48,-.48)*ray*(.162+.837*stroma);
   scan=texture2D(map,uvIris).rgb;
 #endif
 float natural=dot(scan,vec3(.29,.58,.13));
 vec3 hazel=vec3(.021,.030,.019)+natural*vec3(.526,.578,.341);
 vec3 amber=vec3(.037,.019,.009)+scan*vec3(.779,.695,.436);
 vec3 iris=mix(amber,hazel,smoothstep(.082,.594,stroma+.135*(radial-.5)));
 iris*=.585+.812*radial;
 iris+=vec3(.044,.024,.008)*collar*(.23+.77*detail);
 float scatter=clamp(.48-.79*q.y-.28*q.x,0.,1.);
 iris*=.676+.58*scatter;
 iris*=.87+.13*smoothstep(.04,.21,stroma);
 iris*=1.-.78*smoothstep(.648,.985,stroma);
 iris=mix(vec3(.0027,.0021,.0032),iris,smoothstep(pupil-.038-.43*px,pupil+.024+.43*px,r));
 iris=mix(iris,vec3(.019,.021,.018),smoothstep(.929,1.,r));
 float lensGlow=exp(-69.*(r-.709)*(r-.709))*smoothstep(.04,.83,-q.y);
 outgoingLight=(iris+vec3(.025,.034,.020)*lensGlow)*shade+reflectors;
`

export const sclera=`
 float radius=length(scanPoint.xy)*1000.;
 float rimFade=smoothstep(6.06,7.38,radius);
 vec3 ivory=base*vec3(.848,1.013,1.119)*(.84+.152*max(0.,dot(normal,key)));
 // A few softly branched peripheral vessels, filtered in globe coordinates.
 vec2 globe=scanPoint.xy*1000.;
 float signX=globe.x>0.?1.:-1.;
 float vein=globe.y+.52*sin(globe.x*.69+signX)+.13*sin(globe.x*2.83)+.061*sin(globe.y*4.73);
 float tube=abs(fract(vein*.512+signX*.3)-.5);
 float capillaries=(1.-smoothstep(.009,.059,tube))*(1.-smoothstep(.076,.29,fwidth(vein)));
 capillaries*=smoothstep(6.64,10.8,radius)*(.49+.49*sin(1.53*globe.y-.62*globe.x));
 ivory*=1.-capillaries*vec3(.038,.167,.126);
 vec3 corners=mix(vec3(1.),vec3(.981,.699,.652),lateral);
 vec3 color=mix(vec3(.025,.028,.024),ivory*corners,rimFade);
 // Subtle moisture at the lower lid and the inner corner of the eye.
 float dew=(1.-smoothstep(.03,.74,abs(fromBottom-.19)))*smoothstep(.22,.67,abs(x));
 outgoingLight=color*shade+reflectors*.82+vec3(.058,.05,.043)*dew;
`
