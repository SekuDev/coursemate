'use strict';
// Also used by /update, which opens even when an older CourseMate app shell is cached.
const Updates=(()=>{
 const build='2026.12.19.3',seenKey='cm.release.seen';
 const standalone=document.querySelector('#standalone-update');
 const worker=navigator.serviceWorker;
 let reg,observed,checking=false,applying=false,changed=false,seen=false;
 let auto=true,autoTimer=0,deferring=false,automatic=false,lastCheck=0,celebrated=false;
 try{auto=localStorage.getItem('cm.auto')!=='off'}catch{}
 const homeSafe=()=>!standalone&&typeof route!=='undefined'&&route==='home'&&!document.hidden&&!modal.open&&!S.session&&!S.timer;
 function schedule(){
  if(!auto||deferring||applying||!waiting()||!homeSafe()){
   if(autoTimer){clearTimeout(autoTimer);autoTimer=0}
   return
  }
  if(autoTimer)return;
  autoTimer=setTimeout(()=>{
   autoTimer=0;
   if(auto&&waiting()&&!deferring&&homeSafe()){automatic=true;run()}
  },6000)
 }
 function celebrate(){
  if(celebrated||standalone)return;
  try{if(localStorage.getItem('cm.confirmed')===build)return}catch{}
  if(document.hidden||modal.open||route==='session'||route==='welcome'||document.querySelector('#launch'))return;
  celebrated=true;
  try{localStorage.setItem('cm.confirmed',build)}catch{}
  const el=document.createElement('aside');
  el.className='release-success';el.setAttribute('role','status');
  el.innerHTML=Motion.seal()+'<div><b>CourseMate updated</b><small>Step 3 of 3 · Version '+build+' verified</small></div>'+ic('Sparkles',24);
  document.body.append(el);
  if(Motion.on())Motion.burst(el,true);
  setTimeout(()=>el.remove(),4400)
 }
 let confirmed=false;
 function confirmBuild(){
  if(!standalone)worker?.controller?.postMessage?.({type:'cm:version'})
 }
 let message='',progress=null;
 try{seen=localStorage.getItem(seenKey)===build}catch{}
 const waiting=()=>!!reg?.waiting;
 const label=()=>changed?'Open new version':applying?'Updating…':waiting()?'Update now':reg?.installing?'Downloading…':checking?'Checking…':'Check for updates';
 const note=()=>changed?'New files activated. Reopen to finish.':applying?'Finishing the update…':waiting()?'A new version is ready. Your saved study progress stays on this device.':reg?.installing?'Downloading study files…':checking?'Checking for updates…':message;
 function sync(){
  schedule();
  if(confirmed)celebrate();
  const stage=changed?2:applying?1:0;
  for(const meter of document.querySelectorAll('[data-stage]')){
   meter.hidden=!stage;
   meter.textContent=stage===1?'Step 1 of 3 · Applying update':'Step 2 of 3 · Opening the new version'
  }
  const root=document.documentElement;
  for(const control of document.querySelectorAll('[data-auto-update]'))control.checked=auto;
  for(const el of document.querySelectorAll('[data-home-update]'))el.hidden=!(waiting()||changed||applying||reg?.installing&&worker?.controller);
  for(const el of document.querySelectorAll('[data-delay]'))el.hidden=!autoTimer;
  for(const el of document.querySelectorAll('[data-saved-status]'))el.textContent=navigator.onLine===false?'Offline · Saved study files':worker?.controller?'On this device':'Preparing offline access';
  for(const el of document.querySelectorAll('[data-release-banner]'))el.classList.toggle('downloading',!!reg?.installing||applying);
  root.classList.toggle('update-ready',changed||waiting());
  for(const b of document.querySelectorAll('[data-update-button]')){
   b.textContent=label();b.disabled=!!(applying||checking||reg?.installing)&&!changed&&!waiting();
   if(applying&&!changed)b.disabled=true;
  }
  for(const s of document.querySelectorAll('[data-update-status]'))s.textContent=note();
  for(const bar of document.querySelectorAll('[data-download]')){
   bar.hidden=!(reg?.installing||applying||checking||changed);
   if(stage)bar.value=stage/3;
   else if(progress!==null&&reg?.installing)bar.value=progress;
   else bar.removeAttribute('value')
  }
  for(const title of document.querySelectorAll('[data-release-title]'))title.textContent=changed?'Update complete':waiting()?'Update ready':'Inside this update';
  for(const title of document.querySelectorAll('[data-release-action]'))title.textContent=changed?'Reopen the app':waiting()?'View update':'See what’s new';
  for(const title of document.querySelectorAll('[data-release-banner]'))title.hidden=seen||waiting()||changed||!!(reg?.installing&&worker?.controller);
  for(const el of document.querySelectorAll('[data-hide-news]'))el.hidden=waiting()||changed;
  for(const title of document.querySelectorAll('[data-version]'))title.textContent=build;
 }
 function hide(){
  seen=true;
  try{localStorage.setItem(seenKey,build)}catch{}
  sync()
 }
 function banner(){
  return `<section data-home-update class="update-panel home-download" hidden>
    <div class="between"><h3>CourseMate update</h3>${ic('CloudDownload',23)}</div>
    <span role="status" data-update-status></span><small data-stage hidden></small><progress data-download max="1" aria-label="Update progress"></progress>
    <div data-delay hidden><small>Applying automatically in 6 seconds</small><i></i>${btn('delayUpdate','Later','','textbtn')}</div>
    <button type="button" data-update-button class="btn blue" data-do="runUpdate">Update now</button>
   </section><aside class="news" data-release-banner ${seen&&!waiting()&&!changed?'hidden':''}><button type="button" class="news-open" data-do="news">
   <span class="news-art">${portrait('cards')}${ic('Sparkles',18)}</span>
   <span><b data-release-title>Inside this update</b><small><span data-release-action>See what’s new</span>${ic('ChevronRight',15)}</small></span>
   </button>${ico('hideNews','X','Dismiss this announcement','news-close').replace('type="button"','type="button" data-hide-news')}</aside>`
 }
 function panel(){
  return `<section class="update-panel"><div class="between"><h3>App updates</h3><small>Version <span data-version>${build}</span></small></div>
    <small data-saved-status></small><div class="pref-list"><label class="check"><input type="checkbox" data-auto-update ${auto?'checked':''}>Automatic updates</label></div>
    <small>Apply updates on Home when no study session or timer is running.</small>
    <small data-update-status role="status"></small><small data-stage hidden></small><progress data-download max="1" hidden aria-label="Update progress"></progress>
    <button type="button" data-update-button class="btn soft" data-do="runUpdate">Check for updates</button></section>`
 }
 function news(){
  dialog('What’s new',`<div class="news-hero">${ribbon()}${portrait('books')}<h3>A new look for CourseMate</h3><p>December 19, 2026</p></div>
  <div class="whats-new">${[
   ['books','A new opening','Replay the pulse and turning pages from Settings. Each study tab now has its own layout.'],
   ['quiz','Practice history','Check your recent accuracy before starting a quiz.'],
   ['timer','Automatic updates','Check for a new version in Settings or let CourseMate update on Home. A checkmark confirms when the new version starts.'],
   ['cards','Home and Learn','Jump back into a lesson, open a quiz or switch between a list and a grid.'],
   ['quiz','Practice','Search subjects, pick a question count and choose Tutor or Timed exam.'],
   ['steth','Skills lab and Planner','Explore the illustrated tools and add a suggested lesson to your week.'],
   ['calendar','Make it yours','Open Settings at the top right for 22 backgrounds, dark mode, text size and motion.']
  ].map(([art,title,copy])=>`<div>${portrait(art)}<div><b>${title}</b><p>${copy}</p></div></div>`).join('')}</div>
  ${panel()}${btn('settings','Open Settings','Settings','btn blue')}`);
  hide()
 }
 function observe(){
  const job=reg.installing;
  if(job&&job!==observed){
   observed=job;progress=null;
   job.addEventListener('statechange',()=>{
    if(job.state==='redundant')message='The download stopped. Reconnect and check again.';
    if(job.state==='installed'||job.state==='activated')progress=1;
    if(job.state==='activated'&&!changed)message='CourseMate is ready.';
    sync();
    if(job.state==='installed')setTimeout(sync,100)
   })
  }
  sync()
 }
 function attach(registration){
  if(reg===registration){observe();return}
  reg=registration;
  confirmBuild();
  reg.addEventListener('updatefound',observe);
  observe()
 }
 function reopen(){
  if(!standalone&&typeof modal!=='undefined'&&((automatic&&!homeSafe())||(!automatic&&modal.open&&!modal.querySelector('[data-update-button]')))){applying=false;sync();return}
  if(standalone)location.replace('./#home');else location.reload()
 }
 if(worker){
  worker.addEventListener('message',event=>{
   if(event.data?.type==='cm:active'&&event.source===worker.controller&&event.data.build===build&&event.data.upgraded){
    confirmed=true;celebrate();setTimeout(celebrate,2200)
   }
   if(event.data?.type==='cm:progress'&&event.data.total>0){
    progress=event.data.count/event.data.total;
    sync()
   }
  });
  let existing=!!worker.controller;
  worker.addEventListener('controllerchange',()=>{
   if(existing||applying){changed=true;sync();if(applying)setTimeout(reopen,850)}
   existing=true;confirmBuild()
  });
 }
 async function run(){
  if(!standalone&&typeof modal!=='undefined'&&modal.open&&modal.querySelector('#settings')&&(changed||waiting())){
   if(modal.querySelector('#settings').dataset.edited){toast('Save your settings first, then update.');return}
  }
  if(changed){reopen();return}
  if(checking||applying)return;
  if(!worker){message='Open CourseMate in a browser that supports offline apps.';sync();return}
  if(waiting()){
   applying=true;sync();
   try{reg.waiting.postMessage({type:'cm:activate'})}
   catch{applying=false;sync();return}
   setTimeout(()=>{
    if(!changed){applying=false;message='Close all CourseMate windows and reopen the app to finish.';sync();for(const el of document.querySelectorAll('[data-update-status]'))el.textContent=message}
   },8000);return
  }
  checking=true;message='';progress=null;sync();
  try{
   if(navigator.onLine===false)throw Error('offline');
   if(!reg)attach(await worker.register('./sw.js',{updateViaCache:'none'}));
   if(!reg.installing&&!reg.waiting)await reg.update();
   observe();
   if(!reg.installing&&!reg.waiting)message='You’re up to date.';
  }catch{message='Couldn’t check for updates. Connect to the internet and try again.'}
  finally{checking=false;sync()}
 }
 if(standalone){
  document.querySelector('[data-update-button]').addEventListener('click',run);
  run()
 }else{
  actions.delayUpdate=()=>{deferring=true;sync()};
  document.addEventListener?.('input',ev=>{if(ev.target.form?.id==='settings')ev.target.form.dataset.edited='1'});
  document.addEventListener?.('change',ev=>{
   if(!ev.target.hasAttribute?.('data-auto-update'))return;
   auto=ev.target.checked;deferring=false;
   try{localStorage.setItem('cm.auto',auto?'on':'off')}catch{}
   sync()
  });
  const check=()=>{
   if(document.hidden||!reg||!auto||checking||waiting()||reg.installing||navigator.onLine===false||Date.now()-lastCheck<60000)return;
   lastCheck=Date.now();reg.update().catch(()=>{})
  };
  document.addEventListener?.('visibilitychange',()=>{sync();check()});
  document.addEventListener?.('close',()=>setTimeout(sync,0),true);
  document.addEventListener?.('DOMContentLoaded',()=>setTimeout(check,2600));
  if(typeof window!=='undefined'){
   window.addEventListener('online',()=>{sync();check()});window.addEventListener('offline',sync);
   window.addEventListener('pageshow',check);
   setInterval(check,15*60*1000)
  }
  actions.news=news;
  actions.hideNews=hide;
  actions.runUpdate=()=>{automatic=false;return run()}
 }
 return {attach,sync,banner,news,panel,run}
})();
