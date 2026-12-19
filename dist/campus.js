'use strict';
// The five study spaces share one set of controls, but keep their own imagery.
const portrait = (art, cl='') => `<span aria-hidden="true" class="object ${cl} art-${art}"></span>`;
const ribbon = () => `<svg class="ribbons" viewBox="0 0 560 202" preserveAspectRatio="none" aria-hidden="true" fill="none">${Array.from({length:12},(_,i)=>`<path d="M-8 ${89+i*6} C195 ${245+i*4} 230 ${46+i*14} 403 ${143+i*5} Q515 ${205-i*6} 580 ${20+i*7}"/>`).join('')}</svg>`;
function chapter(title,subtitle,art,controls='',link=''){
 const heading=`<h1>${title}</h1>`;
 if(art==='books')return `<section class="scene library-head"><div>${heading}<p>${subtitle}</p>${progress(totalDone(),keys.length)}</div><div class="bookplate">${portrait('books','cover-art')}</div>${controls}${link}</section>`;
 if(art==='quiz'){
  const [right,n]=accuracy(Object.keys(S.answers));
  const records=S.history.filter(x=>x.type==='Quiz'||x.type==='Exam').slice(0,8).reverse();
  return `<section class="scene practice-head"><div>${heading}${go('stats',n?right+' of '+n+' correct':'View results','ChartNoAxesCombined','results-link')}</div>
  <a href="#stats" class="tally" aria-label="Recent quiz scores">${Array.from({length:8},(_,i)=>{const r=records[i];return `<i style="--height:${r?Math.round(100*r.right/Math.max(1,r.total)):0}%"></i>`}).join('')}<b>${n?pct(right,n):'No attempts yet'}</b></a>${controls}</section>`
 }
 if(art==='calendar')return `<section class="scene date-head"><div class="paper-date"><b>${nice(chosenDay,{month:'short'})}</b><strong>${+chosenDay.slice(-2)}</strong></div><div>${heading}<p>${nice(chosenDay,{weekday:'long'})}</p></div>${link}${controls}</section>`;
 return `<section class="scene clinic-head">${ribbon()}<div>${heading}<p>${cases.length} cases · ${CM.skills.length} skills guides</p></div>${portrait('steth','cover-art')}${controls}</section>`
}
function traceArt(){
 return `<svg viewBox="0 0 220 220" class="scan" aria-hidden="true" fill="none" stroke="currentColor">
 <circle cx="110" cy="110" r="102" stroke-dasharray="1 5" stroke-width="5"/><circle cx="110" cy="110" r="92"/><circle cx="110" cy="110" r="84" stroke-width="3" stroke-dasharray="40 92"/>
 <path d="M2 110h17m182 0h17M110 2v17m0 182v17" stroke-width="2"/></svg>`
}
function studyDays(){
 const start=offset(-((new Date().getDay()+6)%7));
 const week=Array.from({length:7},(_,i)=>offset(i,start));
 const n=week.filter(d=>S.activity[d]).length,goal=S.target;
 return `<section class="week-card panel">
  <div class="between"><a href="#stats" class="goal-caption" aria-label="Weekly goal, ${n} of ${goal} study day${goal===1?'':'s'}. View progress">
    <span class="goal-meter" style="--fill:${Math.min(100,n/goal*100)}%">${ic(n>=goal?'Check':'Target',23)}</span>
    <div><h3>Weekly goal</h3><small><b class="pop-num">${n}</b> of ${goal} study day${goal===1?'':'s'}</small></div></a>
    <div class="inline">${ico('settings','Settings2','Change weekly goal')}${go('stats','','ChartNoAxesCombined','iconbtn stats-link').replace('href=', 'aria-label="View progress" href=')}</div>
  </div>
  <div class="week-days">${week.map(d=>btn('planDate:'+d,`<span>${nice(d,{weekday:'short'})}</span><b>${S.activity[d]?ic('Check',18):+d.slice(-2)}</b>`,'', (d===dayKey()?'now ':'')+(S.activity[d]?'did':''),`aria-label="Plan ${nice(d)}${S.activity[d]?', studied':''}"`)).join('')}</div>
 </section>`;
}
actions.planDate=d=>{chosenDay=d;nav('planner')};
function shortcuts(){
 return `<div class="shortcuts">${[['cards','Flashcards','cards'],['practice','Quizzes','quiz'],['cases','Cases','folder'],['math','Dosage','meds']].map(([to,name,art])=>go(to,portrait(art)+'<b>'+name+'</b>','','mini-tool')).join('')}</div>`;
}
function homePage(){
 const id=nextLesson(),model=models.find(m=>m[2]===id),h=new Date().getHours();
 const today=dayKey(),pending=S.tasks.filter(t=>!t.done&&t.date<=today);
 const greeting=h<12?'Good morning':h<18?'Good afternoon':'Good evening';
 const art=model?asset(model[0],'featured-model'):portrait(({pharma:'meds',micro:'scope',terms:'quiz',ms1:'steth',ha:'steth'})[which[id].id]||'books','cover-art');
 const inProgress=S.last===id;
 return `${Updates.banner()}<div class="hello">
 <div><small>${ic(h<12?'Sunrise':h<18?'Sun':'Moon',17)}${nice(today,{weekday:'long',day:'numeric',month:'long'})}</small>
 <h1>${greeting}${S.name?', <em>'+e(S.name)+'</em>':''}</h1></div>
 <div class="inline">${go('focus',S.timer?'Timer':'Focus','Timer','btn focus-link')}${help('home')}</div></div>
 ${S.session?`<div class="panel between resume"><div><small>In progress</small><b>${e(S.session.title)}</b></div>${go('session','Resume','Play','btn blue')}</div>`:''}
 <div class="desk-grid">
 <section class="next-read" data-tilt>
  ${traceArt()}${art}<div class="lesson-wave" aria-hidden="true">${wave()}</div>
  <div class="lesson-info"><span>${ic('BookOpen',16)}${inProgress?'Continue reading':'Up next'}</span>
   <h2>${e(L[id].t)}</h2><p>${e(which[id].name)}</p>
   <div class="start-row">${go('lesson/'+id,inProgress?'Resume':'Start lesson','Play','btn')}<small>${ic('Clock',15)}${lessonMin(id)} min</small></div>
  </div>
 </section>
 ${studyDays()}</div>
 ${section('Quick practice',go('practice','All tools','','textbtn'))}${shortcuts()}
 <div class="grid two below"><div>${section('Today’s plan',ico('addtask','Plus','Add task'))}<div class="stack">${pending.length?pending.slice(0,4).map(taskTile).join(''):tile('lesson/'+id,'BookOpen',L[id].t,'Suggested reading · '+lessonMin(id)+' min')}${tile('cards','Layers','Recall practice',dueCards().length+(dueCards().length===1?' card due':' cards due'),1)}${go('planner','Open planner','Calendar','btn outlined')}</div></div>
 <div>${section('Study desk')}<div class="stack">${btn('settings',bubble('Settings',1)+'<div><h3>Settings</h3><small>Profile, appearance and updates</small></div>','','item lift')}${tile('notes','NotebookPen','Notebook',S.notes.length+(S.notes.length===1?' note':' notes'),2)}${tile('saved','Bookmark','Saved lessons',S.marks.length+(S.marks.length===1?' topic':' topics'),3)}${tile('reference','Library','Reference desk','Terms, lab values and drug classes',4)}${tile('board','GraduationCap','PNLE review','Five practice areas and mock exams')}</div></div></div>
 ${Pulse.pocket()}`
}

