// Start at the calendar's HTML insertion point, independent of the page reveal.
(()=>{
 const queued=(...args)=>queued.q.push(args)
 const ns=(...args)=>ns.q.push(args)
 ns.q=[];queued.q=[];queued.ns={arceaus:ns};queued.loaded=true
 window.Cal=queued
 ns('init','arceaus',{origin:'https://app.cal.com'})
 queued('initNamespace','arceaus')
 const status=document.querySelector('.booking-status')
 const slow=setTimeout(()=>{status.textContent='Calendar taking a moment? Open it directly below.'},6500)
 const failure=()=>{clearTimeout(slow);status.textContent='Open the calendar below to choose a time.'}
 ns('on',{action:'linkReady',callback:()=>{clearTimeout(slow);status.hidden=true}})
 ns('on',{action:'linkFailed',callback:failure})
 ns('inline',{elementOrSelector:'#calendar',calLink:'arceaus-studios-30mvqy/15min',config:{layout:'month_view',theme:'light'}})
 const js=document.createElement('script');js.async=true;js.src='https://app.cal.com/embed/embed.js';js.onerror=failure
 document.head.append(js)
})()
