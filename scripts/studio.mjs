export function mountStudio(lenis){
 const dialog=document.querySelector('#directory'),body=dialog.querySelector('.panel-body')
 const cal={origin:'https://app.cal.com',link:'arceaus-studios-30mvqy/15min'}
 let calendarStarted=false
    const loadCalLoader = () => {
      (function (C, A, L) {
        const queue = (api, args) => api.q.push(args);
        const doc = C.document;
        C.Cal =
          C.Cal ||
          function () {
            const calApi = C.Cal;
            const args = arguments;
            if (!calApi.loaded) {
              calApi.ns = {};
              calApi.q = calApi.q || [];
              doc.head.appendChild(doc.createElement('script')).src = A;
              calApi.loaded = true;
            }
            if (args[0] === L) {
              const api = function () {
                queue(api, arguments);
              };
              const namespace = args[1];
              api.q = api.q || [];
              if (typeof namespace === 'string') {
                calApi.ns[namespace] = calApi.ns[namespace] || api;
                queue(calApi.ns[namespace], args);
                queue(calApi, ['initNamespace', namespace]);
              } else {
                queue(calApi, args);
              }
              return;
            }
            queue(calApi, args);
          };
      })(window, `${cal.origin}/embed/embed.js`, 'init');
    };


 function openPanel(name){
  if(!dialog.open){lenis.stop();dialog.showModal()}
  for(const panel of dialog.querySelectorAll('[data-panel]'))panel.hidden=panel.dataset.panel!==name
  for(const button of dialog.querySelectorAll('[data-open]'))button.setAttribute('aria-pressed',String(button.dataset.open===name))
  dialog.querySelector('h2').textContent={studio:'The studio',work:'Selected work',booking:'Book a call'}[name]
  body.scrollTop=0
  for(const animation of body.getAnimations())animation.cancel()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   body.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{delay:45,duration:215,fill:'backwards',easing:'ease-out'})
  if(name==='work'&&!dialog.querySelector('.project[open]'))dialog.querySelector('.project').open=true
  if(name==='booking'&&!calendarStarted){
   calendarStarted=true;loadCalLoader()
   window.Cal('init','arceaus',{origin:cal.origin})
   window.Cal.ns.arceaus('inline',{elementOrSelector:'#calendar',calLink:cal.link,config:{layout:'month_view',theme:'light'}})
  }
 }
 for(const button of document.querySelectorAll('[data-open]'))button.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey)return
  event.preventDefault();openPanel(button.dataset.open)
 })
 for(const project of dialog.querySelectorAll('.project')){
  let index=0;const img=project.querySelector('img'),count=Number(project.dataset.count)
  project.addEventListener('toggle',()=>{
   if(!project.open)return
   for(const other of dialog.querySelectorAll('.project[open]'))if(other!==project)other.open=false
   if(!img.hasAttribute('src'))img.src=img.dataset.cover
  })
  for(const button of project.querySelectorAll('[data-shift]'))button.onclick=()=>{
   index=(index+Number(button.dataset.shift)+count)%count
   img.src='work/'+project.dataset.slug+'-'+index+'.webp'
   project.querySelector('.counter').textContent=(index+1)+' / '+count
  }
 }
 document.querySelector('[data-home]').onclick=e=>{e.preventDefault();lenis.scrollTo(0,{immediate:true})}
 document.querySelector('#dismiss').onclick=()=>dialog.close()
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}})
 dialog.addEventListener('close',()=>lenis.start())
 return dialog
}