function subjectRow(s){
 const n=subjects.indexOf(s),count=countDone(s),total=s.lessons.length;
 return `<a href="#subject/${s.id}" class="shelf-row tone-${n%5}">
 <span class="spine">${ic(symbols[n],24)}</span>
 <div><h3>${e(s.name)}</h3><small>Year ${s.yr} <i></i> ${count?count+' of ':''}${total} lessons${count?' complete':''}</small>
 ${count?progress(count,total):''}</div>${ic(count===total?'CircleCheck':'ChevronRight',19)}</a>`
}
function learnPage(){
 const y=['0','1','2','3','4'].includes(arg)?+arg:S.yr;
 return chapter('Learn',`${totalDone()} of ${keys.length} lessons done`,'books',help('learn'),
 `<div class="study-links">${go('saved','Saved ('+S.marks.length+')','Bookmark','cover-link')}${go('reference','Reference','Library','cover-link')}</div>`)+
 lookup()+`<div id="browse"><div class="years" role="group" aria-label="Year level" data-years>${years(y)}</div>
 <div class="shelf-heading">${section('Subjects',btn('layout',libraryGrid?'List':'Grid',libraryGrid?'List':'LayoutDashboard','textbtn'))}</div>
 <div id="yearSubjects" class="shelves ${libraryGrid?'shelf-grid':''}">${yearSubjects(y)}</div></div>`;
}
let libraryGrid=false;
try{libraryGrid=localStorage.getItem('cm.library.grid')==='1'}catch{}
actions.layout=()=>{
 libraryGrid=!libraryGrid;
 try{localStorage.setItem('cm.library.grid',libraryGrid?'1':'0')}catch{}
 $('#yearSubjects').classList.toggle('shelf-grid',libraryGrid);
 const b=$('[data-do=layout]');
 b.innerHTML=ic(libraryGrid?'List':'LayoutDashboard')+(libraryGrid?'List':'Grid');
 Motion.flow($('#yearSubjects'))
};

