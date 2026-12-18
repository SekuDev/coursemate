'use strict';
// CourseMate Nursing. Each browser profile keeps its own local learning history.
const $=(s,root=document)=>root.querySelector(s),$$=(s,root=document)=>[...root.querySelectorAll(s)];
const main=$('#content'),shell=$('#shell'),modal=$('#modal');
const {lessons:L,subjects:subjects,cases:cases,refs:refs}=CM;
const keys=Object.keys(L),bySubject=Object.fromEntries(subjects.map(s=>[s.id,s])),which={};
const QB={}, bank=[];
for(const s of subjects)for(const id of s.lessons){
 which[id]=s;
 L[id].quiz.forEach((q,i)=>{const key=id+'~'+i;QB[key]={key,id,q};bank.push(key)});
}
for(const c of cases)c.qs.forEach((q,i)=>{const key=c.id+'~'+i;QB[key]={key,id:c.lid,caseId:c.id,q}});
const e=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),
rich=v=>e(v).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>'),
ic=(n,w=20)=>n?`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="${n==='Play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]||ICONS.BookOpen}</svg>`:'',
asset=(s,cl='')=>`<img class="${cl}" src="media/${s}.webp" alt="" draggable="false">`,
go=(to,txt,n='',cl='btn')=>`<a class="${cl}" href="#${e(to)}">${ic(n)}${txt}</a>`,
btn=(act,txt,n='',cl='btn',attrs='')=>`<button type="button" data-do="${e(act)}" class="${cl}" ${attrs}>${ic(n)}${txt}</button>`,
ico=(act,n,title,cl='iconbtn')=>btn(act,'',n,cl,`title="${e(title)}" aria-label="${e(title)}"`),
logo=()=>`<a class="brand" href="#welcome" aria-label="CourseMate welcome"><img src="media/mark.svg" width="43" height="43" alt="">CourseMate</a>`,
dayKey=(d=new Date())=>[d.getFullYear(),('0'+(d.getMonth()+1)).slice(-2),('0'+d.getDate()).slice(-2)].join('-'),
offset=(a=0,day=dayKey())=>{let d=new Date(day+'T12:00:00');d.setDate(d.getDate()+a);return dayKey(d)},
nice=(d,opt={month:'short',day:'numeric'})=>new Date(d.length===10?d+'T12:00:00':d).toLocaleDateString('en-US',opt),
num=n=>n.toLocaleString('en-US'),UUID=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2),
empty=(title,text,n='BookOpen',act='')=>`<div class="empty">${ic(n,34)}<h3>${e(title)}</h3><p>${e(text)}</p>${act}</div>`,
progress=(a,b)=>`<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${b||1}" aria-valuenow="${a}"><i style="width:${Math.min(100,100*a/(b||1))}%"></i></div>`;
const storage='cm.nurse.1';
const initial=()=>({name:'',yr:0,target:5,theme:'light',motion:true,haptics:true,sound:false,large:false,activity:{},completed:{},marks:[],last:'',reads:{},answers:{},reviews:{},cards:[],skill:{},history:[],notes:[],tasks:[],tests:[],focus:0,exam:'',session:null});
let S=initial(),storeOK=true;
try{S=Object.assign(S,JSON.parse(localStorage.getItem(storage)||'{}'))}catch{storeOK=false}
function save(){try{localStorage.setItem(storage,JSON.stringify(S));storeOK=true}catch{storeOK=false;toast('Storage unavailable. Export a backup before leaving.')}}
let toastID;
function toast(s){const t=$('#toasts');if(modal.open){let live=$('#modalFeedback',modal);if(!live){live=document.createElement('div');live.id='modalFeedback';live.setAttribute('role','alert');$('.modalbody',modal).append(live)}live.textContent=s;live.scrollIntoView({block:'nearest'});return} t.textContent=s;t.classList.add('show');clearTimeout(toastID);toastID=setTimeout(()=>t.classList.remove('show'),3100)}
function mark(n=1){const d=dayKey();S.activity[d]=(S.activity[d]||0)+n;save()}
function log(type,title,right,total,extra={}){S.history.unshift({type,title,right,total,date:new Date().toISOString(),...extra});S.history=S.history.slice(0,250);save()}
function section(t,act=''){return `<div class="sect"><h2>${t}</h2>${act}</div>`}
function intro(t,sub='',act='',crumb=''){return `<div class="intro"><div>${crumb}<h1>${t}</h1>${sub?`<p>${sub}</p>`:''}</div>${act}</div>`}
function dialog(title,html,wide=false){
 modal.className=wide?'wide':'';modal.innerHTML=`<div class="modalhead"><h2 id="modalTitle">${title}</h2>${ico('close','X','Close dialog')}</div><div class="modalbody">${html}</div>`;
 if(!modal.open)modal.showModal();modal.scrollTop=0; $('.auto',modal)?.focus();
}
function closeModal(){if(modal.open)modal.close();modal.innerHTML=''}
modal.addEventListener('click',ev=>{if(ev.target===modal){const r=modal.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)closeModal()}});
const actions={close:closeModal},forms={},views={};
let route='welcome',arg='',tab='',installEvt,lock=false;
function nav(path){closeModal();if(location.hash==='#'+path)render();else location.hash=path}
function appearance(){document.documentElement.dataset.theme=route==='welcome'?'light':S.theme;document.documentElement.classList.toggle('still',!S.motion);document.documentElement.classList.toggle('large',route!=='welcome'&&S.large)}
function feedback(success=false){
 if(S.haptics&&navigator.vibrate&&navigator.userActivation?.isActive)navigator.vibrate(success?[10,32,14]:7);
 if(S.sound&&success)try{const a=new AudioContext();const tone=a.createOscillator(),vol=a.createGain();tone.connect(vol);vol.connect(a.destination);tone.frequency.value=675;tone.frequency.setValueAtTime(895,a.currentTime+.07);vol.gain.value=.045;vol.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.3);tone.start();tone.stop(a.currentTime+.31);tone.onended=()=>a.close()}catch{}
}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-do],a[href^="#"]');if(!b||b.disabled)return;
 if(b.matches('a')){if(b.hash==='#content'){ev.preventDefault();main.focus();return}if(modal.open)closeModal();if(b.hash===location.hash){ev.preventDefault();render()}return}
 const [name,...values]=b.dataset.do.split(':');if(!actions[name])return;
 if(!['switchOrgan','close','answer','rate'].includes(name))feedback();
 try{await actions[name](...values)}catch(err){toast(err.message||'Please try again.')}
});
document.addEventListener('submit',async ev=>{
 const form=ev.target;if(!forms[form.id])return;ev.preventDefault();if(form.dataset.busy)return;form.dataset.busy='1';let button=$('[type=submit]',form);if(button)button.disabled=true;
 try{await forms[form.id](Object.fromEntries(new FormData(form)),form)}catch(err){const field=$('.error',form);if(field){field.textContent=err.message;field.focus()}else toast(err.message)}
 finally{delete form.dataset.busy;if(button)button.disabled=false}
});
function portalNav(){
 return `<header class="welcome-header"><div class="wrap inline between">${logo()}<nav class="links" aria-label="Main">${[['top','Overview'],['tools','Study tools'],['subjects','Curriculum'],['plans','Pricing'],['faq','FAQ']].map(([t,n])=>btn('scroll:'+t,n,'','jump '+(t==='top'?'selected':''))).join('')}</nav><div class="inline navend">${btn('account',cloudUser()?'Account':'Sign in','','textbtn signin')}${go('home',S.last||S.history.length?'Open app':'Get started','','btn blue compact')}${ico('menu','Menu','Menu','iconbtn mobmenu')}</div></div></header>`
}
actions.scroll=id=>{closeModal();document.getElementById(id)?.scrollIntoView({behavior:S.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'})}
actions.menu=()=>dialog('CourseMate',`<nav class="stack">${[['top','Overview'],['tools','Study tools'],['subjects','Curriculum'],['plans','Pricing'],['faq','FAQ']].map(([t,n])=>btn('scroll:'+t,n,'','btn outlined')).join('')}${btn('account',cloudUser()?'Account':'Sign in','UserRound','btn blue')}</nav>`)
const navItems=[['home','Home','House'],['learn','Learn','BookOpen'],['practice','Practice','ClipboardCheck'],['lab','Skills lab','Stethoscope'],['planner','Planner','CalendarDays']];
const active={subject:'learn',lesson:'learn',reference:'learn',search:'learn',session:'practice',cards:'practice',case:'lab',cases:'lab',math:'lab',atlas:'lab',micro:'lab',skills:'lab',station:'lab',notes:'planner',focus:'planner',stats:'home',author:'practice',board:'practice'};
function insideNav(){
 let nav=navItems.map(([to,name,n])=>go(to,name,n,(active[route]||route)===to?'navlink current':'navlink')).join('');
 return `<header class="appheader"><div class="wrap inline between">${logo()}<nav class="inside">${nav}</nav><div class="inline navend">${S.timer?go('focus','<span data-timer>Focus</span>','Timer','tag'):''}${ico('search','Search','Search lessons, cases and terms')}${btn('settings',S.name?e(S.name[0].toUpperCase()):ic('UserRound'),'','profile','aria-label="Profile and settings"')}</div></div></header><nav aria-label="Study navigation" class="bottom">${nav}</nav>`;
}
function render(stay=false){
 let old=scrollY;closeModal();
 [route,arg='',tab='']=(location.hash.slice(1)||'welcome').split('/');
 if(!Object.hasOwn(views,route))route='welcome';
 document.body.className=route==='welcome'?'landing':'student';
 appearance();let h=route==='welcome'?'':insideNav();if(shell.innerHTML!==h)shell.innerHTML=h;
 let html=views[route]();main.className=route==='welcome'?'':'app wrap page-'+route;
 main.innerHTML=html;document.title=(route==='welcome'?'CourseMate Nursing':(main.querySelector('h1')?.textContent?.slice(0,80)||'Study')+' | CourseMate');
 if(!stay){window.scrollTo(0,0);main.focus({preventScroll:true});if(S.motion&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&route!=='welcome')main.animate([{transform:'translateY(5px)',opacity:.91},{transform:'none',opacity:1}],{duration:240,easing:'ease-out'})}else window.scrollTo(0,old);
 if(route==='search'||route==='learn'&&arg==='search')$('#search-all')?.focus({preventScroll:true});
 observer?.disconnect();if(route==='welcome')observeWelcome();
 updateTimer();if(route==='session')quizTick();
}
window.addEventListener('hashchange',()=>render());
window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();installEvt=ev});
window.addEventListener('appinstalled',()=>{installEvt=null;toast('CourseMate installed')});
actions.install=async()=>{
 if(installEvt){const p=installEvt;installEvt=null;await p.prompt();return}
 dialog('Install CourseMate',`<div class="tinted"><b>${ic('Smartphone')} On Android</b><p>Open the site in Chrome. Open the browser menu and choose Install app or Add to Home screen.</p></div><div class="tinted"><b>${ic('Share')} On iPhone or iPad</b><p>Open the site in Safari. Tap Share, then Add to Home Screen. Choose Add.</p></div><p>On desktop, look for the install option in the browser menu or address bar. Availability depends on your browser and host.</p><p>Open it online first. Account access and payments always need a connection.</p>`)
};
const models=[
 ['heart','Heart','sh-heart',['Aorta','The aorta carries oxygen-rich blood from the left ventricle to the body.'],['Left ventricle','This chamber pumps into the aorta. Its thick muscular wall generates the force needed for systemic circulation.'],'Pulse','72','bpm','HeartPulse'],
 ['lungs','Lungs','sh-resp-ap',['Trachea','The trachea carries air to the two main bronchi, which branch into smaller airways.'],['Left lung','The left lung has two lobes. The heart occupies some of the space on this side.'],'Breaths','16','/min','Wind'],
 ['brain','Brain','sh-nervous',['Cerebrum','The largest region of the brain supports thought, movement, sensation and language.'],['Cerebellum','This structure helps coordinate precise movements and balance.'],'Cerebrum','4','lobes','Brain']
];
let organ=0,observer;
const wave=()=>`<svg class="trace" viewBox="0 0 152 33" preserveAspectRatio="none" aria-hidden="true"><path d="M0 18H14l4 -4 4 4h8l4 6 5 -22 5 28 4 -12h8q5 -11 10 0h18l4 -4 4 4h8l4 6 5 -22 5 28 4 -12h8q5 -11 10 0h16" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.3"/></svg>`
function illustration(){
 const [img,n,id,one,two,metric,value,unit,icon]=models[organ];
 return `<div class="visual ${img}">
 <div class="orbits" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b><b></b><b></b><b></b></div>
 <button class="model" data-do="detail:0" aria-label="Explore the ${n.toLowerCase()}">${asset(img,'anatomy')}</button>
 <div class="point first"><i></i><span></span>${btn('detail:0',one[0]+ic('Plus',15),'','callout')}</div>
 <div class="point second"><i></i><span></span>${btn('detail:1',two[0]+ic('Plus',15),'','callout')}</div>
 <button class="vital" data-do="vital" aria-label="Explore ${metric}"><span>${ic(icon,16)}${metric}</span><strong>${value} <small>${unit}</small></strong>${organ===0?wave():organ===1?`<svg class="trace" viewBox="0 0 140 30"><path d="M1 26Q13 26 19 9T36 9T53 26 70 9T87 9T104 26 121 9T139 9" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`:'<small>each side</small>'}</button>
 <div class="selector" role="group" aria-label="Explore anatomy">${models.map((m,i)=>btn('switchOrgan:'+i,m[1],m[8],i===organ?'chosen':'',`aria-pressed="${i===organ}"`)).join('')}</div>
 </div>`;
}
actions.switchOrgan=i=>{organ=+i;$('#display').innerHTML=illustration();$('.selector .chosen').focus({preventScroll:true})}
actions.detail=(i)=>{const m=models[organ],[n,p]=m[3+ +i];dialog(n,`<div class="artmini">${asset(m[0])}</div><p>${p}</p><div class="subtle">Illustrative model · ${sourceLink(m[0])}</div><div class="row">${go('lesson/'+m[2],'Open lesson','BookOpen','btn blue')}${btn('startlesson:'+m[2],'Take quiz','ListChecks','btn outlined')}</div>`)}
actions.vital=()=>dialog(models[organ][5],`<p>${['At 72 beats per minute, how many beats would you count in 15 seconds if the rhythm were regular?','At 16 breaths per minute, how many complete breaths would you expect over 30 seconds at a steady rate?','Name the four main lobes in one cerebral hemisphere.'][organ]}</p><details class="faq"><summary>Reveal answer</summary><p>${['18 beats. Fifteen seconds is one quarter of a minute, so divide 72 by four.','8 breaths. A half-minute is half the time, so divide 16 by two.','Frontal, parietal, temporal and occipital lobes.'][organ]}</p></details><p class="subtle">Illustrative exercise. No sensor readings are taken.</p>${go('lesson/'+models[organ][2],'Study this topic','BookOpen','btn blue')}`)
function sourceLink(k){return refs[k]?`<a class="source" rel="noopener noreferrer" target="_blank" href="${e(refs[k][1])}">${e(refs[k][0])} ${ic('ExternalLink',14)}</a>`:''}
function tools(){
 return `<div class="toolgrid">${[['cards','Flashcards','Recall key concepts','cards'],['quiz','Practice quizzes','Test your knowledge','practice'],['cases','Clinical cases','Think through patient care','cases'],['calc','Dosage math','Practice calculations','math']].map(([img,n,sub,to])=>`<a class="tool ${img}" href="#${to}">${asset(img)}<div><h3>${n}</h3><span>${sub}</span></div></a>`).join('')}</div>`
}
function observeWelcome(){
 observer?.disconnect();if(!window.IntersectionObserver)return;
 observer=new IntersectionObserver(entries=>{for(let x of entries)if(x.isIntersecting)$$('.links .jump').forEach(el=>el.classList.toggle('selected',el.dataset.do==='scroll:'+x.target.id))},{rootMargin:'-18% 0px -60% 0px'});
 $$('#top,#tools,#subjects,#plans,#faq').forEach(n=>observer.observe(n))
}
views.welcome=()=>`<div class="sky" id="top">${portalNav()}
<section class="hero wrap"><div class="copy">
<div class="eyebrow">${ic('GraduationCap',19)} <span>For nursing students</span></div>
<h1>Study nursing.<br><em>Think clinically.</em></h1>
<p>From your first anatomy class to the PNLE, build confidence with interactive lessons, clinical cases, and practice questions.</p>
<div class="ctas">${go('home',S.history.length||S.last?'Continue studying':'Start learning free','BookOpen','btn blue')}${btn('sample','Try a quick quiz','CirclePlay','btn glass')}</div>
<div class="numbers">${[[keys.length,'Lessons'],[num(bank.length),'Questions'],[cases.length,'Clinical cases']].map(([num,t])=>`<div><b>${num}</b><small>${t}</small></div>`).join('')}</div>
</div><div id="display">${illustration()}</div></section></div>
<section id="tools" class="wrap landtools">${section('Study tools',go('practice','View all tools','LayoutDashboard','textbtn'))}${tools()}</section>
<section id="subjects" class="wrap landblock">${section('Your nursing curriculum',go('learn','All subjects','Library','textbtn'))}
<div class="row filters" data-years>${years(1,false)}</div><div class="subjectgrid" id="yearSubjects">${yearSubjects(1)}</div></section>
<section class="wrap landblock" id="plans"><h2>Choose your plan</h2>${planCards()}</section>
<section id="faq" class="wrap landblock"><h2>Common questions</h2>
${[['Can I use CourseMate offline?','After the study files have loaded on a supported browser, you can review lessons, answer questions, and take notes offline. Check the offline status in Settings. Accounts, external references, and payments need internet access.'],['Where is my progress saved?','Progress stays in this browser on this device. Make a backup in Settings before clearing site data or changing devices. Signing out keeps local study data on this device.'],['Is this an official PNLE reviewer?','CourseMate is an independent study aid. It includes an outline based on a Philippine PRC exam program and original practice items. Your program and official announcements take priority.'],['Can I use this during patient care?','Use CourseMate to study. Cases and calculations are classroom exercises. Check procedures and medication information with your instructor and current facility guidance. Never enter identifiable patient information.']].map(([t,a])=>`<details class="faq"><summary>${t}</summary><p>${a}</p></details>`).join('')}</section>
<footer class="wrap inline between">${logo()}<small>© 2026 M.S.C.</small><div class="row">${btn('sources','Sources','','textbtn')}${btn('privacy','Privacy','','textbtn')}${btn('install','Install','Download','textbtn')}</div></footer>`
window.addEventListener('DOMContentLoaded',()=>{
 if(location.hash.includes('access_token=')||location.hash.includes('error_description=')){history.replaceState(null,'',location.pathname+'#home');toast('Check your confirmation email, then sign in to your account.')}
 if('scrollRestoration'in history)history.scrollRestoration='manual';
 render();setInterval(()=>{updateTimer();quizTick()},1000);
 if('serviceWorker'in navigator&&location.protocol!=='file:')registerStudyFiles();
 if(!storeOK)toast('Local storage is unavailable. Your progress may be temporary.');
});

