for(const project of document.querySelectorAll('.case')){
 let index=0
 const image=project.querySelector('img'),count=Number(project.dataset.count)
 project.querySelectorAll('[data-shift]').forEach(button=>button.onclick=()=>{
  index=(index+Number(button.dataset.shift)+count)%count
  image.src='work/'+project.dataset.slug+'-'+index+'.webp'
  image.alt=project.querySelector('h2').textContent+' — view '+(index+1)
  project.querySelector('.counter').textContent=(index+1)+' / '+count
 })
}
// A sparse silhouette study from the opening flight, drawn through a dot screen.
const bird=document.querySelector('.sky-frame canvas')
if(bird){
 const ctx=bird.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)')
 const tile=document.createElement('canvas');tile.width=tile.height=4
 const dots=tile.getContext('2d');dots.fillStyle='#ffeada';dots.beginPath();dots.arc(2,2,1.18,0,2*Math.PI);dots.fill()
 const pattern=ctx.createPattern(tile,'repeat')
 let frame=0,visible=true
 function draw(t){
  frame=0
  const w=bird.clientWidth,h=bird.clientHeight,dpr=Math.min(2,devicePixelRatio||1)
  if(bird.width!==Math.round(w*dpr)||bird.height!==Math.round(h*dpr)){bird.width=Math.round(w*dpr);bird.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.save()
  const s=motion.matches ? .4 : t * .001,amp=Math.sin(s*4.5)
  ctx.translate(w*(.5+.035*Math.sin(s*.41)),h*(.5+.04*Math.sin(s*.61)))
  const scale=Math.min(1.6,Math.max(.70,w/540));ctx.scale(scale,scale);ctx.rotate(-.55+.09*Math.sin(s*.7))
  ctx.beginPath();ctx.moveTo(15,-2);ctx.lineTo(23,-1);ctx.lineTo(15,1);ctx.quadraticCurveTo(11,5,5,4)
  ctx.quadraticCurveTo(-2,12+6*amp,-20,19+9*amp);ctx.quadraticCurveTo(-12,7,-8,3)
  ctx.lineTo(-22,5);ctx.lineTo(-19,1);ctx.lineTo(-22,-2);ctx.lineTo(-5,-2)
  ctx.quadraticCurveTo(-14,-13,-14,-26+5*amp);ctx.quadraticCurveTo(-1,-11,6,-5)
  ctx.quadraticCurveTo(14,-8,15,-2);ctx.closePath();ctx.fillStyle=pattern;ctx.fill();ctx.restore()
  if(visible&&!motion.matches&&!document.hidden)frame=requestAnimationFrame(draw)
 }
 function refresh(){cancelAnimationFrame(frame);if(visible&&!document.hidden)draw(performance.now())}
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;refresh()}).observe(bird)
 new ResizeObserver(refresh).observe(bird);motion.addEventListener('change',refresh)
 document.addEventListener('visibilitychange',refresh)
}
