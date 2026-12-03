const dialog=document.querySelector('#entry')
const meter=dialog.querySelector('.entry-meter')
const count=document.querySelector('#entry-count')
const rail=meter.querySelector('i')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const paint=()=>new Promise(resolve=>requestAnimationFrame(resolve))
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let target=0,value=0,last=-1,active=true
function record(weight,promise){
 return promise.then(result=>{target+=weight;return result})
}
function loadScript(src){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=src;script.onload=resolve;script.onerror=()=>reject(new Error(src))
  document.head.append(script)
 })
}
let previous=performance.now()
function update(now){
 const dt=Math.max(0,now-previous);previous=now
 value=Math.min(target,value+dt*(reduced?1:.095))
 const shown=Math.floor(value)
 if(shown!==last){
  last=shown;count.textContent=String(shown).padStart(2,'0')
  rail.style.transform='scaleX('+shown/100+')'
  meter.setAttribute('aria-valuenow',String(shown))
 }
 if(active)requestAnimationFrame(update)
}
requestAnimationFrame(update)
try{
 const grain=new Image();grain.src='assets/images/grain.png'
 await Promise.all([
  record(14,document.fonts.load('16px Geist')),
  record(8,dialog.querySelector('img').decode()),
  record(8,grain.decode()),
  record(18,loadScript('vendor/gsap.min.js')),
  record(12,loadScript('vendor/lenis.min.js'))
 ])
 const scene=await record(22,import('./scene.mjs'))
 await paint()
 await record(18,scene.prepareOpening())
 while(last<100)await paint()
 active=false
 await paint();await wait(reduced?0:160)
 await dialog.animate([{opacity:1},{opacity:0}],{duration:reduced?0:320,fill:'forwards',easing:'ease-out'}).finished
 dialog.close()
 document.documentElement.classList.remove('preparing')
 document.documentElement.classList.add('entered')
 scene.startExperience()
}catch(error){
 active=false;document.querySelector('#entry-error').hidden=false
 console.error('Arceaus could not start',error)
}
