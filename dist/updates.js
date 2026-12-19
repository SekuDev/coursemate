'use strict';
// Also used by /update, which opens even when an older CourseMate app shell is cached.
const Updates=(()=>{
 const build='2026.12.19.1',seenKey='cm.release.seen';
 const standalone=document.querySelector('#standalone-update');
 const worker=navigator.serviceWorker;
 let reg,observed,checking=false,applying=false,changed=false,seen=false;
 let message='',progress=null;
 try{seen=localStorage.getItem(seenKey)===build}catch{}
 const waiting=()=>!!reg?.waiting;
 const label=()=>changed?'Open new version':applying?'Updating…':waiting()?'Update now':reg?.installing?'Downloading…':checking?'Checking…':'Check for updates';
 const note=()=>changed?'Update complete. Reopen CourseMate to see the changes.':applying?'Finishing the update…':waiting()?'A new version is ready. Your saved study progress stays on this device.':reg?.installing?'Downloading study files…':checking?'Checking for updates…':message;
 function sync(){
  const root=document.documentElement;
  root.classList.toggle('update-ready',changed||waiting());
  for(const b of document.querySelectorAll('[data-update-button]')){
   b.textContent=label();b.disabled=!!(applying||checking||reg?.installing)&&!changed&&!waiting();
   if(applying&&!changed)b.disabled=true;
  }
  for(const s of document.querySelectorAll('[data-update-status]'))s.textContent=note();
  for(const bar of document.querySelectorAll('[data-download]')){
   bar.hidden=!(reg?.installing||applying||checking||changed);
   if(changed||applying)bar.value=1;
   else if(progress!==null&&reg?.installing)bar.value=progress;
   else bar.removeAttribute('value')
  }
  for(const title of document.querySelectorAll('[data-release-title]'))title.textContent=changed?'Update complete':waiting()?'Update ready':'Meet the new CourseMate';
  for(const title of document.querySelectorAll('[data-release-action]'))title.textContent=changed?'Reopen the app':waiting()?'View update':'See what’s new';
  for(const title of document.querySelectorAll('[data-release-banner]'))title.hidden=seen&&!waiting()&&!changed;
  for(const el of document.querySelectorAll('[data-hide-news]'))el.hidden=waiting()||changed;
  for(const title of document.querySelectorAll('[data-version]'))title.textContent=build;
 }
 function hide(){
  seen=true;
  try{localStorage.setItem(seenKey,build)}catch{}
  sync()
 }
 function banner(){
  return `<aside class="news" data-release-banner ${seen&&!waiting()&&!changed?'hidden':''}><button type="button" class="news-open" data-do="news">
   <span class="news-art">${portrait('cards')}${ic('Sparkles',18)}</span>
   <span><b data-release-title>Meet the new CourseMate</b><small><span data-release-action>See what’s new</span>${ic('ChevronRight',15)}</small></span>
   </button>${ico('hideNews','X','Dismiss this announcement','news-close').replace('type="button"','type="button" data-hide-news')}</aside>`
 }
 function panel(){
  return `<section class="update-panel"><div class="between"><h3>App updates</h3><small>Version <span data-version>${build}</span></small></div>
    <small data-update-status role="status"></small><progress data-download max="1" hidden aria-label="Update progress"></progress>
    <button type="button" data-update-button class="btn soft" data-do="runUpdate">Check for updates</button></section>`
 }
 function news(){
  dialog('What’s new',`<div class="news-hero">${ribbon()}${portrait('books')}<h3>A new look for CourseMate</h3><p>December 19, 2026</p></div>
  <div class="whats-new">${[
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
  reg.addEventListener('updatefound',observe);
  observe()
 }
 function reopen(){
  if(standalone)location.replace('./#home');else location.reload()
 }
 if(worker){
  worker.addEventListener('message',event=>{
   if(event.data?.type==='cm:progress'&&event.data.total>0){
    progress=event.data.count/event.data.total;
    sync()
   }
  });
  let existing=!!worker.controller;
  worker.addEventListener('controllerchange',()=>{
   if(existing||applying){changed=true;sync();if(applying)setTimeout(reopen,450)}
   existing=true
  });
 }
 async function run(){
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
  actions.news=news;
  actions.hideNews=hide;
  actions.runUpdate=run
 }
 return {attach,sync,banner,news,panel,run}
})();
