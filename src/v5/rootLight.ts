import type * as T from 'three'

// Final light response of the very short temple wisps and the radial
// parting. All weights are in strand space, so they cannot crawl when the
// camera moves. Keep the centre lines identical to the Blender bake.
const softRoot=`
 #if CURL == 0
  if(clump==4){
    float bank=(1.-smoothstep(.007,.017,abs(p.x+.0197)))*smoothstep(.045,.055,p.z);
    float emerge=smoothstep(.037+.088*rng.x,.135+.124*rng.y,t);
    float plume=(.013+1.19*emerge)*(.28+.64*rng.z);
    strength*=mix(1.,plume,bank);
    pigment=mix(pigment,vec3(.136,.067,.039),.53*bank*(1.-emerge));
  }
  if(clump==3){
    float baby=smoothstep(.008,.19+.15*rng.x,t);
    strength*=(.24+.76*baby)*(.46+.41*rng.z);
    pigment=mix(pigment,vec3(.102,.042,.024),.31+.27*(1.-baby));
  }
 #endif
`
const blendFine=`
 #if MOVING == 0
   float partVeil=(1.-smoothstep(7.,15.,abs(scalpPoint.x+19.7)))*smoothstep(42.,55.,scalpPoint.z);
   coverage*=1.-partVeil*(1.-smoothstep(.126,.306,fibreUV.y));
 #endif
`
export function finishRoots(m:T.ShaderMaterial){
 if(m.name==='Velours · fine hair'&&!m.vertexShader.includes('float emerge=')){
    m.vertexShader=m.vertexShader.replace('lens=vec4(position.y',softRoot+'lens=vec4(position.y')
 }
 if(m.name==='SableSilk'&&!m.fragmentShader.includes('float partVeil=')){
    m.fragmentShader=m.fragmentShader.replace('if(coverage<.014)',blendFine+'if(coverage<.014)')
 }
}
