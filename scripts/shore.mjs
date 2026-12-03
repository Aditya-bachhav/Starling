// A small, articulated Three.js set. Project its triangles into a dithered canvas
// so the same moving footer also works on devices using the river's 2D fallback.
import * as T from '../vendor/three.module.min.js'
import {createSchool,MOBILE_FISH_SCALE} from './river.mjs'
const v=(x,y,z)=>new T.Vector3(x,y,z)
const saturate=x=>Math.max(0,Math.min(1,x))
const smooth=x=>{x=saturate(x);return x*x*(3-2*x)}
export function createShore(canvas,modelCanvas){
 const mobile=matchMedia('(max-width: 640px)')
 const ctx=canvas.getContext('2d'),root=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.05,100)
 const gl=modelCanvas.getContext('webgl2',{alpha:true,antialias:true})
 const gpu=gl?new T.WebGLRenderer({canvas:modelCanvas,context:gl,alpha:true,antialias:true}):null
 if(gpu)gpu.setClearColor(0,0)
 else modelCanvas.hidden=true
 const materials=new Map()
 const land=new Set(['rock','basalt','gravel','reed'])
 const tackle=new Set(['rod','brass','metal'])
 const catchColors=new Set(['fish','fin','eye'])
 const sceneReveal={value:0},pixelRatio={value:1}
 function material(color){
  if(materials.has(color))return materials.get(color)
  const rgb=palette[color].map(x=>x/255)
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:{
   ink:{value:new T.Vector3(...rgb)},reveal:catchColors.has(color)?{value:1}:sceneReveal,pixelRatio},
   vertexShader:`varying vec3 world;void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`uniform vec3 ink;uniform float reveal,pixelRatio;varying vec3 world;
   void main(){
    if(reveal<.001) discard;
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    float light=.5+.5*dot(n,normalize(vec3(-.7,.5,-.3)));
    vec2 pitch=vec2(5.,4.5)*pixelRatio;
    float distanceToDot=length(mod(gl_FragCoord.xy,pitch)-pitch*.5);
    float radius=pixelRatio*(1.04+.44*light+.15*ink.r);
    ${tackle.has(color)?'':'if(distanceToDot>radius)discard;'}
    ${catchColors.has(color)?'gl_FragColor=vec4(1.,.91,.78,1.);':
      'gl_FragColor=vec4(ink*(.68+.47*light),reveal);'}
   }`})
  materials.set(color,mat);return mat
 }
 const models=[],faces=[],ink=new Map(),sun=v(-.7,.5,-.3).normalize()
 const palette={
  basalt:[45,48,55],gravel:[86,69,61],rock:[113,87,66],reed:[66,58,49],
  pants:[36,49,56],boots:[25,34,41],coat:[62,74,69],cuff:[75,67,55],
  vest:[32,44,47],seam:[170,146,108],skin:[227,182,129],shadow:[69,62,59],
  cap:[39,50,57],brass:[174,135,78],metal:[168,164,139],rod:[50,50,47],
  fish:[167,168,143],fin:[107,119,109],eye:[35,43,46]}
 let seed=91
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function group(parent=root){const g=new T.Group();parent.add(g);return g}
 function model(geometry,color,parent=root){
  const obj=gpu?new T.Mesh(geometry,material(color)):new T.Object3D();parent.add(obj)
  const coords=geometry.attributes.position,idx=geometry.index
  const m={obj,coords,world:Array.from({length:coords.count},()=>v(0,0,0)),projected:new Float64Array(coords.count*3)}
  models.push(m)
  for(let i=0;i<(idx?idx.count:coords.count);i+=3){
   const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2
   faces.push({m,a,b,c,color,depth:0})
  }
  return obj
 }
 function ell(parent,point,scale,color,seg=10){
  const o=model(new T.SphereGeometry(1,seg,6),color,parent)
  o.position.set(...point);o.scale.set(...scale);return o
 }
 const axis=v(0,1,0),dir=v(0,0,0)
 function span(o,a,b){
  dir.subVectors(b,a);o.scale.y=dir.length()
  o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(axis,dir.normalize())
 }
 function limb(parent,a,b,r1,r2,color,n=9){
  const o=model(new T.CylinderGeometry(r2,r1,1,n),color,parent)
  span(o,v(...a),v(...b));return o
 }
 function shape(parent,points,index,color){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex(index)
  return model(g,color,parent)
 }
 // A tapered bank with a low shelf at the waterline and irregular facets inland.
 const coast=[],bank=[]
 for(let i=0;i<=18;i++){
  const z=-9+i*.72,edge=-1.35+.6*Math.sin(z*.63)+.14*Math.cos(z*2)
  coast.push([edge,-.17,z],[edge+.38,.018,z],[edge+1.15,.12+rand()*.045,z],[9,.22,z])
  if(i)for(let j=0;j<3;j++){const a=4*i+j;bank.push(a-4,a,a-3,a,a+1,a-3)}
 }
 shape(root,coast,bank,'gravel')
 for(let i=0;i<39;i++){
  const z=-3+rand()*5,x=-1.35+.6*Math.sin(z*.63)+.14*Math.cos(z*2)+rand()*.9
  const s=.036+rand()*.11
  const o=model(new T.IcosahedronGeometry(1,0),i%3?'rock':'basalt')
  o.position.set(x,.004,z);o.scale.set(1.6*s,.64*s,s);o.rotation.y=rand()*6
 }
 const stalks=[],blades=[]
 for(let i=0;i<100;i++){
  const z=-3+rand()*5,x=1.8+rand()*3,h=.09+rand()*.38,n=stalks.length
  stalks.push([x,.15,z],[x+.019,.15,z],[x-.075,.15+h,z]);blades.push(n,n+1,n+2)
 }
 shape(root,stalks,blades,'reed')
 const man=group();man.position.set(.51,.16,0);man.rotation.y=-.32
 const torso=group(man);torso.position.y=.91
 const legs=[]
 for(const side of [-1,1]){
  const x=side*.17,z=side*.16,hip=v(x,.88,z*.35),knee=v(x+side*.055,.47,z+.12),ankle=v(x+side*.10,.13,z)
  const thigh=limb(man,hip.toArray(),knee.toArray(),.134,.103,'pants')
  const shin=limb(man,knee.toArray(),ankle.toArray(),.103,.077,'pants')
  const joint=ell(man,knee.toArray(),[.102,.106,.102],'pants')
  legs.push({side,hip,knee,ankle,thigh,shin,joint})
  limb(man,[ankle.x,.07,z],[ankle.x,.24,z],.089,.097,'boots')
  ell(man,[ankle.x-.024,.06,z+.061],[.108,.068,.167],'boots')
 }
 // Sectioned garments keep a shoulder yoke, a waist and a weighted hem in profile.
 function garment(rows,color){
  const points=[],indices=[],sides=16
  for(const [height,width,depth,offset] of rows){
   for(let i=0;i<sides;i++){
    const angle=i*2*Math.PI/sides,front=Math.cos(angle)
    points.push([width*Math.sin(angle),height,offset+depth*front])
    const j=points.length-1,k=i===sides-1?j-sides+1:j+1
    if(j>=sides)indices.push(j,k,j-sides,k,k-sides,j-sides)
   }
  }
  return shape(torso,points,indices,color)
 }
 garment([[-.075,.208,.14,.012],[-.05,.224,.15,.015],[.04,.222,.145,.01],[.24,.234,.154,0],[.407,.258,.145,0],[.457,.22,.126,0],[.505,.115,.103,.005]],'coat')
 garment([[.035,.227,.153,.014],[.076,.233,.158,.014],[.27,.249,.166,.008],[.414,.26,.149,.006],[.48,.165,.116,0],[.51,.119,.103,0]],'vest')
 garment([[.478,.128,.105,.008],[.54,.142,.107,0],[.563,.128,.101,0]],'cuff')
 limb(torso,[.006,.056,.173],[.006,.401,.165],.005,.004,'seam',6)
 for(const side of [-1,1]){
  shape(torso,[[.014*side,.405,.166],[.118*side,.506,.086],[.156*side,.438,.123],[.056*side,.359,.164]],[0,1,2,0,2,3],'cuff')
 }
 for(const x of [-.145,.145]){
  ell(torso,[x,.235,.15],[.085,.075,.023],'coat')
  limb(torso,[x-.065,.284,.166],[x+.065,.281,.166],.014,.012,'seam')
 }
 const head=group(torso);head.position.set(-.045,.54,.015);head.rotation.y=-.92
 ell(head,[0,.112,0],[.122,.154,.111],'skin',14)
 ell(head,[0,.043,.049],[.094,.073,.083],'shadow')
 ell(head,[0,.12,.101],[.032,.034,.039],'skin')
 ell(head,[-.114,.10,-.012],[.024,.036,.018],'skin')
 ell(head,[0,.213,-.009],[.132,.094,.126],'cap',14)
 const bill=ell(head,[0,.190,.089],[.136,.013,.113],'cap',18)
 bill.rotation.x=.12
 ell(head,[0,.166,-.036],[.12,.063,.089],'shadow',14)
 for(const side of [-1,1]){
  limb(head,[.028*side,.15,.102],[.074*side,.146,.083],.006,.004,'shadow',6)
  ell(head,[.049*side,.134,.099],[.007,.004,.004],'shadow',7)
 }
 // The rod hand is on the high arm, the catch hand reaches across the body.
 const catchArm=group(torso);catchArm.position.set(-.207,.417,.065)
 ell(catchArm,[0,0,0],[.11,.108,.102],'coat')
 ell(catchArm,[-.185,-.191,.043],[.084,.086,.081],'coat')
 limb(catchArm,[0,0,0],[-.185,-.191,.043],.101,.083,'coat')
 const forearm=group(catchArm);forearm.position.set(-.185,-.191,.043)
 limb(forearm,[0,0,0],[-.235,.110,.140],.085,.06,'coat')
 limb(forearm,[-.209,.098,.123],[-.261,.125,.158],.066,.058,'cuff')
 const grip=group(forearm);grip.position.set(-.293,.140,.167)
 ell(grip,[0,0,0],[.073,.048,.052],'skin')
 ell(grip,[-.041,.007,-.021],[.031,.036,.021],'skin')
 const thumb=ell(grip,[-.038,-.015,.007],[.022,.032,.019],'skin')
 thumb.rotation.z=-.54
 for(let i=0;i<4;i++)ell(grip,[-.045+i*.019,-.021,.042],[.014,.03,.018],'skin',7)
 const rodArm=group(torso);rodArm.position.set(.215,.415,0)
 ell(rodArm,[0,0,0],[.11,.108,.102],'coat')
 ell(rodArm,[.15,-.12,.03],[.084,.086,.081],'coat')
 limb(rodArm,[0,0,0],[.15,-.12,.03],.105,.078,'coat')
 limb(rodArm,[.15,-.12,.03],[.137,.136,.125],.084,.062,'coat')
 ell(rodArm,[.14,.17,.137],[.057,.072,.047],'skin')
 const rodPoints=[[.18,.005,.17],[.14,.174,.14],[.02,.57,.13],[-.21,.91,.12],[-.52,1.10,.105],[-.88,1.17,.09],[-1.15,1.12,.09]]
 const rodLinks=[],guides=[]
 const rodCurve=new T.CatmullRomCurve3(rodPoints.map(p=>v(...p)))
 const rodSamples=rodCurve.getSpacedPoints(24)
 for(let i=1;i<rodSamples.length;i++){
  const thickness=.017-.013*i/24
  rodLinks.push(limb(rodArm,rodSamples[i-1].toArray(),rodSamples[i].toArray(),thickness+.0005,thickness,i<3?'cuff':'rod',6))
  if(i%6===0){
   const guide=model(new T.TorusGeometry(.015,.003,5,8),'metal',rodArm)
   guides.push({guide,i})
  }
 }
 ell(rodArm,[.177,.085,.17],[.045,.041,.024],'metal')
 const reel=model(new T.TorusGeometry(.030,.005,6,16),'brass',rodArm)
 reel.position.set(.177,.085,.194)
 ell(rodArm,[.177,.085,.198],[.009,.009,.006],'rod')
 limb(rodArm,[.165,.081,.171],[.204,.073,.21],.009,.008,'metal')
 ell(rodArm,[.211,.074,.22],[.017,.014,.016],'cuff')
 const flexed=rodSamples.map(p=>p.clone())
 const tip=group(rodArm);tip.position.set(...rodPoints.at(-1))
 // Use the actual school geometry, with the same nose pivot and caudal wave.
 const fish=group(),source=createSchool(1,{value:new T.Vector2()},{value:new T.Vector2()})
 const fishGeo=source.mesh.geometry,positions=fishGeo.attributes.position,rest=positions.array.slice()
 const tint=fishGeo.attributes.tone,first=faces.length
 const fishMesh=model(fishGeo,'fish',fish);fishMesh.position.z=-.402
 for(const f of faces.slice(first))f.color=tint.getX(f.a)<.11?'eye':tint.getX(f.a)<.48?'fin':'fish'
 if(gpu){
  fishMesh.material=['fish','fin','eye'].map(material)
  fishGeo.clearGroups()
  let last=-1
  for(let i=first;i<faces.length;i++){
   const slot=['fish','fin','eye'].indexOf(faces[i].color)
   if(slot!==last){fishGeo.addGroup((i-first)*3,3,slot);last=slot}
   else fishGeo.groups.at(-1).count+=3
  }
 }
 source.mesh.material.dispose()
 const start=v(0,0,0),mouth=v(0,0,0),rodTip=v(0,0,0),normal=v(0,0,0),edge=v(0,0,0),camPoint=v(0,0,0)
 function screen(pos,w,h){camPoint.copy(pos).project(cam);return [(camPoint.x+1)*w/2,(1-camPoint.y)*h/2]}
 function shade(color,level){
  const key=color+level;if(ink.has(key))return ink.get(key)
  const rgb=palette[color]
  if(tackle.has(color))return 'rgb('+rgb.join(',')+')'
  const tile=document.createElement('canvas');tile.width=10;tile.height=18
  const b=tile.getContext('2d')
  b.fillStyle=catchColors.has(color)?'#ffe8c7':'rgb('+rgb.map(c=>Math.round(c*(.80+.04*level))).join(',')+')'
  for(let column=0;column<2;column++)for(let row=0;row<4;row++){
   b.beginPath();b.arc(2.5+5*column,2.25+4.5*row,1.1+.07*level,0,Math.PI*2);b.fill()
  }
  const pattern=ctx.createPattern(tile,'repeat');ink.set(key,pattern);return pattern
 }
 // Start shader preparation during the underwater approach.
 if(gpu?.compileAsync)gpu.compileAsync(root,cam).catch(()=>{})
 const incoming=new T.Quaternion()
 function render(t,arrival,nx,ny,idPhase,pose){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const ratio=Math.min(devicePixelRatio||1,1.75,Math.sqrt(2300000/(w*h)))
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h)
  const a=smooth(arrival),hold=smooth((arrival-.27)/.65),breath=Math.sin(t*1.27)*.014
  cam.aspect=w/h;cam.fov=44;cam.updateProjectionMatrix()
  const distance=Math.max(3.65,2.48/cam.aspect)
  const heave=(.025*Math.sin(t*.87)+.013*Math.sin(t*1.42))*(1-a)
  cam.position.set(-1.66+.66*a,-.31+.49*a+heave,distance-.23*(1-a))
  cam.lookAt(.03,1.25+.09*a,0);cam.updateMatrixWorld()
  pixelRatio.value=ratio
  sceneReveal.value=smooth((arrival-.27)/.52)
  const pull=Math.sin(t*3.7+idPhase),reaction=hold*(.5+.5*pull)**3
  const brace=.12+.11*(1-hold)+reaction*.042
  torso.position.set(-.06-.035*reaction,.92-brace*.43,.035)
  torso.rotation.set(.17+brace*.48,-.19+.24*hold+.045*Math.sin(t*.91),.11+brace*.46+breath)
  for(const leg of legs){
   leg.hip.y=torso.position.y;leg.hip.x=leg.side*.16+torso.position.x
   leg.knee.z=leg.ankle.z+.13+brace*(leg.side<0?.94:.47)
   leg.knee.y=(leg.hip.y+leg.ankle.y)*.50
   span(leg.thigh,leg.hip,leg.knee);span(leg.shin,leg.knee,leg.ankle);leg.joint.position.copy(leg.knee)
  }
  head.rotation.y=-.91-.24*hold+.04*Math.sin(t*.94)
  catchArm.rotation.y=-.14+.22*hold+.08*reaction
  forearm.rotation.set(.10+.14*reaction,-.17*hold,.27*(1-hold)-.19*hold+.07*reaction)
  grip.rotation.y=.18*hold+.09*reaction
  rodArm.rotation.x=-.18+.25*hold+.055*reaction
  head.rotation.x=.17+.19*hold+.08*Math.sin(t*.87);catchArm.rotation.z=.46*(1-hold)-.12*hold+.09*reaction+breath*.7
  rodArm.rotation.z=.11*(1-hold)+breath*.5
  // The blank loads under the hanging fish and straightens when its weight reaches the hand.
  const load=(1-hold)*(.12+.025*Math.sin(t*8))+.009*Math.sin(t*5)*hold
  for(let i=0;i<flexed.length;i++){
   flexed[i].copy(rodSamples[i]);flexed[i].y-=load*(i/24)**2
   if(i)span(rodLinks[i-1],flexed[i-1],flexed[i])
  }
  for(const {guide,i} of guides){guide.position.copy(flexed[i]);guide.position.z+=.012}
  tip.position.copy(flexed[24]);tip.position.z+=.012
  root.updateMatrixWorld(true)
  mouth.set(-.032,-.024,.023).applyMatrix4(grip.matrixWorld);tip.getWorldPosition(rodTip)
  camPoint.copy(mouth).project(cam)
  const cameraDepth=-edge.copy(mouth).applyMatrix4(cam.matrixWorldInverse).z
  start.set(2*nx-1,1-2*ny,camPoint.z).unproject(cam)
  fish.position.copy(start).lerp(mouth,hold)
  const beat=t*21+idPhase
  const burst=.22+.78*smooth((Math.sin(t*3.7+idPhase)+.45*Math.sin(t*6.1)-.05)/.74)
  fish.rotation.order='YXZ';fish.rotation.set(-1.40+.43*burst*Math.cos(beat),.64+.75*burst*Math.sin(beat*.73),.45*burst*Math.sin(beat*.51))
  incoming.copy(cam.quaternion).multiply(pose.rotation)
  fish.quaternion.slerp(incoming,1-hold)
  const incomingScale=2*cameraDepth*Math.tan(cam.fov*Math.PI/360)*pose.screenScale
  fish.scale.setScalar((1-hold)*incomingScale+hold*.68*(mobile.matches?MOBILE_FISH_SCALE:1))
  for(let i=0;i<positions.count;i++){
   const j=i*3,z=rest[j+2],tail=saturate((.34-z)/.86)
   const bend=tail*tail*burst*hold
   positions.setX(i,rest[j]+(1-hold)*(.136+.23*(pose.strain||0))*tail*tail*Math.sin(pose.phase-4.8*tail)+.44*bend*Math.sin(beat-tail*3.6))
   positions.setY(i,rest[j+1]+.093*bend*Math.sin(beat*.71-tail*2))
   positions.setZ(i,z+.19*bend*Math.sin(beat-tail*3.6)**2)
  }
  positions.needsUpdate=true
  fish.updateMatrixWorld(true)
  // The water plane and its reflected ripples share the model camera's horizon.
  const horizon=screen(v(0,-.19,-60),w,h)[1]
  // Exposure shifts as the lens rises through the swell. The sky and surface
  // are separate depth cues, so the entire underwater view never gets sliced.
  const sky=ctx.createLinearGradient(0,0,0,horizon)
  sky.addColorStop(0,'#2F4858');sky.addColorStop(.46,'#865B50')
  sky.addColorStop(.80,'#D97D28');sky.addColorStop(1,'#F5B027')
  ctx.globalAlpha=smooth(arrival/.56);ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
  const glint=Math.sin(Math.PI*smooth(arrival/.64))
  if(glint>.001){
   const cx=w*(.46+.025*Math.sin(t*.63)),cy=h*(.07+.12*a)
   const halo=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*(.42+.5*a))
   halo.addColorStop(0,'rgba(215,224,195,.75)');halo.addColorStop(.43,'rgba(179,202,181,.34)');halo.addColorStop(1,'rgba(98,157,149,0)')
   ctx.globalAlpha=glint*.8;ctx.fillStyle=halo;ctx.fillRect(0,0,w,h)
  }
  const surface=smooth((arrival-.22)/.45)
  const water=ctx.createLinearGradient(0,horizon-4,0,h+1)
  water.addColorStop(0,'#dc9a46');water.addColorStop(.28,'#916c55');water.addColorStop(1,'#304950')
  ctx.globalAlpha=surface
  const swell=(x,z)=>Math.sin(x*7+z*12+t*.87)+.35*Math.sin(x*15-z*6-t*.62)
  ctx.fillStyle=water;ctx.beginPath();ctx.moveTo(0,h+1)
  for(let i=0;i<=48;i++){const x=i/48;ctx.lineTo(x*w,horizon+h*.0025*swell(x,0))}
  ctx.lineTo(w,h+1);ctx.fill()
  for(let j=0;j<17;j++){
   const depth=(j/17)**1.7,y=horizon+(h-horizon)*depth
   ctx.strokeStyle=j%3?'rgba(241,175,92,.25)':'rgba(43,72,78,.32)'
   ctx.lineWidth=.58+1.25*depth
   ctx.beginPath()
   for(let k=0;k<=64;k++){
    const x=k/64,crest=swell(x,depth),py=y+crest*h*(.0016+.013*depth)
    if(!k||crest<-.12)ctx.moveTo(x*w,py);else ctx.lineTo(x*w,py)
   }
   ctx.stroke()
  }
  ctx.globalAlpha=1
  if(gpu){
   if(modelCanvas.width!==canvas.width||modelCanvas.height!==canvas.height)gpu.setSize(canvas.width,canvas.height,false)
   gpu.render(root,cam)
  }else{
  const visible=[]
  for(const m of models){
   const p=m.projected
   for(let i=0;i<m.coords.count;i++){
    const point=m.world[i].fromBufferAttribute(m.coords,i).applyMatrix4(m.obj.matrixWorld)
    camPoint.copy(point).applyMatrix4(cam.matrixWorldInverse)
    const z=-camPoint.z;camPoint.applyMatrix4(cam.projectionMatrix)
    p[i*3]=(camPoint.x+1)*w*.5;p[i*3+1]=(1-camPoint.y)*h*.5;p[i*3+2]=z
   }
  }
  for(const f of faces){
   const p=f.m.projected,i=f.a*3,j=f.b*3,k=f.c*3
   if(Math.min(p[i+2],p[j+2],p[k+2])<.045)continue
   f.depth=(p[i+2]+p[j+2]+p[k+2])/3;visible.push(f)
  }
  visible.sort((a,b)=>b.depth-a.depth)
  for(const f of visible){
   const m=f.m,p=m.projected,i=f.a*3,j=f.b*3,k=f.c*3
   normal.subVectors(m.world[f.b],m.world[f.a]).cross(edge.subVectors(m.world[f.c],m.world[f.a])).normalize()
   ctx.globalAlpha=catchColors.has(f.color)?1:sceneReveal.value
   ctx.fillStyle=shade(f.color,Math.round(3.3+2.7*normal.dot(sun)))
   ctx.beginPath();ctx.moveTo(p[i],p[i+1]);ctx.lineTo(p[j],p[j+1]);ctx.lineTo(p[k],p[k+1]);ctx.closePath();ctx.fill()
  }
  }
  ctx.globalAlpha=1
  const endpoint=screen(rodTip,w,h),[mx,my]=screen(fish.position,w,h)
  // Gravity acts in world space. The returning slack falls below the hands as
  // the fisherman supports the catch; the taut leader still ends at the jaw.
  const sag=edge.copy(rodTip).lerp(fish.position,.54)
  sag.y-=.012+hold*(.095+.018*Math.sin(t*2))
  sag.x+=hold*.018*Math.sin(t*.94)
  const [cx,cy]=screen(sag,w,h)
  return {hold,controlX:cx/w,controlY:cy/h,tipX:endpoint[0]/w,tipY:endpoint[1]/h,mouthX:mx/w,mouthY:my/h}
 }
 return render
}
