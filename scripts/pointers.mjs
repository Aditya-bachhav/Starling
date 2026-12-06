const motion=matchMedia('(prefers-reduced-motion: reduce)')
const home=!document.body.dataset.page
const pointers=['Design','Build'].map(name=>{
 const node=document.createElement('div')
 node.className='build-pointer';node.setAttribute('aria-hidden','true')
 node.innerHTML='<i></i><span>'+name+'</span>'
 document.body.append(node);return node
})
function assemble(){
 if(motion.matches||!document.body.animate||scrollY>innerHeight*.7)return
 const stage=document.querySelector('[data-stage]')?.getBoundingClientRect()
 const x=stage?.left??innerWidth*.14,y=(stage?.top??innerHeight*.36)+(home?0:scrollY)
 const width=stage?.width??innerWidth*.7,height=Math.min(stage?.height??innerHeight*.32,innerHeight*.64)
 const moves=[
  [[x+width*.5,y-32],[x+width*.5,y-15],[x+width*.94,y+height*.28],[x+width+8,y+height*.48]],
  [[x+width*.55,y+height*.48],[x+width*.45,y+height*.62],[x+width*.07,y+height*.90],[x+width*.12,y+height+12]]
 ]
 const durations=[1150,1350]
 pointers.forEach((node,i)=>{
  const coords=moves[i].map(([px,py])=>'translate('+Math.max(4,Math.min(innerWidth-43,px))+'px,'+py+'px)')
  node.animate([
   {offset:0,transform:coords[0],opacity:0,filter:'blur(3px)'},
   {offset:.18,transform:coords[1],opacity:1,filter:'blur(0px)'},
   {offset:.46,transform:coords[2],opacity:.85,filter:'blur(2.8px)'},
   {offset:.74,transform:coords[3],opacity:1,filter:'blur(0px)'},
   {offset:1,transform:coords[3],opacity:home?0:1,filter:'blur(0px)'}
  ],{duration:durations[i],delay:i*100,easing:'ease-in-out',fill:'forwards'})
 })
 for(const [i,node] of [...document.querySelectorAll('[data-piece]')].entries()){
  node.animate([{opacity:0,transform:'translateY(7px)',filter:'blur(3px)'},{opacity:1,transform:'none',filter:'blur(0px)'}],
   {delay:[70,280,580,760,920][i]??920,duration:330,easing:'ease-out',fill:'backwards'})
 }
}
if(home&&!document.documentElement.classList.contains('entered')){
 const observer=new MutationObserver(()=>{if(document.documentElement.classList.contains('entered')){observer.disconnect();assemble()}})
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']})
}else assemble()
function dismiss(){for(const node of pointers){node.getAnimations().forEach(anim=>anim.cancel());node.style.opacity=0}}
window.addEventListener('resize',dismiss,{once:true})
motion.addEventListener('change',dismiss)