function labPage(){
 const pieces=[['cases','Clinical cases',cases.length+' cases','folder'],['math','Dosage math','4 drills','meds'],['atlas','Anatomy explorer','3D torso','heart'],['micro','Microscope','3 slides','scope']];
 return chapter('Skills lab','Practice with a case or explore a model.','steth',help('lab'))+
 `<div class="lab-grid">${pieces.map(([key,name,sub,art])=>`<a class="lab-piece ${key}" href="#${key}" data-tilt>${art==='heart'?asset('heart'):portrait(art)}<div><h3>${name}</h3><small>${sub}</small></div><span>${ic('ChevronRight',17)}</span></a>`).join('')}</div>
 <div class="grid two lab-lower"><div>${section('Clinical practice')}<div class="stack">
 ${tile('skills','ClipboardCheck','Skills checklists',CM.skills.length+' supervised practice guides',2)}
 ${tile('lesson/cm-sbar','MessageCircle','SBAR handoff','Practice a concise clinical report',4)}
 ${tile('reference','Library','Reference desk','Glossary, drug classes and lab values',3)}
 ${tile('lesson/cm-teach','MessagesSquare','Patient education','Practice teach-back',1)}</div></div>
 <div>${section('Anatomy topics')}<div class="organ-row">${models.map(m=>go('lesson/'+m[2],asset(m[0])+'<b>'+m[1]+'</b>','','organ-link')).join('')}</div>
 ${section('Case practice',go('cases','All cases','','textbtn'))}
 <div class="case-picks">${cases.slice(0,3).map((c,i)=>`<a href="#case/${c.id}" title="${e(c.t)}">${caseAvatar(i)}<span>${e(c.t)}</span></a>`).join('')}</div></div></div>`;
}
// Distinct badges for classroom cases, never real patient images.
function caseAvatar(i){
 const [skin,hair,shirt]=[['#a96443','#2a1934','#355eee'],['#f0bd88','#492041','#9254c3'],['#c07f53','#533a35','#007e88']][i];
 return `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="${shirt}" opacity=".18"/>
 <path fill="${shirt}" d="M5 48Q6 32 24 32T43 48"/>
 <rect x="20" y="27" width="8" height="10" rx="4" fill="${skin}"/>
 <ellipse cx="24" cy="20" rx="11" ry="13" fill="${skin}"/>
 <path fill="${hair}" d="${['M12 22Q6 5 23 5T35 24L31 15Q18 21 16 14Z','M9 34Q4 6 23 5T40 34L34 31L32 18L20 12L14 20L14 30Z','M12 22Q9 12 17 10L14 7Q30 2 34 10Q39 14 35 22L31 14Q24 19 16 15Z'][i]}"/>
 <g fill="#321d2d"><circle cx="20" cy="21" r="1.1"/><circle cx="28" cy="21" r="1.1"/></g><path d="M21 26Q24 28 27 26" fill="none" stroke="#622e30" stroke-linecap="round"/></svg>`;
}


