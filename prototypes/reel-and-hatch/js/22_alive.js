import"./21_solid.js";import{PIER}from"./05_data.js";import{W}from"./20_world.js";import{CAM,GAME,PLAYER}from"./70_play.js";import{CUT}from"./78_cut.js";import{TOUR}from"./78a_intro.js";import{RENDER}from"./90_boot.js";import{THREE}from"./holder.js";const ALIVE={t:{value:0},base:{value:0},feet:{value:-1e9},cut:{value:new THREE.Vector4(0,0,0,0)},mats:new Map,signs:[],glass:[],rings:[],boards:[]},ALIVE_ROCK="0.02";ALIVE.rock=+ALIVE_ROCK;const ALIVE_GLSL=`
vec4 alW = modelMatrix * vec4(transformed, 1.0);
#ifdef USE_INSTANCING
alW = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
#endif
vec4 alC = modelMatrix * vec4(alPiv.xyz, 1.0);
#ifdef USE_INSTANCING
alC = modelMatrix * instanceMatrix * vec4(alPiv.xyz, 1.0);
#endif
float alP = alC.x * 0.31 + alC.z * 0.23, alA = sin(uAlT * 1.6 + alP) * `+ALIVE_ROCK+" * alPiv.w, alB = cos(uAlT * 1.3 + alP * 1.3) * "+ALIVE_ROCK+` * 0.7 * alPiv.w;
vec3 alQ = transformed - alPiv.xyz; float alCa = cos(alA), alSa = sin(alA), alCb = cos(alB), alSb = sin(alB);
alQ = vec3(alQ.x * alCa - alQ.y * alSa, alQ.x * alSa + alQ.y * alCa, alQ.z);
alQ = vec3(alQ.x, alQ.y * alCb - alQ.z * alSb, alQ.y * alSb + alQ.z * alCb);
transformed = alPiv.xyz + alQ;
vAlY = alW.y;
vec4 alV = modelViewMatrix * vec4(transformed, 1.0);
#ifdef USE_INSTANCING
alV = modelViewMatrix * instanceMatrix * vec4(transformed, 1.0);
#endif
vAlD = -alV.z;
`,CUT_GLSL=`
if (uCut.w > 0.0 && vAlY > max(uAlB + 0.25, uFeet + 0.3)) {
  float cr = length(gl_FragCoord.xy - uCut.xy) / uCut.w;
  float cf = gl_FragCoord.z < uCut.z ? (1.0 - smoothstep(0.55, 1.0, cr)) * 0.88 : 0.0;
  cf = max(cf, 1.0 - smoothstep(1.4, 3.4, vAlD));
  vec2 bq = mod(floor(gl_FragCoord.xy), 4.0); float bay = (mod(bq.x * 2.0 + bq.y * 3.0, 4.0) * 4.0 + mod(bq.x + bq.y * 2.0, 4.0) + 0.5) / 16.0;
  if (bay < cf) discard;
}
`,RIM_GLSL=`
float rimK = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
outgoingLight += rimK * (0.16 * diffuseColor.rgb + 0.05);
`;function aliveMat(m){if(ALIVE.mats.has(m))return ALIVE.mats.get(m);const c=m.clone(),ob=m.onBeforeCompile,key=m.customProgramCacheKey?m.customProgramCacheKey():"";return c.onBeforeCompile=(sh,r)=>{ob&&ob.call(c,sh,r),sh.uniforms.uAlT=ALIVE.t,sh.uniforms.uAlB=ALIVE.base,sh.uniforms.uCut=ALIVE.cut,sh.uniforms.uFeet=ALIVE.feet,sh.vertexShader=`uniform float uAlT, uAlB;
attribute vec4 alPiv;
varying float vAlY, vAlD;
`+sh.vertexShader.replace("#include <morphtarget_vertex>",ALIVE_GLSL+"#include <morphtarget_vertex>"),sh.fragmentShader=`uniform float uAlB, uFeet;
uniform vec4 uCut;
varying float vAlY, vAlD;
`+sh.fragmentShader.replace("#include <clipping_planes_fragment>","#include <clipping_planes_fragment>"+CUT_GLSL),m.isMeshToonMaterial&&(sh.fragmentShader=sh.fragmentShader.replace("#include <opaque_fragment>",RIM_GLSL+"#include <opaque_fragment>"))},c.customProgramCacheKey=()=>key+"alive",c.userData.alive=!0,ALIVE.mats.set(m,c),c}function aliveWorld(scene){ALIVE.base.value=PIER.DECK_Y,scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh)return;const m=o.material;if(m.isMeshToonMaterial||m.isMeshBasicMaterial&&m.side===THREE.BackSide&&o.geometry.attributes.onormal){o.geometry.attributes.alPiv||o.geometry.setAttribute("alPiv",new THREE.BufferAttribute(new Float32Array(o.geometry.attributes.position.count*4),4)),o.material=aliveMat(m);return}if(m.isMeshBasicMaterial&&m.map&&o.parent!==scene){ALIVE.boards.push(o);return}if(m.isMeshBasicMaterial&&m.map&&!(o.parent&&o.parent.isMesh&&o.parent.material===m)){o.userData.al={rz:o.rotation.z,py:o.position.y,ph:ALIVE.signs.length*1.7},ALIVE.signs.push(o);return}m.isMeshBasicMaterial&&m.transparent&&(m.side===THREE.DoubleSide||o.userData.glass)&&ALIVE.glass.push(o)});for(const s of W.spots)s.ring&&ALIVE.rings.push(s.ring)}const _acV=new THREE.Vector3,_acB=new THREE.Vector2;function aliveCut(){const C=ALIVE.cut.value,c=CAM.cam;if(!(GAME.phase==="play"||GAME.phase==="tour"&&TOUR.landing)||!c||!PLAYER.C){C.w=0;return}/* see-through only for what stands above the hero's feet: the floor the hero stands on (treadmill deck, trims) never dithers */ALIVE.feet.value=PLAYER.pos.y;RENDER.getDrawingBufferSize(_acB),_acV.set(PLAYER.pos.x,PLAYER.pos.y+1,PLAYER.pos.z).project(c);const d=c.position.distanceTo(PLAYER.pos),px=2.2/(2*d*Math.tan(c.fov*Math.PI/360))*_acB.y;C.set((_acV.x*.5+.5)*_acB.x,(_acV.y*.5+.5)*_acB.y,_acV.z*.5+.5-4e-4,Math.max(40,px))}let _abV=null,_abQ=null;function aliveBoards(){const c=CAM.cam,on=GAME.phase==="play"&&!CUT.on&&!!c;if(on&&!_abV){_abV=new THREE.Vector3,_abQ=new THREE.Vector3;const own=new Set;for(const G of(W.gateSigns||[]).concat(W.farmSign?[W.farmSign]:[]))for(const m of G.m)own.add(m);ALIVE.boards=ALIVE.boards.filter(o=>!own.has(o.material))}for(let i=0;i<ALIVE.boards.length;i++){const o=ALIVE.boards[i],g=o.geometry;let near=!1;if(on&&g){const u=o.userData;u.abInv||(o.updateWorldMatrix(!0,!1),g.boundingBox||g.computeBoundingBox(),u.abInv=o.matrixWorld.clone().invert()),_abV.copy(c.position).applyMatrix4(u.abInv),g.boundingBox.clampPoint(_abV,_abQ),_abQ.applyMatrix4(o.matrixWorld),near=_abQ.distanceToSquared(c.position)<9}near&&!o.userData.abHid?o.material.visible&&(o.material.visible=!1,o.userData.abHid=!0):!near&&o.userData.abHid&&(o.material.visible=!0,o.userData.abHid=!1)}}function aliveUpdate(t){ALIVE.t.value=t,aliveCut(),aliveBoards();for(let i=0;i<ALIVE.signs.length;i++){const o=ALIVE.signs[i],a=o.userData.al;o.visible&&(o.rotation.z=a.rz+Math.sin(t*1.3+a.ph)*.025,o.position.y=a.py+Math.sin(t*1.7+a.ph)*.03)}for(let i=0;i<ALIVE.glass.length;i++)ALIVE.glass[i].material.opacity=.16+.05*Math.sin(t*1.1+i);W.lampGlow&&W.lampGlow.material.color.setScalar(.82+.18*Math.sin(t*2.2)),W.clouds&&(W.clouds.rotation.y=t*.004);for(let i=0;i<ALIVE.rings.length;i++){const r=ALIVE.rings[i];r.rotation.z=t*.6+i,r.scale.setScalar(1+.04*Math.sin(t*3+i))}}export{ALIVE,ALIVE_GLSL,ALIVE_ROCK,CUT_GLSL,RIM_GLSL,_abQ,_abV,_acB,_acV,aliveBoards,aliveCut,aliveMat,aliveUpdate,aliveWorld};
