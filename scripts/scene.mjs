import * as T from '../vendor/three.module.min.js'
import {birds,N,h,step} from './flight.mjs'
import {createShore} from './shore.mjs'
import {createSchool,fishSilhouette,MOBILE_FISH_SCALE} from './river.mjs'
const water=document.querySelector('#river')
const shore=document.querySelector('#shore')
const lineCanvas=document.querySelector('#fishing-line'),lineCtx=lineCanvas.getContext('2d')
const catchPose={phase:0,rotation:new T.Quaternion(),screenScale:.2}
const cut=1.58,storyLength=2.02
let drawShore=null,mouthX=.5,mouthY=.42
const pointer={nx:0,ny:0,strength:0}
const disturbance={x:0,y:0,z:0,rx:0,ry:0,rz:-1,strength:0}
function stir(event){
 if(progress<1.01||progress>=cut)return
 pointer.nx=2*event.clientX/innerWidth-1
 pointer.ny=1-2*event.clientY/innerHeight
 pointer.strength=1
}
window.addEventListener('pointermove',stir,{passive:true})
window.addEventListener('pointerdown',stir,{passive:true})
const canvas=document.querySelector('canvas')
const title=document.querySelector('h1')
const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
const renderer=gl?new T.WebGLRenderer({canvas,alpha:true,context:gl,antialias:true}):null
const ctx=gl?null:canvas.getContext('2d')
const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,220)
const mobile=matchMedia('(max-width: 640px)')
const MOBILE_BIRD_SCALE=3
renderer?.setClearColor(0,0)
// Anatomical sections from tail to bill, facing +Z.
const verts=[],idx=[],hinge=[]
function vertex(x,y,z,w=0){hinge.push(w);verts.push(x,y,z);return hinge.length-1}
const rings=[[-.116,.026,.002,-.004],[-.062,.018,.009,0],[-.024,.029,.029,0],[.021,.034,.036,0],[.049,.025,.026,.006],[.067,.022,.022,.012],[.082,.015,.016,.013],[.089,.007,.006,.01],[.114,0,0,.009]]
for(const [z,rx,ry,y] of rings)for(let j=0;j<8;j++){
 const a=j*Math.PI/4,i=vertex(rx*Math.cos(a),y+ry*Math.sin(a),z),k=j===7?i-7:i+1
 if(i>=8)idx.push(i,k,i-8,k,k-8,i-8)
}
for(let j=1;j<7;j++)idx.push(0,j,j+1)
const sections=[[.014,.038,-.042],[.065,.043,-.046],[.107,.052,-.036],[.147,.028,-.03],[.185,-.006,-.031],[.207,-.032,-.032]]
for(const sign of [-1,1])for(const [x,front,back] of sections){
 const i=vertex(sign*x,.012,front,1);vertex(sign*x,.007,back,1)
 if(x>.014)idx.push(i,i+1,i-2,i+1,i-1,i-2)
}
const geo=new T.BufferGeometry()
geo.setIndex(idx)
geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
geo.setAttribute('wing',new T.Float32BufferAttribute(hinge,1))
const bend=new T.InstancedBufferAttribute(new Float32Array(N*4),4)
geo.setAttribute('bend',bend)
const mat=new T.ShaderMaterial({uniforms:{offset:{value:new T.Vector2()},lens:{value:new T.Vector2()},dotScale:{value:1},modelScale:{value:1},focus:{value:0},focusDepth:{value:40}},side:T.DoubleSide,vertexShader:`
uniform vec2 lens;uniform vec2 offset;uniform float focus,focusDepth,modelScale;varying float inkStrength;
attribute float wing;
attribute vec4 bend;
void main(){
 vec3 p=position;
 if(wing>0.5){
 float l=abs(p.x)-0.014;
 vec2 arm=min(l,0.093)*bend.xy+max(0.,l-0.093)*bend.zw;
 p.x=sign(p.x)*(0.014+arm.x);p.y+=arm.y;
 }
 p*=modelScale;
 vec3 v=(instanceMatrix*vec4(p,1.)).xyz;
 float offPlane=abs(40.-v.z-focusDepth);
 inkStrength=gl_InstanceID==0?1.:mix(1.,.28+.46*exp(-offPlane*.45),focus);
 float r=max(.0001,length(v.xy));
 gl_Position=vec4(v.xy*atan(r,40.-v.z)/r/lens+offset,-v.z/100.,1.);
}`,fragmentShader:`
uniform float dotScale;varying float inkStrength;
void main(){
 vec2 spacing=vec2(5.,4.5)*dotScale;
 float radius=length(mod(gl_FragCoord.xy,spacing)-.5*spacing)/dotScale;
 if(radius>1.4)discard;
 gl_FragColor=vec4(mix(vec3(.21,.19,.27),vec3(1.,.91,.78),inkStrength),1.);
}`})
const mesh=new T.InstancedMesh(geo,mat,N)
mesh.frustumCulled=false;scene.add(mesh)
const school=createSchool(N,mat.uniforms.lens,mat.uniforms.offset)
scene.add(school.mesh)
const hiddenMatrix=new T.Matrix4().makeTranslation(0,0,-160)
const V=T.Vector3,forward=new V(),right=new V(),up=new V(),pos=new V(),matrix=new T.Matrix4()
let paused=false,W,H,lx,ly
const cameraAxes=[right,up,forward]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const track=document.querySelector('#track')
const services=[
 ['Web design','We design responsive websites around what visitors need to find and do.'],
 ['Creative Flock','Our designers and developers work together on art direction, from the first sketch to launch.'],
 ['Brand identity','We build visual identities through logos, type, color and guidelines your team can use.'],
 ['Development','We build fast, accessible websites with tools that let your team update the content.'],
 ['Motion & 3D','We create interactive scenes and animations that respond to touch, movement and scroll.']
]
const story=gsap.timeline({paused:true})
const serviceStart=.1
services.forEach(([name,copy],i)=>{
 const card=document.createElement('article')
 const number=String(i+1).padStart(2,'0')
 const total=String(services.length).padStart(2,'0')
 card.className='service-ticket'
 card.setAttribute('aria-labelledby','service-'+number)
 card.innerHTML=`<div class="ticket-sheet">
   <div class="ticket-main"><span class="ticket-imprint">Arceaus Studio</span>
   <h2 id="service-${number}">${name}</h2><p>${copy}</p></div>
   <div class="ticket-stub" aria-label="Service ${i+1} of ${services.length}">
   <span aria-hidden="true">Service</span><b aria-hidden="true">${number}</b><i aria-hidden="true">/ ${total}</i></div>
  </div>`
 track.appendChild(card)
 const blur=reduced.matches?'blur(0px)':'blur(9px)'
 story.fromTo(card,{autoAlpha:0,filter:blur,y:reduced.matches?0:5},
  {autoAlpha:1,filter:'blur(0px)',y:0,duration:.32,ease:'power2.out'},i+.31)
 story.to(card,{autoAlpha:0,filter:blur,y:reduced.matches?0:-3,duration:.27,ease:'power2.in'},i+.98)
})
const lenis=new Lenis({smoothWheel:!reduced.matches,lerp:.1})
document.querySelector('[data-home]').onclick=e=>{e.preventDefault();lenis.scrollTo(0,{immediate:true})}
let returning=false
document.querySelector('#replay').addEventListener('click',async()=>{
 if(returning)return
 returning=true
 const veil=document.querySelector('#sky-return')
 veil.hidden=false
 lenis.stop()
 const fade=(from,to,duration)=>veil.animate([{opacity:from},{opacity:to}],{duration:reduced.matches?0:duration,easing:'ease-in-out',fill:'forwards'}).finished
 try{
  await fade(0,1,220)
  lenis.scrollTo(0,{immediate:true,force:true})
  time=paused||reduced.matches?8:0
  acc=0;progress=0;pivotReady=false;fishId=-1;ids.length=angles.length=0
  shore.hidden=true;lineCanvas.hidden=true
  draw(0,time,0)
  document.querySelector('[data-home]').focus({preventScroll:true})
  await fade(1,0,340)
 }finally{
  for(const animation of veil.getAnimations())animation.cancel()
  veil.hidden=true;returning=false;lenis.start()
 }
})
const layers=Array.from({length:6},()=>{
 const node=document.createElement('canvas')
 node.setAttribute('aria-hidden','true')
 track.before(node)
 return node.getContext('2d')
})
const dotPatterns=new WeakMap()
function setDitherFill(context,scale){
 let patterns=dotPatterns.get(context)
 if(!patterns){patterns=new Map();dotPatterns.set(context,patterns)}
 let pattern=patterns.get(scale)
 if(!pattern){
  const tile=document.createElement('canvas')
  tile.width=Math.round(10*scale);tile.height=Math.round(18*scale)
  const brush=tile.getContext('2d')
  brush.fillStyle='#FFE8CC'
  for(let column=0;column<2;column++)for(let row=0;row<4;row++){
   brush.beginPath();brush.arc((2.5+5*column)*scale,(2.25+4.5*row)*scale,1.4*scale,0,Math.PI*2);brush.fill()
  }
  pattern=context.createPattern(tile,'repeat')
  if(!pattern)throw new Error('Unable to create the bird dither pattern')
  patterns.set(scale,pattern)
 }
 context.fillStyle=pattern
}
const ids=[],angles=[]
let progress=0,chosen=-1,ox=0,oy=0
window.onkeydown=e=>{if(e.code==='Space'&&!e.target?.closest('button,a,input,summary')){e.preventDefault();if(!e.repeat)paused=!paused}}
const center=new V(),subject=new V(),pivot=new V(),targetPivot=new V(),vertical=new V(0,1,0),rotation=new T.Quaternion()
let pivotReady=false
const mix=(a,b,t)=>a+(b-a)*t
let fishId=-1,fishYaw=0
const eye=new V(),ray=new V(),reverseYaw=new T.Quaternion()
const pt=new V(),hero=new V(),heading=new V()
function ease(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
function draw(dt,time,lag){
 const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2800000/(canvas.clientWidth*canvas.clientHeight))),w=Math.round(canvas.clientWidth*ratio),l=Math.round(canvas.clientHeight*ratio)
 if(!l||!w)return
 const birdSize=mobile.matches?MOBILE_BIRD_SCALE:1,fishSize=mobile.matches?MOBILE_FISH_SCALE:1
 mat.uniforms.modelScale.value=birdSize
 school.mesh.material.uniforms.modelScale.value=fishSize
 if(W!==w||H!==l){
 W=w;H=l
 if(renderer)renderer.setSize(W,H,false)
 else{canvas.width=W;canvas.height=H}
 }
 // Fixed equidistant fisheye, cropped to the viewport.
 lx=Math.max(.84,.47*W/H);ly=lx*H/W
 school.mesh.material.uniforms.pixelRatio.value=ratio
 mat.uniforms.dotScale.value=ratio
 mat.uniforms.lens.value.set(lx,ly)
 const arrival=ease((time-2.55)/3.15)
 const shift=-(58*Math.tan(Math.min(1.42,lx))+12)*(1-arrival)
 const join=ease((time-5.25)/1.15)
 const focus=ease((time-5.4)/2.1)
 const p=progress,stage=(a,b)=>ease((p-a)/(b-a))
 // Preserve the original distance per service. Reserve the new scroll runway for the river.
 const sequence=Math.max(0,(p/.76-serviceStart)/(1-serviceStart)*5)
 const release=stage(.766,.818), submerge=stage(.812,1.0)
 const fishTurn=stage(.994,1.075)
 water.style.opacity=submerge
 const waterMode=p>=1.0
 const change=stage(1.0,1.04)
 mesh.visible=change<1
 school.mesh.visible=waterMode
 const fishFocus=stage(1.055,1.26),hook=stage(1.32,1.48),haul=stage(1.49,cut)
 const fight=haul*(.25+.75*ease((Math.sin(time*3.7)+.35)/.9))
 school.mesh.material.uniforms.strain.value=fight
 lineCanvas.hidden=hook===0
 const chapter=Math.min(4,Math.floor(sequence)),u=sequence-chapter
 const exit=chapter===4?1:1-ease((u-.76)/.24)
 const follow=ease(u/.35)*exit*(1-release),close=stage(serviceStart*.76,(serviceStart+.06)*.76)*(1-release),zoom=ease(close)
 const lock=ease((u-.24)/.17)*exit,side=chapter%2?-1:1,portrait=W<=H
 const dive=Math.sin(Math.PI*stage(.002,.09))
 story.time(Math.min(sequence,story.duration()))
 title.style.opacity=focus*(1-stage(.005,.049))
 title.style.top=50-280*Math.min(.07,p)+'%'
 title.style.filter='blur('+(.58+15*(1-focus)+8*stage(.01,.049))+'px)'
 center.set(0,0,0)
 for(const f of birds){center.x+=f.x;center.y+=f.y;center.z+=f.z}
 center.multiplyScalar(1/N)
 if(p<.01){ids.length=angles.length=0}
 if(sequence>0&&ids[chapter]==null){
  const ranked=birds.map((f,i)=>[i,side*(f.x-center.x)+.75*(f.z-center.z)-.24*Math.abs(f.y-center.y)])
  ranked.sort((a,b)=>b[1]-a[1])
  let k=24+Math.floor(Math.random()*190)
  while(ids.includes(ranked[k][0]))k++
  ids[chapter]=ranked[k][0]
 }
 if(fishId<0&&p>1.045){
  let best=-Infinity
  for(let i=0;i<N;i++){
   const f=birds[i],score=.65*(f.z-center.z)+.38*(f.y-center.y)-.3*Math.abs(f.x-center.x)
   if(score>best){best=score;fishId=i}
  }
  fishYaw=Math.atan2(birds[fishId].w,birds[fishId].u)
 }
 chosen=fishFocus>0?fishId:sequence>0?ids[chapter]:-1
 targetPivot.copy(center).multiplyScalar(stage(.005,.08))
 let yaw=0
 if(chosen>=0){
  const f=birds[chosen]
  subject.set(f.x-lag*f.u,f.y-lag*f.v,f.z-lag*f.w)
  targetPivot.lerp(subject,Math.max(follow,fishFocus))
  const desired=Math.atan2(subject.z-center.z,subject.x-center.x)-(side===1?.85:Math.PI-.85)
  yaw=angles[chapter]??Math.atan2(Math.sin(desired),Math.cos(desired))
  const delta=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw))
  if(follow===1)yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw))
  angles[chapter]=yaw+=Math.max(-dt*.65,Math.min(dt*.65,delta*dt*2))
 }
 if(!pivotReady){pivot.copy(targetPivot);pivotReady=true}
 else pivot.lerp(targetPivot,reduced.matches?1:1-Math.exp(-dt*5))
 const airDistance=mix(mix(40,portrait?29:24,release),portrait?4.1:5.7,zoom)
 const distance=mix(airDistance,portrait?2.9:3.8,fishFocus)
 mat.uniforms.focus.value=follow;mat.uniforms.focusDepth.value=distance
 school.mesh.material.uniforms.subjectFocus.value=fishFocus
 school.mesh.material.uniforms.focusDepth.value=distance
 if(fishFocus){
  const f=birds[fishId],angle=Math.atan2(f.w,f.u)-fishYaw
  fishYaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*1.15))
 }
 rotation.setFromAxisAngle(vertical,yaw*follow+fishFocus*fishYaw)
 lx=mix(lx,Math.max(.53,.27*W/H),Math.max(zoom,fishFocus));ly=lx*H/W
 mat.uniforms.lens.value.set(lx,ly)
 const driftX=.044*Math.sin(time*1.14),driftY=.056*Math.sin(time*1.48)
 ox=follow*((portrait?0:-.34*side)+driftX)
 oy=follow*((portrait?.27:0)+driftY)-.25*dive
 mat.uniforms.offset.value.set(ox,oy)
 const pitch=1.12*stage(.827,.918)-.65*fishTurn
 const pitchCos=Math.cos(pitch),pitchSin=Math.sin(pitch)
 // Invert the fisheye projection to apply the startle force along the pointer ray.
 pointer.strength*=Math.exp(-dt*2.8)
 disturbance.strength=waterMode?pointer.strength:0
 if(disturbance.strength>.01){
  const x=(pointer.nx-ox)*lx,y=(pointer.ny-oy)*ly,a=Math.hypot(x,y),k=a?Math.sin(a)/a:1
  reverseYaw.copy(rotation).invert()
  const z=-Math.cos(a)
  ray.set(x*k,y*k*pitchCos+z*pitchSin,-y*k*pitchSin+z*pitchCos).applyQuaternion(reverseYaw)
  eye.set(0,distance*pitchSin,distance*pitchCos).applyQuaternion(reverseYaw).add(pivot)
  Object.assign(disturbance,{x:eye.x,y:eye.y,z:eye.z,rx:ray.x,ry:ray.y,rz:ray.z})
 }
 const descent=stage(.822,.91)
 const layered=close>.09&&!renderer
 canvas.style.visibility=layered?'hidden':'visible'
 for(let j=0;j<6;j++){
  const layer=layers[j],node=layer.canvas,on=layered
  node.hidden=!on
  if(!on)continue
  const factor=j===5||!layered?1:Math.min(1,1350/W)
  const width=Math.round(W*factor),height=Math.round(H*factor)
  if(node.width!==width||node.height!==height){node.width=width;node.height=height}
  layer.setTransform(width/W,0,0,height/H,0,0)
  layer.clearRect(0,0,W,H)
  setDitherFill(layer,ratio)
  const radius=layered&&j<5?close*[1.5,2.3,3.5,5,7][j]*Math.min(1.5,Math.max(.72,w/ratio/1280)):0
  node.style.filter=radius?'blur('+radius.toFixed(2)+'px)':'none'
 }
 if(ctx){
  ctx.clearRect(0,0,W,H)
  setDitherFill(ctx,ratio)
 }
 mesh.count=time<2.55?1:N
 // The tracked instance occupies slot zero, rendered last for focus.
 for(let slot=mesh.count-1;slot>=0;slot--){
 const i=chosen<0?slot:slot===0?chosen:slot===chosen?0:slot
 const f=birds[i]
 const altitude=Math.max(-16,Math.min(16,f.y-center.y))
 const plunge=ease((p-.806-altitude*.00019)/.043)*(1-fishTurn)
 forward.set(f.u-lag*f.a,f.v-lag*f.b,f.w-lag*f.c).normalize()
 pos.set(f.x-lag*f.u+shift,f.y-lag*f.v,f.z-lag*f.w)
 let roll=f.roll
 if(i===0&&join<1){
  // Move away from the lens into the same agent's simulated position.
  const u=Math.min(1,time/3.65),depth=2.6+2.7*u+29*ease((time-3)/3)
  const x=-1.04*(1-u)**1.65+.042*Math.sin(time*1.6)
  const y=.08-.18*Math.cos(time*1.55)+.012*Math.sin(time*6)
  hero.set(depth*Math.tan(Math.max(-1.43,x*lx)),depth*y*Math.min(.65,ly),40-depth)
  pos.lerp(hero,1-join)
  heading.set(1-.87*ease((time-2)/2),.21*Math.sin(time*1.55),-.18-1.3*ease((time-1.8)/2)).normalize()
  forward.lerp(heading,1-join).normalize()
  roll=roll*join+(1-join)*(.38+.33*Math.sin(time*2.3))
 }
 pos.sub(pivot).applyQuaternion(rotation)
 // Birds tip first. The follow camera then descends with the flock and tilts down.
 pos.y-=12*(descent-stage(.842,.927)) + plunge*.09*altitude
 forward.applyQuaternion(rotation)

 if(dive){forward.y-=1.35*dive;forward.normalize();roll-=.42*dive}
 if(plunge){
  const az=Math.atan2(forward.x,forward.z)
  const inclination=mix(Math.asin(Math.max(-1,Math.min(1,forward.y))),-1.49,plunge)
  forward.set(Math.sin(az)*Math.cos(inclination),Math.sin(inclination),Math.cos(az)*Math.cos(inclination))
  roll*=1-plunge
 }
 if(haul && i===fishId){
  pos.y+=haul*2.65
  forward.lerp(vertical,haul*.93).normalize()
  roll*=1-haul
 }
 // Ascend with the catch. Its neighbours fall away underneath the camera.
 pos.y-=haul*2.65
 if(i===fishId && haul){
  pos.x*=1-haul;pos.y*=1-haul;pos.z*=1-haul
  pos.y-=haul*.43
 }
 const oldY=pos.y
 pos.y=oldY*pitchCos-pos.z*pitchSin
 pos.z=oldY*pitchSin+pos.z*pitchCos+40-distance
 let layer
 if(layered){
  const depth=40-pos.z
  if(depth<1.2)continue
  const r=Math.hypot(pos.x,pos.y)||.0001,k=Math.atan2(r,depth)/r
  if(Math.abs(ox+pos.x*k/lx)>1.32||Math.abs(oy+pos.y*k/ly)>1.32)continue
  // Depth of field follows the selected agent. Foreground flybys also defocus.
  const delta=depth-distance
  const band=Math.min(4,Math.floor(Math.abs(delta)*(delta<0?1.24:.54)))
  layer=layers[slot===0?5:band]
  layer.globalAlpha=ease((depth-1.2)/1.2)
 }
 if(pos.z>38.8)pos.set(0,0,-150)
 right.set(forward.z,0,-forward.x).normalize()
 up.crossVectors(forward,right)
 right.multiplyScalar(Math.cos(roll)).addScaledVector(up,-Math.sin(roll))
 up.crossVectors(forward,right)

 if(pitch)for(const axis of cameraAxes){
  const y=axis.y
  axis.y=y*pitchCos-axis.z*pitchSin;axis.z=y*pitchSin+axis.z*pitchCos
 }
 matrix.makeBasis(right,up,forward).setPosition(pos)
 if(waterMode && change>=(i*.61803398875%1)){
  if(hook && i===fishId){
   pt.set(0,0,.402).applyMatrix4(matrix)
   const r=Math.max(.0001,Math.hypot(pt.x,pt.y)),scale=Math.atan2(r,40-pt.z)/r
   mouthX=(1+ox+pt.x*scale/lx)*.5;mouthY=(1-oy-pt.y*scale/ly)*.5
   catchPose.rotation.setFromRotationMatrix(matrix)
   catchPose.screenScale=fishSize/(2*ly*Math.max(1.2,40-pt.z))
   catchPose.strain=fight;catchPose.phase=f.p+time*(4.3+.012*f.p)+haul*1.45*Math.sin(time*13)
   if(!shore.hidden){
    // One catch throughout the ascent. The shore rig consumes its projected pose.
    if(renderer)school.mesh.setMatrixAt(slot,hiddenMatrix)
    continue
   }
   paintHook(mouthX,mouthY,hook,haul,time,ratio)
  }
  const swimPhase=i===fishId&&hook?catchPose.phase:f.p+time*(4.3+.012*f.p)
  if(renderer){school.mesh.setMatrixAt(slot,matrix);if(change<1)mesh.setMatrixAt(slot,hiddenMatrix);school.phase.setX(slot,swimPhase)}
  else if(pos.z>-100){
   const depth=40-pos.z,r=Math.max(.0001,Math.hypot(pos.x,pos.y)),k=Math.atan2(r,depth)/r
   const pad=.58/Math.max(1,depth)
   if(Math.abs(ox+pos.x*k/lx)<=1+pad/lx && Math.abs(oy+pos.y*k/ly)<=1+pad/ly){
    ctx.globalAlpha=i===fishId?1:mix(.84,.16+.35*Math.exp(-Math.abs(depth-distance)*.45),fishFocus)
    brush=ctx;fishSilhouette(ctx,projectFishPoint,swimPhase,i===fishId?fight:0);ctx.globalAlpha=1
   }
  }
  continue
 }
 if(waterMode&&renderer)school.mesh.setMatrixAt(slot,hiddenMatrix)
 const phase=f.p+time*.65*(46+f.p*.14)
 const power=Math.min(1,Math.max(.04,1.32+1.56*Math.sin(f.p+time*(3+f.p*.02))+.12*f.v))
 const inner=.09+power*.82*Math.sin(phase),outer=-.08+power*1.15*Math.sin(phase-.58)
 const a=Math.cos(inner),b=Math.sin(inner),c=Math.cos(outer),d=Math.sin(outer)
 if(layered)silhouette(a,b,c,d,layer,ratio,birdSize)
 else if(renderer){mesh.setMatrixAt(slot,matrix);bend.setXYZW(slot,a,b,c,d)}
 else if(pos.z>-100){if(waterMode)setDitherFill(ctx,ratio);silhouette(a,b,c,d,ctx,ratio,birdSize)}
 }
 if(renderer&&!layered&&p<1.535+.40*.56){
  if(mesh.visible)mesh.instanceMatrix.needsUpdate=bend.needsUpdate=true
  if(waterMode)school.mesh.instanceMatrix.needsUpdate=school.phase.needsUpdate=true
  renderer.render(scene,cam)
 }
}
// Attach the hook tip to the projected mouth of the same instance on every frame.
function paintHook(mouthX,mouthY,arrival,tension,time,ratio=null,tipX=.61,tipY=-.01,hold=0,curve=null){
 const cssWidth=lineCanvas.clientWidth||canvas.clientWidth||innerWidth
 const cssHeight=lineCanvas.clientHeight||canvas.clientHeight||innerHeight
 const scale=ratio||Math.min(devicePixelRatio||1,2,Math.sqrt(2800000/(cssWidth*cssHeight)))
 const width=Math.round(cssWidth*scale),height=Math.round(cssHeight*scale)
 if(lineCanvas.width!==width||lineCanvas.height!==height){lineCanvas.width=width;lineCanvas.height=height}
 const c=lineCtx,w=cssWidth,h=cssHeight
 c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h)
 const size=Math.max(4,Math.min(9,w*.007))*(1-.42*hold)
 const x=mouthX*w+(1-arrival)*(w*.12+12*Math.sin(time)),y=mix(-size*3,mouthY*h,arrival)
 const tx=w*tipX,ty=h*tipY,dx=tx-x,dy=ty-y,len=Math.max(.001,Math.hypot(dx,dy))
 const ux=dx/len,uy=dy/len,sideX=-uy,sideY=ux
 const local=(across,up)=>[x+size*(sideX*across+ux*up),y+size*(sideY*across+uy*up)]
 const [eyeX,eyeY]=local(-.79,1.48)
 const ink=[224,233,220].map((channel,i)=>Math.round(mix(channel,[50,57,53][i],ease(hold))))
 const bendX=curve?curve[0]*w:mix(tx,eyeX,.52)+12*(1-tension)
 const bendY=curve?curve[1]*h:mix(ty,eyeY,.52)+hold*h*.024
 const filament=c.createLinearGradient(tx,ty,eyeX,eyeY)
 filament.addColorStop(0,'rgba('+ink.join(',')+',.68)')
 filament.addColorStop(.64,'rgba('+ink.join(',')+',.86)')
 filament.addColorStop(1,'rgba('+ink.join(',')+',.98)')
 c.strokeStyle=filament;c.lineWidth=.95;c.lineCap='round'
 c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(bendX,bendY,eyeX,eyeY);c.stroke()
 c.strokeStyle=hold>.5?'#545950':'#b8c9c0';c.lineWidth=Math.max(1,size*.19)
 c.beginPath();c.arc(eyeX,eyeY,Math.max(.66,size*.15),0,Math.PI*2);c.stroke()
 c.beginPath();c.moveTo(...local(-.79,1.32));c.lineTo(...local(-.82,.06))
 c.bezierCurveTo(...local(-.85,-.73),...local(.32,-.69),x,y);c.stroke()
 c.lineWidth=Math.max(.55,size*.075);c.strokeStyle='#eadfbd'
 c.beginPath();c.moveTo(...local(-.76,1.05));c.lineTo(...local(-.77,.08));c.stroke()

}
// Software fallback projects the same wing outlines and two body profiles.
let brush
 function projectPoint(x,y,z,scale=1){
  pt.set(x*scale,y*scale,z*scale).applyMatrix4(matrix)
 const r=Math.max(.0001,Math.sqrt(pt.x*pt.x+pt.y*pt.y)),k=Math.atan2(r,40-pt.z)/r
 brush.lineTo((1+ox+pt.x*k/lx)*W/2,(1-oy-pt.y*k/ly)*H/2)
 }
 function projectFishPoint(x,y,z){projectPoint(x,y,z,mobile.matches?MOBILE_FISH_SCALE:1)}
