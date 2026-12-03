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
 const boundary=value<10?10:value<84?84:100
 const rate=value<10?.012:value<84?.42:.06
 value=Math.min(target,boundary,value+dt*rate*(reduced?10:1))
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
 await dialog.animate([{transform:'translateY(0)'},{transform:'translateY(-100%)'}],{duration:reduced?0:650,fill:'forwards',easing:'cubic-bezier(.72,0,.28,1)'}).finished
 dialog.close()
 document.documentElement.classList.add('entered')
 await wait(500)
 document.documentElement.classList.remove('preparing')
 scene.startExperience()
}catch(error){
 active=false;document.querySelector('#entry-error').hidden=false
 console.error('Arceaus could not start',error)
}
