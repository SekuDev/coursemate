'use strict';
// Background choices stay local, outside account and study exports.
const Campus=(()=>{
 const surfaces=['Automatic','Felt','Fluted glass','Thermal','Ripples','Graphite','Alpine','Blueprint','Halftone','Grain','Meadow','Dither','Paper','Contours','Clouds','Mosaic','Lens','Stipple','Square dots','Soft focus','Iridescent','Brushwork','Code'];
 const decks={home:13,learn:16,practice:7,lab:3,planner:6};
 let choice=0,photo='';
 try{choice=Number(localStorage.getItem('cm.surface.v1'))||0}catch{}
 function save(n){
  choice=Number.isInteger(+n)&&surfaces[+n]?+n:0;
  try{localStorage.setItem('cm.surface.v1',choice);return true}catch{return false}
 }
 function apply(){
  const tab=active[route]||route;
  const root=document.documentElement;
  root.dataset.space=tab;
  root.dataset.personal=choice?'on':'off';
  root.dataset.surface=choice||decks[tab]||7;
 }
 function patterns(){
  return `<details class="surface-picker"><summary>${ic('Palette',20)} Background <span>${surfaces[choice]||surfaces[0]}</span>${ic('ChevronDown',17)}</summary>
    <fieldset><legend>Choose a study background</legend>
    <div class="surface-preview" data-surface="${choice}" aria-hidden="true"><b>${surfaces[choice]||surfaces[0]}</b>${portrait('books')}</div>
    <div class="surface-grid">${surfaces.map((title,i)=>`<label><input type="radio" name="surface" value="${i}" ${choice===i?'checked':''}>
    <i data-surface="${i}" class="swatch"></i><span>${title}</span></label>`).join('')}</div>
    <label class="local-photo" ${choice!==19?'hidden':''}>Optional photo<input type="file" id="campus-photo" accept="image/png,image/jpeg,image/webp"><small>Blurred for this window only. Your photo stays on this device.</small></label></fieldset></details>`;
 }
 document.addEventListener('change',event=>{
  const f=event.target;
  if(f.name==='surface'){
   $('.surface-picker summary span').textContent=surfaces[+f.value];
   const preview=$('.surface-preview');
   preview.dataset.surface=f.value;
   preview.querySelector('b').textContent=surfaces[+f.value];
   $('.local-photo').hidden=f.value!=='19';
  }
  if(f.id==='campus-photo'&&f.files[0]){
   const picked=f.files[0];
   if(!['image/jpeg','image/png','image/webp'].includes(picked.type)||picked.size>8000000){f.value='';toast('Choose a JPG, PNG or WebP up to 8 MB.');return}
   if(photo)URL.revokeObjectURL(photo);
   photo=URL.createObjectURL(picked);
   document.documentElement.style.setProperty('--local-picture','url("'+photo+'")')
  }
 });
 return {apply,patterns,save}
})();