function silhouette(a,b,c,d,ctx,ratio,scale=1){
 brush=ctx
 const line=projectPoint
 for(let k=0;k<2;k++){
 ctx.beginPath()
 for(let j=0;j<18;j++){
 const s=j<9?1:-1,[z,x,h,y]=rings[j<9?j:17-j]
 line(k?0:s*x,y+(k?s*h:0),z,scale)
 }
 ctx.fill()
 }
 for(let sign=-1;sign<=1;sign+=2){
 ctx.beginPath()
 for(let j=0;j<12;j++){
 const [x,f,g]=sections[j<6?j:11-j],u=Math.min(x-.014,.093),v=Math.max(0,x-.107)
 line(sign*(.014+u*a+v*c),.01+u*b+v*d,j<6?f:g,scale)
 }
 ctx.fill()
 }
}
// Start the solo bird near the core of the initial local graph.
Object.assign(birds[0],{x:-22,y:0,z:6,u:10,v:1,w:0})
for(let i=0;i<10;i++)step()
let previous=performance.now(),acc=0,time=0
if(reduced.matches){time=8;paused=true}
function frame(now){
 const dt=Math.max(0,Math.min(.075,(now-previous)/1000));previous=now
 lenis.raf(now)
 progress=storyLength*Math.max(0,Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))
 const arrival=Math.min(1,Math.max(0,(progress-1.535)/.40))
 if(!drawShore&&progress>=1.27){
  drawShore=createShore(document.querySelector('#bank-water'),document.querySelector('#bank-model'))
 }
 shore.hidden=arrival===0
 if(arrival===1)pointer.strength=disturbance.strength=0
 time=Math.max(time,8*ease(progress/.021))
 const speed=1-.48*ease((progress-(serviceStart-.02))/.08)
 if(!paused){time+=dt*speed;if(time>2.55&&arrival<1)acc+=dt*.6*speed;while(acc>=h){step(ease((progress-1)/.07),disturbance);acc-=h}}
 if(arrival<1||fishId<0)draw(dt,time,h-acc)
 if(arrival>0){
  lineCanvas.hidden=false
  document.querySelector('#shore-contact').hidden=arrival<.94
  document.querySelector('#replay').hidden=arrival<.96
  const pose=drawShore(time,arrival,mouthX,mouthY,birds[Math.max(fishId,0)].p,catchPose)
  if(pose){
   const join=ease(arrival/.27)
   paintHook(pose.mouthX,pose.mouthY,1,1,time,null,mix(.61,pose.tipX,join),mix(-.01,pose.tipY,join),pose.hold,[mix((.61+pose.mouthX)/2,pose.controlX,join),mix((-.01+pose.mouthY)/2,pose.controlY,join)])
  }else lineCanvas.hidden=true
 }
 requestAnimationFrame(frame)
}
// Give the loader ownership of the first frame and the simulation clock.
export async function prepareOpening(){
 lenis.stop();lenis.scrollTo(0,{immediate:true,force:true})
 if(renderer?.compileAsync)await renderer.compileAsync(scene,cam)
}
export function startExperience(){
 previous=performance.now()
 lenis.start();requestAnimationFrame(frame)
}