function radioSet(name,legend,items,selected){
 return `<fieldset class="option-group ${name}"><legend>${legend}</legend><div>${items.map(([v,label,icon])=>`<label><input type="radio" name="${name}" value="${v}" ${v===selected?'checked':''}><span>${ic(icon,18)}${label}</span></label>`).join('')}</div></fieldset>`
}
const questionCount=subject=>new Set(groupPool(subject).map(k=>QB[k].q[0].toLowerCase())).size;
function practicePage(){
 return chapter('Practice','Review at your pace or set a timer.','quiz',help('quiz'))+
 `${S.session?`<div class="stack resume">${tile('session','Play','Resume session',S.session.title,2)}</div>`:''}
 <div class="split quiz-layout">
 <div class="panel configure">
 ${form('build',`<div class="between"><h2>Build a quiz</h2>${btn('retry',missed().length+' missed','RotateCcw','textbtn')}</div>
 <div class="subject-picker"><b id="subject-label">Subject</b>
 <input type="hidden" name="subject" value="" id="pool">
 ${btn('selectPool',ic('Library',19)+'<span id="pool-label">All subjects</span>'+ic('ChevronDown',19),'','choose-pool','aria-haspopup="dialog" aria-labelledby="subject-label pool-label"')}</div>
 ${radioSet('size','Questions',[5,10,20,50,100].map(n=>[n,n]),10)}
 ${radioSet('mode','Mode',[['quiz','Tutor','GraduationCap'],['exam','Timed exam','Timer']],'quiz')}
 <label id="duration" hidden>Time limit in minutes<input name="minutes" required type="number" disabled min="1" max="180" value="15"></label>
 <label class="check priority"><input name="adaptive" type="checkbox" checked>Prioritize missed and new questions</label>
 <small id="pool-count" aria-live="polite">${num(questionCount())} available. Feedback after each answer.</small>`,'Start quiz')}
 </div>
 <div class="stack quiz-more">${tile('board','GraduationCap','PNLE review','Practice by exam area',1)}
 ${tile('author','FilePlus','My quizzes','Write and share question sets',2)}
 ${tile('stats','ChartColumn','Results','Accuracy by subject',0)}
 ${btn('retry',bubble('RotateCcw',3)+`<div><h3>Missed questions</h3><small>${missed().length} to revisit</small></div>`,'','item lift')}</div></div>
 <div class="below">${section('Study tools')}${tools()}</div>`
}
function refreshQuiz(){
 const form=$('#build');if(!form)return;
 const exam=form.elements.mode.value==='exam';
 $('#duration').hidden=!exam;
 form.elements.minutes.disabled=!exam;
 const available=questionCount($('#pool').value);
 const n=Math.min(available,+form.elements.size.value);
 for(const f of form.querySelectorAll('.option-group>div')){
  const selected=Array.from(f.children).findIndex(l=>l.querySelector('input').checked);
  f.style.setProperty('--choices',f.children.length);
  f.style.setProperty('--choice',selected)
 }
 $('#pool-count').textContent=num(available)+' available. '+(exam?'Feedback at the end.':'Feedback after each answer.');
 $('button[type=submit]',form).textContent=(exam?'Start exam':'Start quiz')+' · '+n+(n===1?' question':' questions');
}
document.addEventListener('change',ev=>{
 if(ev.target.form?.id==='build' && ['mode','size'].includes(ev.target.name))refreshQuiz()
});
actions.selectPool=()=>{
 const selected=$('#pool').value;
 const options=[{id:'',name:'All subjects'},...subjects];
 dialog('Choose a subject',`${searchBar("pool-search","Find a subject")}
 <div class="pool-options">${options.map((s,i)=>btn('setPool:'+s.id,bubble(i?symbols[i-1]:'Library',i)+`<span>${e(s.name)}<small>${s.yr?'Year '+s.yr+' · ':''}${num(questionCount(s.id))} questions</small></span>${selected===s.id?ic('CircleCheck',20):''}`,'','pool-option',`aria-pressed="${selected===s.id}"`)).join('')}</div><p class="none-found" hidden>No subjects match. Try a shorter name.</p>`);
 modal.classList.add('chooser');
 Motion.morph($('#pool-label'),modal);
};
actions.setPool=id=>{
 if(!$('#pool')||(id&&!Object.hasOwn(bySubject,id)))return;
 const sizes=[5,10,20,50,100];
 const max=questionCount(id);
 if(!max){toast('No questions available for this subject.');return}
 const counts=[...new Set(sizes.map(n=>Math.min(max,n)))];
 const requested=+$('#build').elements.size.value;
 const amount=Math.min(max,sizes.find(n=>n>=requested)||100);
 const group=$('#build .option-group.size');
 group.outerHTML=radioSet('size','Questions',counts.map(n=>[n,n]),amount);
 $('#build .option-group.size>div').style.gridTemplateColumns='repeat('+counts.length+',minmax(0,1fr))';
 $('#pool').value=id;
 $('#pool-label').textContent=bySubject[id]?.name||'All subjects';
 closeModal();refreshQuiz();Motion.pop($('#pool-label'));
};