const Motion=(()=>{
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const fine=matchMedia('(hover:hover) and (pointer:fine)');
 const smooth='cubic-bezier(.18,.8,.23,1)';
 const spring='cubic-bezier(.21,.86,.34,1.26)';
 let light=!!navigator.connection?.saveData||navigator.deviceMemory<3;
 const running=new Set();
 const on=()=>S.motion&&!quiet.matches&&!document.hidden;
 function stop(){for(const a of running)a.cancel();running.clear()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 quiet.addEventListener?.('change',()=>{if(quiet.matches)stop()});
 const animate=(el,frames,duration=260,easing=smooth,delay=0)=>{
  if(!el?.animate||!on())return;
  try{const a=el.animate(frames,{duration:light?Math.min(160,duration):duration,easing,delay:light?0:delay,fill:'backwards'});
   if(a?.finished){running.add(a);a.finished.then(()=>running.delete(a),()=>running.delete(a))}
   return a
  }catch{return}
 };
 function pop(el){
  animate(el,[{transform:'scale(.88,1.04)'},{transform:'scale(1.08,.96)',offset:.45},{transform:'scale(1)'}],315)
 }
 function flow(parent){
  if(!parent||light||!on())return;
  Array.from(parent.children).slice(0,6).forEach((el,i)=>animate(el,[{opacity:.62,translate:'0 9px'},{opacity:1,translate:'0 0'}],290,smooth,i*28))
 }
 function morph(trigger,target){
  if(!on()||!trigger||!target||light)return;
  const rect=trigger.getBoundingClientRect(),box=target.getBoundingClientRect();
  animate(target,[{translate:Math.max(-100,Math.min(100,rect.left-box.left))+'px '+Math.max(-75,Math.min(75,rect.top-box.top))+'px',scale:'.87 .67',opacity:.15,borderRadius:'45px'},{translate:'0 0',scale:'1',opacity:1}],300)
 }
 function error(el){
  animate(el,[0,-5,4,-3,2,0].map(x=>({translate:x+'px 0'})),300,'ease-in-out')
 }
 const dissolve=el=>animate(el,[{opacity:0,filter:'blur(3px)'},{opacity:1,filter:'none'}],230);
 function favorite(id,added){
  const el=$$('[data-do^="bookmark:"]').find(b=>b.dataset.do==='bookmark:'+id);
  if(el){el.focus({preventScroll:true});pop(el);if(added)burst(el,true)}
 }
 function checked(id){
  const el=$$('[data-do^="toggleTask:"]').find(b=>b.dataset.do==='toggleTask:'+id);
  if(el){pop(el);burst(el,true)}
 }
 function seal(){
  return '<div class="seal" aria-hidden="true"><svg viewBox="0 0 40 40" width="45" height="45"><path pathLength="1" d="M8 21l8 8L32 11" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg></div>'
 }
 function burst(el,tiny=false){
  if(!on()||!el?.animate||light||!document.body.append)return;
  const rect=el.getBoundingClientRect(),inDialog=modal.open&&modal.contains(el);
  const plane=document.createElement('div');plane.className='particles';plane.setAttribute('aria-hidden','true');
  const frame=inDialog?modal.getBoundingClientRect():{left:0,top:0};
  const left=rect.left+rect.width/2-frame.left,top=rect.top+(tiny?rect.height/2:80)-frame.top;
  plane.style.left=left+'px';plane.style.top=(top+(inDialog?modal.scrollTop:0))+'px';
  (inDialog?modal:document.body).append(plane);
  for(let i=0;i<(tiny?8:22);i++){
   const piece=document.createElement('i'),theta=i*2.4;
   const x=Math.cos(theta)*(tiny?27:65+60*Math.random()),y=Math.sin(theta)*(tiny?28:92)-18;
   plane.append(piece);
   animate(piece,[{transform:'translate(0,0) scale(.35)'},{transform:`translate(${x*.68}px,${y-(tiny?3:31)}px) rotate(140deg)`,offset:.48,opacity:1},{transform:`translate(${x}px,${y+(tiny?11:78)}px) rotate(330deg)`,opacity:0}],tiny?420:750,'cubic-bezier(.12,.54,.44,1)',i*3)
  }
  setTimeout(()=>plane.remove(),920)
 }
 function answer(ok,mode){
  const target=$('.question .'+(mode==='exam'?'picked':ok?'correct':'incorrect'));
  if(mode!=='exam'&&!ok)error(target);else pop(target?.querySelector('span'));
  animate($('.question .feedback'),[{opacity:.25,translate:'0 8px'},{opacity:1,translate:'0 0'}]);
 }
 function week(back){
  animate($('.calendar'),[{translate:(back?-15:15)+'px 0',opacity:.7},{translate:'0 0',opacity:1}]);
  pop($('.calendar .on b'))
 }
 function flip(){
  animate($('.recall'),[{transform:'perspective(760px) rotateY(-76deg)'},{transform:'perspective(760px) rotateY(2deg)',offset:.82},{transform:'perspective(760px) rotateY(0)'}],365);
 }
 let sample=0, strained=0;
 function adapt(){
  if(light||sample||document.querySelector("#launch")||!window.requestAnimationFrame||document.hidden)return;
  let previous=0,count=0,slow=0;
  function frame(t){
   if(document.hidden){sample=0;return}
   if(previous&&t-previous>42)slow++;
   previous=t;
   if(++count<13){sample=requestAnimationFrame(frame);return}
   sample=0;
   strained=slow>=4?strained+1:0;
   if(strained>=2){light=true;document.documentElement.classList.add('lite')}
  }
  sample=requestAnimationFrame(frame)
 }
 function enter(prev,next,stay){
  if(light)document.documentElement.classList.add('lite');
  if(!on()){stop();return}if(stay||!main.animate)return;stop();
  const rank=p=>navItems.findIndex(([id])=>id===(active[p]||p));
  const from=rank(prev),to=rank(next);
  if(next!=='welcome'){
   main.getAnimations().forEach(a=>a.cancel());
   const dir=Math.sign(to-from);
   const dx=dir*(light?10:30);
   animate(main,[{transform:'translate3d('+dx+'px,'+(dir?0:10)+'px,0) scale(.988)',opacity:.89},{transform:'translate3d(0,0,0) scale(1)',opacity:1}],dir?335:255,'cubic-bezier(.17,.84,.22,1)');
   if(!light){
    const art=$('.cover-art,.featured-model,.paper-date,.tally',main);
    animate(art,[{transform:'translate3d('+dir*14+'px,8px,0) rotate(-4deg) scale(.94)'},{transform:'translate3d(0,-2px,0) rotate(1deg) scale(1.015)',offset:.74},{transform:'none'}],460);
    const tray=$('.week-card,.shelves,.lab-grid,.configure,.week-view',main);
    animate(tray,[{translate:'0 12px'},{translate:'0 0'}],365,smooth,25);
   }
  }
  if(from!==to&&to>=0){
   for(const nav of $$('.inside,.bottom')){
    const current=$('.current',nav);
    if(!current||!current.offsetWidth)continue;
    const prior=from>=0?nav.children[from]:null;
    const dx=prior?prior.offsetLeft-current.offsetLeft:0;
    const chip=$('.active-glass',current);
    animate(chip,[{transform:`translateX(${dx}px) scale(.96,.97)`},{transform:`translateX(${dx*.35}px) scale(1.21,.92)`,offset:.42},{transform:'translateX(0) scale(1)'}],395,'cubic-bezier(.22,.88,.26,1.085)');
    animate($('svg',current),[{transform:'scale(.86,1.12)',filter:'blur(2px)'},{transform:'translateY(-3px) scale(1.14)',filter:'none',offset:.6},{transform:'none',filter:'none'}],320)
   }
  }
  adapt()
 }
 let moving,frameId;
 function reset(){
  if(moving){moving.style.removeProperty('--rx');moving.style.removeProperty('--ry');moving=null}
  if(frameId)cancelAnimationFrame(frameId);frameId=0;
 }
 document.addEventListener('pointermove',ev=>{
  if(!fine.matches||light||!on()||ev.pointerType==='touch')return;
  const target=ev.target.closest('[data-tilt]');
  if(moving!==target)reset();
  if(!target||frameId)return;
  moving=target;
  frameId=requestAnimationFrame(()=>{
   frameId=0;
   const r=target.getBoundingClientRect();
   target.style.setProperty('--rx',(0.5-(ev.clientY-r.top)/r.height)*6+'deg');
   target.style.setProperty('--ry',((ev.clientX-r.left)/r.width-.5)*7+'deg')
  })
 },{passive:true});
 document.addEventListener('pointerleave',reset);
 document.addEventListener('invalid',ev=>error(ev.target),true);
 document.addEventListener('change',ev=>{if(ev.target.matches('input[type=checkbox]'))pop(ev.target)});
 return {on,stop,enter,flow,morph,pop,error,seal,burst,dissolve,favorite,checked,answer,week,flip};
})();

