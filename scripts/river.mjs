// Longitudinal sections share the bird rig's +Z forward axis.
import * as T from '../vendor/three.module.min.js'

export const MOBILE_FISH_SCALE=2.8

const profile = [
  [-.40,.011,.024],[-.32,.021,.038],[-.22,.045,.083],
  [-.08,.067,.126],[.07,.072,.137],[.19,.062,.115],
  [.29,.044,.085],[.36,.027,.048],[.402,.005,.012]
]
const fins = [
  [[0,0,-.35],[0,.134,-.52],[0,.052,-.485],[0,0,-.435],[0,-.057,-.49],[0,-.126,-.51]],
  [[0,.104,-.14],[0,.205,-.12],[0,.194,-.075],[0,.127,.045]],
  [[0,-.078,-.22],[0,-.14,-.23],[0,-.105,-.076]],
  ...[-1,1].map(s=>[[s*.035,-.106,.009],[s*.078,-.157,-.064],[s*.045,-.122,-.09]]),
  ...[-1,1].map(s=>[[s*.061,-.025,.15],[s*.133,-.077,.008],[s*.103,-.081,-.015],[s*.062,-.052,.085]])
]
export function createSchool(count,lens,offset){
  const positions=[],indices=[],tones=[]
  function point(x,y,z,tone){positions.push(x,y,z);tones.push(tone);return tones.length-1}
  for(const [z,x,y] of profile){
    for(let j=0;j<12;j++){
      const angle=j*Math.PI/6, v=Math.sin(angle)
      const i=point(x*Math.cos(angle),y*v,z,.5-.21*v+.23*Math.exp(-v*v*18))
      const k=j===11?i-11:i+1
      if(i>=12)indices.push(i,k,i-12,k,k-12,i-12)
    }
  }
  for(const fin of fins){
    const first=tones.length
    fin.forEach(([x,y,z],j)=>{point(x,y,z,.36+j*.026);if(j>1)indices.push(first,first+j-1,first+j)})
  }
  // Narrow gill plates follow the head taper and share the body deformation.
  for(const side of [-1,1]){
    const gill=[[.054,.063,.203],[.063,.036,.177],[.067,0,.162],[.063,-.038,.175],[.052,-.071,.197]]
    const base=tones.length
    for(const [x,y,z] of gill){point(x*side,y,z,.37);point((x+.001)*side,y,z+.008,.48)}
    for(let j=1;j<gill.length;j++){const i=base+j*2;indices.push(i-2,i-1,i,i-1,i+1,i)}
  }
  // Eyes lie on the head surface and flex with it.
  for(const sign of [-1,1]){
    const start=tones.length
    for(let j=0;j<9;j++){
      const a=j*Math.PI/4, z=.28+.016*Math.cos(a)
      point(sign*(.047-(z-.28)*.24),.029+.013*Math.sin(a),z,.08)
      if(j>1)indices.push(start,start+j-1,start+j)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('tone',new T.Float32BufferAttribute(tones,1))
  const phase=new T.InstancedBufferAttribute(new Float32Array(count),1)
  geo.setAttribute('phase',phase)
  const material=new T.ShaderMaterial({
    uniforms:{lens,offset,strain:{value:0},pixelRatio:{value:1},modelScale:{value:1},subjectFocus:{value:0},focusDepth:{value:24}},side:T.DoubleSide,
    vertexShader:`
      uniform vec2 lens,offset;uniform float strain,modelScale,subjectFocus,focusDepth; attribute float tone,phase;
      varying float shade,visibility;
      void main(){
        vec3 p=position;
        float tail=clamp((.34-p.z)/.86,0.,1.);
        p.x+=(.136+(gl_InstanceID==0?.23*strain:0.))*tail*tail*sin(phase-4.8*tail);
        p*=modelScale;
        vec3 v=(instanceMatrix*vec4(p,1.)).xyz;
        float r=max(.0001,length(v.xy));
        gl_Position=vec4(v.xy*atan(r,40.-v.z)/r/lens+offset,-v.z/100.,1.);
        float depth=40.-v.z;
        visibility=gl_InstanceID==0?1.:mix(.84,.16+.35*exp(-abs(depth-focusDepth)*.45),subjectFocus);
        shade=tone*(.76+.24*cos(phase*.08+v.x*.25));
      }`,
    fragmentShader:`uniform float pixelRatio;varying float shade,visibility;
    void main(){
      vec2 pitch=vec2(5.,4.5)*pixelRatio;
      float distanceToDot=length(mod(gl_FragCoord.xy,pitch)-pitch*.5);
      if(distanceToDot>pixelRatio*(1.05+.60*shade))discard;
      gl_FragColor=vec4(mix(vec3(.08,.16,.17),vec3(1.,.91,.78),visibility),1.);
    }`
  })
  const mesh=new T.InstancedMesh(geo,material,count)
  mesh.frustumCulled=false
  return {mesh,phase}
}
// Paint the same caudal wave and fins when WebGL is unavailable.
export function fishSilhouette(ctx,line,phase,strain=0){
  function plot(x,y,z){
    const t=Math.min(1,Math.max(0,(.34-z)/.86))
    line(x+(.136+.23*strain)*t*t*Math.sin(phase-4.8*t),y,z)
  }
  // The caller supplies the same transparent dot tile as the bird silhouettes.
  for(const fin of fins){ctx.beginPath();for(const v of fin)plot(...v);ctx.fill()}
  for(let side=0;side<2;side++){
    ctx.beginPath()
    for(let j=0;j<2*profile.length;j++){
      const upper=j<profile.length,s=upper?1:-1
      const [z,x,y]=profile[upper?j:2*profile.length-j-1]
      plot(side?s*x:0,side?0:s*y,z)
    }
    ctx.fill()
  }
}