function plannerPage(){
 const list=S.tasks.filter(x=>x.date===chosenDay),done=list.filter(t=>t.done).length;
 const start=offset(-((new Date(chosenDay+'T12:00').getDay()+6)%7),chosenDay);
 const days=S.exam?Math.round((new Date(S.exam)-new Date(dayKey()))/86400000):null;
 const otherTasks=S.tasks.filter(t=>t.date!==chosenDay);
 const summary=list.length?done+' of '+list.length+(list.length===1?' task complete':' tasks complete'):'Nothing scheduled';
 const next=nextLesson();
 return chapter('Planner',nice(chosenDay,{weekday:'long',month:'short',day:'numeric'}),'calendar',help('plan'),
 btn('addtask','New task','Plus','cover-link add-plan'))+`<div class="split schedule">
 <section class="panel stack week-view">
 <div class="month-line"><label class="month-jump"><span>${nice(chosenDay,{month:'long',year:'numeric'})}</span>${ic('ChevronDown',18)}<input type="date" id="dateJump" aria-label="Jump to a date" value="${chosenDay}" min="1900-01-01" max="9998-12-31"></label>
 <div>${ico('week:-7','ChevronLeft','Previous week')}${btn('today','Today','','textbtn')}${ico('week:7','ChevronRight','Next week')}</div></div>
 <div class="calendar">${Array.from({length:7},(_,i)=>{const d=offset(i,start),unfinished=S.tasks.some(t=>t.date===d&&!t.done);return btn('chooseDay:'+d,nice(d,{weekday:'short'})+`<b>${Number(d.slice(-2))}</b>${unfinished?'<i></i>':''}`,'',d===chosenDay?'on':d===dayKey()?'today':'',`aria-label="${nice(d)}${unfinished?', pending tasks':''}" aria-pressed="${d===chosenDay}"`)}).join('')}</div>
 <div class="between day-label"><h3>${chosenDay===dayKey()?'Today':nice(chosenDay)}</h3><small role="status">${summary}</small></div>
 ${list.length?progress(done,list.length)+list.map(taskTile).join(''):`<div class="suggestion"><div>${portrait('books')}<div><small>Suggested reading · ${lessonMin(next)} min</small><h3>${e(L[next].t)}</h3></div></div>
 ${btn('addtask:'+next,'Plan this lesson','CalendarPlus','btn soft')}</div>`}
 </section>
 <div class="stack extras">
 <div class="panel stack countdown">${portrait('timer')}<h3>${days==null?'Exam countdown':days===0?'Exam day':days<0?'Exam date passed':days+(days===1?' day to go':' days to go')}</h3>${form('exam',fields('date','Exam date','type="date" max="9998-12-31"',S.exam),'Save date','soft')}</div>
 ${tile('focus','Timer','Focus timer',S.focus+' minutes completed',1)}${tile('notes','NotebookPen','Notebook',S.notes.length+(S.notes.length===1?' note':' notes'),2)}${tile('stats','ChartColumn','Study history','See your progress',3)}</div></div>
 ${otherTasks.length?' <div class="below">'+section('Other dates')+'<div class="grid two">'+otherTasks.sort((a,b)=>a.date.localeCompare(b.date)).map(taskTile).join('')+'</div></div>':''}`;
}
actions.quickAdd=()=>{
 dialog('Create',`<div class="create-menu">${[['addtask','New task','calendar'],['note','New note','books'],['newcard','Flashcard','cards']].map(([key,title,art])=>btn(key,portrait(art)+'<b>'+title+'</b>','','create-item')).join('')}</div>`);
 modal.classList.add('quick-create');
};
document.addEventListener('click',ev=>{
 if(ev.target.id==='dateJump' && ev.target.showPicker){
  try{ev.target.showPicker()}catch{}
 }
});
function searchBar(id,label,placeholder=label){
 return `<div class="search">${ic('Search')}<input id="${id}" type="search" autocomplete="off" aria-label="${e(label)}" placeholder="${e(placeholder)}">${ico('clearSearch:'+id,'X','Clear search','clear-field iconbtn')}</div>`
}
actions.clearSearch=id=>{
 const input=document.getElementById(id);if(!input)return;
 input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));input.focus({preventScroll:true});
 Motion.dissolve(input)
};
document.addEventListener('input',ev=>{
 if(ev.target.id!=='pool-search')return;
 const q=ev.target.value.trim().toLowerCase();
 $$('.pool-option',modal).forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(q));
 $('.none-found',modal).hidden=!!$('.pool-option:not([hidden])',modal)
});

