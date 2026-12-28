// Small expression creases belong to the rest surface, rather than the
// screen. Their height gradients bend the dermal and oil lobes together.
// Distances are in millimetres. Each line fades out below pixel resolution.
export const creases=`
 float scaleMM=max(fwidth(mm.x),fwidth(mm.y));
 float lineDetail=frontal*(1.-smoothstep(.38,1.19,scaleMM));
 float hemi=smoothstep(-12.,12.,mm.x);
 float sideKey=2.*hemi-1.;
 float joy=fcEmotion.x+sideKey*fcDelta.z;
 float squeeze=fcEmotion.y+sideKey*fcDelta.y;
 float arch=mix(fcEmotion.w,fcEmotion.z,hemi);
 float blink=fcPose.x+sideKey*fcDelta.x;
 float sideKnit=fcMuscles.y;
 float outerPucker=fcMuscles.w;
 float pressure=fcMuscles.z;
 float under=mm.y-1619.05-.0117*(xy.x-31.7)*(xy.x-31.7)-.11*sin(.63*mm.x);
 float bagDepth=spot(xy,vec2(34.,1619.),vec2(11.2,4.1));
 float crinkle=bagDepth*exp(-under*under/.89)*(.024+.123*squeeze+.017*joy);
 float outerLine=mm.y-1628.51+.28*(xy.x-46.)-.32*sin(.372*xy.x+hemi);
 float fan=spot(xy,vec2(48.8,1627.),vec2(4.93,3.8))*(1.-.47*blink);
 crinkle+=fan*(exp(-outerLine*outerLine/.23)+.61*exp(-pow(abs(outerLine+1.21+.19*(xy.x-46.)),2.)/.26))
           *(.015+.079*joy+.086*squeeze);
 float frownPinch=xy.x-4.93-.014*(mm.y-1647.)*(mm.y-1647.)-.38*hemi;
 float browLines=spot(xy,vec2(5.,1646.),vec2(9.8,7.5))*exp(-frownPinch*frownPinch/.56)*.101*sideKnit;
 float furrow=mm.y-1661.4-.0032*mm.x*mm.x+.29*sin(.19*mm.x);
 browLines+=spot(xy,vec2(18.,1663.),vec2(19.,6.6))*(.081*arch)*exp(-furrow*furrow/.65);
 float mouthCurve=xy.x-25.12+.34*(mm.y-1569.)+.0041*(mm.y-1576.)*(mm.y-1576.);
 float groove=spot(xy,vec2(22.,1579.2),vec2(8.65,12.3))*exp(-mouthCurve*mouthCurve/2.53)
            *(.023+.144*joy+.017*pressure);
 float dimple=spot(xy,vec2(24.6,1566.4),vec2(1.46,2.39))*.129*joy;
 float cupidsBow=1566.14+1.49*smoothstep(9.,22.,xy.x)+.84*exp(-pow(abs(xy.x-7.)*.215,2.));
 float lipMask=spot(xy,vec2(0.,1565.6),vec2(16.6,6.9))*frontal;
 float foldY=mm.y-cupidsBow;
 float verticalLine=sin(5.31*mm.x+.193*foldY+.51*sin(2.97*mm.x));
 float lipFold=.018*verticalLine*(1.-smoothstep(.114,.453,scaleMM))*lipMask*(1.+.37*outerPucker-.43*pressure);
 float relief=-(crinkle+browLines+groove+dimple)*lineDetail+lipFold;
 vec3 dx=dFdx(-vViewPosition*1000.);
 vec3 dy=dFdy(-vViewPosition*1000.);
 vec3 tangX=cross(dy,normal),tangY=cross(normal,dx);
 float projectedArea=dot(dx,tangX);
 vec3 slope=sign(projectedArea)*(tangX*dFdx(relief)+tangY*dFdy(relief))/max(.0001,abs(projectedArea));
 normal=normalize(normal-clamp(slope,vec3(-.21),vec3(.21)));
`

export const flesh=`
 // Thin areas scatter more light near the terminator. Compression reveals
 // a little colour across the cheek and beside the brows and lip corners.
 float transmitted=max(0.,dot(-normal,normalize(stageEdge)));
 float translucent=spot(xy,vec2(11.6,1595.),vec2(8.,6.2))*frontal
                 +spot(xy,vec2(64.,1607.),vec2(14.,20.))*smoothstep(-54.,-15.,mm.z);
 result+=vec3(.095,.021,.008)*transmitted*translucent;
 result*=1.-vec3(.53,.84,.93)*lineDetail*(crinkle+browLines+groove+dimple);
 float apple=spot(xy,vec2(42.4,1608.6),vec2(19.9,12.54))*frontal*(.38+.39*joy+.4*squeeze);
 result*=1.+vec3(.066,-.073,-.044)*apple;
 // A very thin band of moisture follows the lower lip. Specular width
 // increases toward the mouth corners and disappears as the lips compress.
 float balm=exp(-pow(abs((foldY+3.46+.34*sin(mm.x*.68))*.688),2.))*lipMask;
 float wetness=(.061+.024*outerPucker-.046*pressure)*balm;
 result+=wetness*pow(max(0.,dot(normal,normalize(k+V))),9.)*vec3(1.,.81,.76);
 float cupid=spot(xy,vec2(5.7,1574.35),vec2(6.13,1.57))*frontal;
 result+=.023*cupid*vec3(1.,.861,.733)*max(0.,d);
 float sealed=exp(-pow(abs(foldY*.91),2.))*lipMask;
 result*=1.-sealed*vec3(.138,.191,.213)*(.76+.59*pressure);
 // Counter-colour in the shadow below the eye, preserving the lash line.
 float rimDew=spot(xy,vec2(32.,1623.7),vec2(14.,1.67))*frontal;
 result+=vec3(.018,.012,.011)*rimDew*(1.-.4*blink);
 float lidCatch=spot(xy,vec2(33.,1636.),vec2(15.5,3.27))*frontal;
 result+=vec3(.029,.019,.016)*lidCatch*(.35+.65*pow(gloss,9.));
`
