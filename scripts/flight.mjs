// Metres, seconds. All sensory reads precede integration.
export const N=3800, h=1/40
const {sqrt,abs,min,max,sin,cos}=Math
let seed=812
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const birds=Array.from({length:N},()=>{
 let x,y,z
 do{x=2*rand()-1;y=2*rand()-1;z=2*rand()-1}while(x*x+y*y+z*z>1)
 return {x:x*21-22,y:5*y+4*sin(3*x),z:z*8+3,u:10,v:2*cos(x*3),w:-3*x,a:0,b:0,c:0,A:0,B:0,C:0,roll:0,p:rand()*60,s:10+rand()*1.4,links:new Int32Array(7),count:0}
})
// Linked cell lists. Refresh one third of the sensory graph each tick.
const heads=new Int32Array(64**3), next=new Int32Array(N), cells=new Int32Array(N), ds=new Float64Array(7)
const offsets=[]
for(let r=0;r<=5;r++){
 const shell=[]
 for(let z=-r;z<=r;z++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)
 if(max(abs(x),abs(y),abs(z))===r)shell.push(x+64*y+4096*z)
 offsets.push(shell)
}
function sense(i){
 const f=birds[i], ids=f.links
 ds.fill(100);let k=0
 for(let r=0;r<=5 && 4*r*r<ds[6];r++){
 for(const off of offsets[r]){
 for(let j=heads[cells[i]+off];j>=0;j=next[j]){
 if(j===i)continue
 const g=birds[j],x=g.x-f.x,y=g.y-f.y,z=g.z-f.z,d=x*x+y*y+z*z
 if(d>=ds[6])continue
 let l=6
 while(l && d<ds[l-1]){ds[l]=ds[l-1];ids[l]=ids[l-1];l--}
 ds[l]=d;ids[l]=j;k++
 }}}
 f.count=min(7,k)
}
const peers=new Int32Array(4096), zone=new Int32Array(N)
let bonds=[]
const index=new Map(birds.map((f,i)=>[f,i]))
// Retain local contacts under tension. Bridge any initial components once.
function connect(){
 const old=bonds;bonds=[]
 const root=Int32Array.from(birds,(_,i)=>i)
 function find(i){while(root[i]!==i)i=root[i]=root[root[i]];return i}
 function link(i,j){root[find(i)]=find(j);bonds.push([birds[i],birds[j]])}
 for(let i=0;i<N;i++)for(const j of birds[i].links)
  if(i<j||!birds[j].links.includes(i)){
   const a=birds[i],b=birds[j]
   if(!old.length||(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2<4.84)link(i,j)
  }
 // Keep legacy bridges when the new nearest-neighbor graph has gaps.
 for(const [a,b] of old){
  const i=index.get(a),j=index.get(b)
  if(find(i)!==find(j))link(i,j)
 }
 for(let i=1;i<N;i++)if(find(i)!==find(0)){
  let best=Infinity,k=0
  const f=birds[i]
  for(let j=0;j<N;j++)if(find(j)===find(0)){
   const g=birds[j],d=(g.x-f.x)**2+(g.y-f.y)**2+(g.z-f.z)**2
   if(d<best){best=d;k=j}
  }
  link(i,k)
 }
 seed=Math.random()*4294967296>>>0
}
let tick=0
export function step(swim=0,disturbance=null){
 const start=rand()*N|0
 const t=tick*h
 const ox=8+rand(),oy=8+rand(),oz=8+rand()
 heads.fill(-1)
 for(let i=0;i<N;i++){
 const f=birds[i],idx=((32+f.x/2)|0)+64*((32+f.y/2)|0)+4096*((32+f.z/2)|0)
  zone[i]=((ox+f.x/9)|0)+16*((oy+f.y/9)|0)+256*((oz+f.z/9)|0)
 cells[i]=idx; next[i]=heads[idx];heads[idx]=i
  if(i===N-1)for(let l=0;l<N;l++){const j=(l+start)%N;peers[zone[j]]=j}
 }
 for(let i=0;i<N;i++){
 const f=birds[i]
 if(!f.count||i%3===tick%3)sense(i)
 let a=0,b=0,c=0
 for(let l=0;l<f.count;l++){
 const g=birds[f.links[l]],x=g.x-f.x,y=g.y-f.y,z=g.z-f.z
 const du=g.u-f.u,dv=g.v-f.v,dw=g.w-f.w
 // Anticipate close approaches over a short reaction interval.
 const dt=min(.09,max(0,-(x*du+y*dv+z*dw)/(1+du*du+dv*dv+dw*dw)))
 const X=x+du*dt,Y=y+dv*dt,Z=z+dw*dt
 const d=sqrt(X*X+Y*Y+Z*Z+.001)
 const repel=max(0,.98-d)*28/d
 const pull=min(1.4,max(0,d-.93)*1.65)
 const weight=1/f.count
 a+=pull*x-repel*X+weight*(5*du+.64*g.a)
 b+=pull*y-repel*Y+weight*(5*dv+.64*g.b)
 c+=pull*z-repel*Z+weight*(5*dw+.64*g.c)
 }
 // Weak intermittent contact across gaps, with one local peer.
 const q=birds[peers[zone[i]]]
 a+=.38*(q.u-f.u)+.19*(q.x-f.x)
 b+=.38*(q.v-f.v)+.19*(q.y-f.y)
 c+=.38*(q.w-f.w)+.19*(q.z-f.z)
 // Soft roost preference evaluated independently at each projected position.
 const X=(f.x+.68*f.u)/27,Y=(f.y+.68*f.v)/15,Z=(f.z+.68*f.w)/22
 const edge=max(0,sqrt(X*X+Y*Y+Z*Z)-.78)*19
 const speed=sqrt(f.u*f.u+f.v*f.v+f.w*f.w)
 // Spatially varying gusts and individual flight corrections
 a+=-X*edge+1.95*sin(.22*f.z+.17*f.y+t*.83)+.87*sin(f.p+t*3.5)
 b+=-Y*edge+2.65*cos(.21*f.x-.15*f.z-t*.71)-.26*f.v+.87*sin(2*f.p+t*4)
 c+=-Z*edge+1.95*sin(.23*f.x+.19*f.y-t*.93)+.87*cos(f.p+t*3)
 // Water damps vertical motion. A lateral current runs through the school.
 if(swim){
  if(disturbance && disturbance.strength>.01){
   const dx=f.x-disturbance.x,dy=f.y-disturbance.y,dz=f.z-disturbance.z
   const along=dx*disturbance.rx+dy*disturbance.ry+dz*disturbance.rz
   if(along>1 && along<48){
    const x=dx-along*disturbance.rx,y=dy-along*disturbance.ry,z=dz-along*disturbance.rz
    const radius=Math.min(4,.85+.085*along),r=Math.hypot(x,y,z)
    if(r<radius){
     const force=42*(1-r/radius)**2*disturbance.strength/Math.max(.04,r)
     a+=x*force;b+=y*force;c+=z*force
    }
   }
  }
  b+=swim*(-1.8*f.v-.42*f.y)
  a+=swim*1.8*cos(.12*f.z+t*.47)
  c+=swim*2.1*sin(.13*f.x+t*.51)
 }
 const thrust=(3*(f.s*(1-.46*swim)-speed)-.46*(a*f.u+b*f.v+c*f.w)/speed)/speed
 a+=thrust*f.u;b+=thrust*f.v;c+=thrust*f.w
 const limit=min(1,15/sqrt(a*a+b*b+c*c))
 f.A=f.a+.34*(a*limit-f.a);f.B=f.b+.34*(b*limit-f.b);f.C=f.c+.34*(c*limit-f.c)
 }
 for(const f of birds){
 f.a=f.A;f.b=f.B;f.c=f.C
 f.u+=h*f.a;f.v+=h*f.b;f.w+=h*f.c
 const s=sqrt(f.u*f.u+f.v*f.v+f.w*f.w),m=min(14,max(7.4*(1-.48*swim),s))/s
 f.u*=m;f.v*=m;f.w*=m
 f.x+=h*f.u;f.y+=h*f.v;f.z+=h*f.w
 f.roll+=.14*(Math.atan2(f.a*f.w-f.c*f.u,9.81*sqrt(.1+f.u*f.u+f.w*f.w))-f.roll)
 }
 if(tick%160===0)connect()
 // Symmetric distance constraints propagate through a connected local graph.
 for(let pass=0;pass<3;pass++)for(const pair of bonds){
  const f=pair[0],g=pair[1],x=f.x-g.x,y=f.y-g.y,z=f.z-g.z
  const d=x*x+y*y+z*z
  if(d<=4.84)continue
  const k=.5*(1-2.2/sqrt(d))
  f.x-=k*x;f.y-=k*y;f.z-=k*z;g.x+=k*x;g.y+=k*y;g.z+=k*z
  const v=.32*max(0,((f.u-g.u)*x+(f.v-g.v)*y+(f.w-g.w)*z)/d)
  f.u-=v*x;f.v-=v*y;f.w-=v*z;g.u+=v*x;g.v+=v*y;g.w+=v*z
 }
 tick++
}
