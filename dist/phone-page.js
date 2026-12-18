'use strict';
document.addEventListener('DOMContentLoaded',()=>{
 const sample=document.body.dataset.test;
 S=initial();S.theme=document.body.dataset.themeTest;S.large=document.body.dataset.sizeTest==='true';
 const to=sample==='chooser'?'practice':sample==='settings'?'home':sample;
 if(sample==='session')S.session={keys:['sh-heart~0'],order:[[0,1,2,3]],mode:'quiz',index:0,answers:[],title:'Quick quiz'};
 if(to==='lesson/sh-heart'){S.last='sh-heart';S.reads[S.last]=dayKey()}
 document.getElementById('launch')?.remove();
 let start=performance.now();
 let count=0;
 const measure=t=>{
  if(t-start<800){count++;requestAnimationFrame(measure)}
  else document.body.dataset.frames=(document.body.dataset.frames||'First / settled / transition  ')+Math.round(count*1000/(t-start))+' fps  ';
 };
 requestAnimationFrame(measure);
 if(parent.document.querySelectorAll('iframe').length===1){
  setTimeout(()=>{count=0;start=performance.now();requestAnimationFrame(measure)},2200);
  if(sample==='home')setTimeout(()=>{count=0;start=performance.now();requestAnimationFrame(measure);location.hash='learn'},4200);
 }
 location.hash=to;
 window.addEventListener('hashchange',()=>{if(sample==='chooser')actions.selectPool();if(sample==='settings')actions.settings()},{once:true})
})
