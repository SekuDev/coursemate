'use strict';
const shuffle=xs=>{let a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const idsForLesson=id=>L[id].quiz.map((_,i)=>id+'~'+i);
const choices=(selected='')=>opts([['','All subjects'],...subjects.map(s=>[s.id,s.name])],selected);
const testItems={
 quiz:['Quick quiz','Tutor mode','Read the explanation after every answer.'],
 exam:['Mock exam','Exam mode','Review the explanations together when you finish.']
};
let proposed;
function start(keys,title,mode='quiz',minutes=0,card=false){
 if(!keys.length)return toast('No items available for this set yet.');
 proposed={keys,title,mode,card,index:0,answers:[],seen:[],again:0,order:keys.map(k=>card?[]:shuffle(QB[k].q[1].map((_,j)=>j))),minutes};
 if(S.session)return dialog('Study session in progress',`<p>You have an unfinished session, “${e(S.session.title)}”. Starting a new one will replace it. Completed answers stay in your history.</p>${go('session','Resume session','Play','btn blue')}${btn('replaceSession','Start new session','','btn outlined')}`);
 actions.replaceSession();
}
actions.replaceSession=()=>{if(!proposed)return;S.session=proposed;proposed=null;if(S.session.minutes)S.session.end=Date.now()+60000*S.session.minutes;save();nav('session')};
actions.sample=()=>start(['sh-heart~0','cm-clean~0','cm-sbar~0'],'Quick nursing quiz');
actions.startlesson=id=>start(idsForLesson(id),L[id].t);
actions.subjectquiz=id=>start(shuffle(groupPool(id)).slice(0,10),bySubject[id].name);
actions.retry=()=>missed().length?start(shuffle(missed()).slice(0,25),'Review missed questions'):dialog('You’re all caught up',`<p>Missed questions will appear here until you answer them correctly.</p>${go('practice','Choose a quiz','ClipboardList','btn blue')}`);
actions.runCase=id=>{const c=cases.find(c=>c.id===id);start(c.qs.map((q,i)=>c.id+'~'+i),c.t,'case')};
views.practice=()=>intro('Practice','Choose a short review or sit a timed mock exam.',help('quiz'))+`<div class="split">
<div class="panel stack"><h2>Build a quiz</h2>
${form('build',`<label>Subject<select name="subject" id="pool">${choices()}</select></label>
<div class="grid two"><label>Questions<select name="size">${opts([5,10,20,50,100].map(x=>[x,x]),10)}</select></label><label>Mode<select name="mode" id="mode">${opts([['quiz','Tutor'],['exam','Timed exam']],'quiz')}</select></label></div>
<label id="duration" hidden>Time limit in minutes<input name="minutes" type="number" min="1" max="180" value="15"></label><label class="check"><input name="adaptive" type="checkbox" checked> Prioritize mistakes and unseen questions</label>
<small id="pool-count">${num(bank.length)} questions available. Tutor mode shows feedback after each answer.</small>`,'Start quiz')}</div>
<div class="stack">${S.session?tile('session','Play','Resume session',S.session.title,2):''}
${btn('retry',bubble('RotateCcw',3)+`<div><h3>Missed questions</h3><small>${missed().length} to revisit</small></div>`,'','item lift')}
${tile('board','GraduationCap','PNLE review','Practice by exam area',1)}
${tile('author','FilePlus','My quizzes','Write and share question sets',2)}
${tile('stats','ChartColumn','Results','Accuracy by subject',0)}</div></div>
<div class="below">${section('Study tools')}${tools()}</div>`;
document.addEventListener('change',ev=>{if(['pool','mode'].includes(ev.target.id)){const timed=$('#mode').value==='exam';$('#duration').hidden=!timed;$('#pool-count').textContent=num(groupPool($('#pool').value).length)+' questions available. '+(timed?'Results appear at the end.':'Tutor mode shows feedback after each answer.')}});
forms.build=v=>{
 let pool=shuffle(groupPool(v.subject));
 if(v.adaptive){const rank=k=>S.answers[k]?S.answers[k].last?2:0:1;pool.sort((a,b)=>rank(a)-rank(b))}
 let selected=[],stems=new Set();
 for(const k of pool){const stem=QB[k].q[0].toLowerCase();if(stems.has(stem))continue;selected.push(k);stems.add(stem);if(selected.length>=+v.size)break}
 start(selected,bySubject[v.subject]?.name||'Mixed nursing practice',v.mode,v.mode==='exam'?+v.minutes:0)
};
const areas=[['Community and family health','chn1 chn2 hed'],['Maternal and child nursing','mcn peds'],['Surgical care, fluids and immunity','periop ms1 ms4'],['Metabolism, nutrition and coordination','nutri ms2 ms3'],['Mental health, complex and emergency care','psych crit disaster']];
const areaKeys=i=>shuffle(areas[i][1].split(' ').flatMap(s=>groupPool(s)));
views.board=()=>intro('PNLE review','Five practice areas based on the February 2026 PRC exam program. These are independent practice questions.',go('lesson/n-nle2','8-week outline','CalendarDays','btn soft'))+`<div class="split"><div class="stack">${areas.map(([name,s],i)=>btn('area:'+i,bubble('BookOpenCheck',i)+`<div><b>${e(name)}</b><small>Practice ${['I','II','III','IV','V'][i]} · 10 questions</small></div>`,'','item lift')).join('')}</div><div class="panel stack"><h2>Mixed mock exam</h2><p>Five questions per area. You have 30 minutes. The timer keeps running after you leave this screen.</p>${btn('mock','Start 25 questions','Timer','btn blue')}${go('subject/board','Exam strategies','BookOpen','btn soft')}${sourceLink('nle')}<small>Use the program published for your exam date to check current coverage.</small></div></div>`;
actions.area=i=>start(areaKeys(i).slice(0,10),areas[i][0]);
actions.mock=()=>start(shuffle(areas.flatMap((_,i)=>areaKeys(i).slice(0,5))),'PNLE mixed practice','exam',30)
const reviewBlock=(x,ans)=>`<div class="feedback ${ans===x.q[2]?'good':'bad'}"><b>${ans===x.q[2]?'Correct':ans==null?'Unanswered':'Review this answer'}</b><p>${rich(x.q[1][x.q[2]])}</p><p>${rich(x.q[3])}</p>${x.id?go('lesson/'+x.id,'Study this topic','BookOpen','textbtn'):''}</div>`
const getIssue=(s,i)=>s.own?{q:s.own[i]}:QB[s.keys[i]];
const formatTime=ms=>Math.floor(Math.ceil(ms/1000)/60)+':'+padded(Math.ceil(ms/1000)%60);
function quizTick(){const s=S.session;if(!s?.end||s.finished||route!=='session')return;let diff=s.end-Date.now();if(diff<=0){finishSession(true);return}if($('#examtime'))$('#examtime').textContent=formatTime(diff)}
function finishSession(expired=false){
 const s=S.session;if(!s||s.finished)return;
 s.finished=true;s.expired=expired;
 s.score=s.card?s.seen.length:s.keys.filter((k,i)=>s.answers[i]===getIssue(s,i).q[2]).length;
 log(s.card?'Recall':s.mode==='case'?'Case':s.mode==='exam'?'Exam':'Quiz',s.title,s.score,s.keys.length,{id:s.keys[0].split('~')[0]});feedback(true);
 S.result=s;S.session=null;save();render()
}
function casePrompt(c){return c?`<div class="tinted"><b>${e(c.t)} · Classroom case</b><p>${e(c.sit)}</p></div>`:''}
function resultView(s){
 if(!s)return empty('No session in progress','Choose a subject to get started.','Activity',go('practice','Practice','ListChecks','btn blue'))
 const total=s.keys.length,score=s.score;
 return `<div class="narrow stack"><div class="panel stack centered"><div class="ring" style="--angle:${Math.round(360*score/total)}deg"><b>${score}/${total}</b></div><h1>${s.expired?'Time’s up':s.card?'Deck complete':'Session complete'}</h1><p>${e(s.title)} · ${s.card?s.again+' repeat reviews':pct(score,total)+' correct'}</p><div class="row">${go('home','Study home','House','btn blue')}${go(s.card?'cards':'practice','More practice','RotateCcw','btn soft')}${score<total&&!s.own?btn('redo','Review misses','','btn outlined'):''}</div></div>${s.card?'':`<h2>Answer review</h2>${s.keys.map((k,i)=>{const x=getIssue(s,i),a=s.answers[i];return `<details class="panel" ${i===0?'open':''}><summary>${i+1}. ${rich(x.q[0])}</summary>${a!=null?`<p>Your choice · ${rich(x.q[1][a])}</p>`:''}${reviewBlock(x,a)}</details>`}).join('')}`}</div>`
}
actions.redo=()=>{let s=S.result;start(s.keys.filter((k,i)=>s.answers[i]!==QB[k].q[2]),'Review mistakes')};
views.session=()=>{
 const s=S.session;if(!s)return resultView(S.result);
 const i=s.index,n=s.keys.length;
 const top=`<div class="inline between"><span class="tag">${e(s.title)}</span>${s.end?'<b id="examtime"></b>':''}${ico('pause','X','Leave practice')}</div>${progress(i,n)}`;
 if(s.card)return `<div class="narrow stack">${top}${cardFace(s)}</div>`;
 const x=getIssue(s,i),q=x.q,ans=s.answers[i],locked=ans!=null,reveal=locked&&s.mode!=='exam';
 return `<div class="narrow stack">${top}${casePrompt(cases.find(c=>c.id===x.caseId))}<section class="panel stack question">
 <small>Question ${i+1} of ${n}</small><h2>${rich(q[0])}</h2>
 ${s.order[i].map((j,r)=>btn('answer:'+j,`<span>${'ABCDE'[r]}</span>${rich(q[1][j])}`,'','answer '+(reveal&&j===q[2]?'correct':reveal&&j===ans?'incorrect':locked&&ans===j?'picked':''),locked?'disabled':'')).join('')}
 ${reveal?reviewBlock(x,ans):''}${locked?btn('nextQ',i+1===n?'See results':'Next question','','btn blue'):''}
 </section>${s.mode==='exam'?'<small>Answers lock once selected. Your score and explanations appear at the end.</small>':''}</div>`;
};
actions.pause=()=>dialog('Leave this session?',`<p>Your place is saved on this device. ${S.session.end?'The exam timer will keep running.':''}</p>${go('home','Save and leave','House','btn blue')}${btn('close','Keep studying','','btn soft')}${btn('end','End session now','','textbtn')}`);
actions.end=()=>{if(!S.session)return;if(S.session.card){S.session=null;save();nav('cards')}else finishSession()};
actions.answer=j=>{
 const s=S.session;if(!s||s.finished||s.card||s.answers[s.index]!=null)return;
 if(s.end&&Date.now()>=s.end)return finishSession(true);
 const i=s.index,k=s.keys[i],x=getIssue(s,i),ok=+j===x.q[2];
 s.answers[i]=+j;
 if(!s.own){let a=S.answers[k]||{n:0,good:0};a.n++;a.good+=+ok;a.last=ok;S.answers[k]=a}
 mark();if(ok&&s.mode!=='exam')feedback(true);render(true);if($('.question .btn.blue')?.getBoundingClientRect().bottom>innerHeight-90)$('.question .btn.blue').scrollIntoView({block:'center',behavior:S.motion?'smooth':'instant'})
};
actions.nextQ=()=>{let s=S.session;if(!s||s.answers[s.index]==null)return;if(s.index+1>=s.keys.length)return finishSession();s.index++;save();render()};
function dueCards(){return Object.keys(S.reviews).filter(k=>(QB[k]||S.cards.some(c=>c.id===k))&&S.reviews[k].due<=dayKey())}
function deckOf(keys,title){if(keys.length)start([...new Set(keys)],title,'cards',0,true);else toast('This deck has no cards yet.')}
actions.deck=id=>deckOf(shuffle(idsForLesson(id)),L[id].t);
actions.due=()=>deckOf(dueCards(),'Due for review');
actions.mycards=()=>deckOf(S.cards.map(c=>c.id),'My cards');
views.cards=()=>intro('Flashcards','Recall the answer before turning each card over.',help('cards'))+`<div class="split"><div class="panel stack"><h2>Choose a deck</h2>${form('deck',`<label>Subject<select name="subject">${choices()}</select></label><label>Cards<select name="count">${opts([[5,'5 cards'],[10,'10 cards'],[20,'20 cards'],[30,'30 cards']],10)}</select></label>`,'Start review')}</div><div class="panel stack">${asset('cards','tileart')}<h3>${dueCards().length} cards due today</h3><p>Harder cards return sooner. Start a new deck to add review dates.</p>${btn('due','Review due cards','Clock','btn soft',dueCards().length?'':'disabled')}</div></div>
 <div class="below">${section('My cards',btn('newcard','Create card','Plus','btn blue'))}${S.cards.length?`<div class="stack">${btn('mycards','Review my cards','Layers','btn soft')}${S.cards.map(c=>`<div class="item"><div><b>${e(c.front)}</b><p>${e(c.back)}</p></div>${ico('remove:cards:'+c.id,'Trash2','Delete card')}</div>`).join('')}</div>`:'<p>Create a deck from your class notes.</p>'}</div>`;
forms.deck=v=>{let pool=shuffle(groupPool(v.subject));pool.sort((a,b)=>(S.reviews[a]?.due||'') .localeCompare(S.reviews[b]?.due||''));deckOf(pool.slice(0,+v.count),bySubject[v.subject]?.name||'Mixed recall')};
actions.newcard=()=>dialog('Create a card',form('newcard',fields('front','Front','required maxlength="240" class="auto"')+'<label>Back<textarea name="back" maxlength="900" required></textarea></label>','Save card'));
forms.newcard=v=>{if(!v.front.trim()||!v.back.trim())throw Error('Fill in both sides.');S.cards.unshift({id:UUID(),...v});save();render(true)};
function cardFace(s){
 const k=s.keys[s.index],q=QB[k]?.q,c=S.cards.find(x=>x.id===k),front=q?q[0]:c?.front,back=q?q[1][q[2]]:c?.back;
 return `<div class="between"><small>${s.index+1} of ${s.keys.length}</small><small>${s.again} repeats</small></div>
 <button data-do="flip" class="recall ${s.flipped?'back':''}"><small>${s.flipped?'Answer':'Tap to reveal'}</small><h2>${rich(s.flipped?back:front)}</h2>${s.flipped&&q?'<p>'+rich(q[3])+'</p>':''}${ic('RotateCcw',24)}</button>
 ${s.flipped?`<div class="grid two">${btn('rate:0','Again','RotateCcw','btn outlined')}${btn('rate:1','Got it','Check','btn blue')}</div>`:btn('flip','Reveal answer','Eye','btn blue')}`
}
actions.flip=()=>{S.session.flipped=!S.session.flipped;render(true)};
actions.rate=v=>{let s=S.session,k=s.keys[s.index];if(!s.flipped)return;let level=+v?Math.min(5,(S.reviews[k]?.level||0)+1):0;S.reviews[k]={level,due:offset([0,1,3,7,14,30][level])};s.flipped=false;
 if(+v){s.seen.push(k);s.index++;feedback(true)}else{s.again++;s.keys.push(s.keys.splice(s.index,1)[0])}
 mark();if(s.index===s.keys.length)finishSession();else render()
};
views.cases=()=>intro('Clinical cases','Practice decisions with fictional patients. Review your reasoning after each step.',help('lab'))+filterInput('Search cases')+`<div class="grid two">${cases.map(c=>`<a href="#case/${c.id}" class="panel stack lift" data-match="${e((c.t+' '+c.sit).toLowerCase())}"><div class="between">${bubble('Stethoscope',2)}<small>${S.history.find(x=>x.id===c.id)?'Practiced · ':''}${c.qs.length} decisions</small></div><h3>${e(c.t)}</h3><p>${e(c.sit)}</p></a>`).join('')}</div>`;
views.case=()=>{const c=cases.find(x=>x.id===arg);if(!c)return views.cases();return `<div class="narrow stack">${intro(e(c.t),'Classroom case · '+c.qs.length+' decisions',go('cases','All cases','Stethoscope','textbtn'))}<div class="panel stack"><p class="lede">${e(c.sit)}</p>${btn('runCase:'+c.id,'Begin case','Play','btn blue')}${c.lid?go('lesson/'+c.lid,'Related lesson','BookOpen','btn soft'):''}${(c.src||[]).map(sourceLink).join('')}</div>${btn('sbar:'+c.id,'Write a practice handoff','NotebookPen','btn outlined')}</div>`};
const mathModes=[
 ['Oral liquids','mL',()=>{const x=50*(1+Math.floor(Math.random()*5)),y=x*(1+Math.floor(Math.random()*4)),v=5;return [`The classroom order is ${y} mg. A training bottle reads ${x} mg per ${v} mL. What volume matches the order?`,y*v/x,`${y} mg × ${v} mL ÷ ${x} mg`]}],
 ['Infusion rate','mL/h',()=>{let t=[2,4,5,8][Math.floor(Math.random()*4)],r=5*(10+Math.floor(Math.random()*20));return [`In a simulation, ${r*t} mL runs evenly over ${t} hours. What is the hourly rate?`,r,`${r*t} mL ÷ ${t} h`]}],
 ['Gravity drip','drops/min',()=>{let v=[250,500,750,1000][Math.floor(Math.random()*4)],d=[10,15,20][Math.floor(Math.random()*3)],t=[4,6,8][Math.floor(Math.random()*3)];return[`A practice bag holds ${v} mL for ${t} hours. The set delivers ${d} drops/mL. Calculate drops per minute, rounded to the nearest whole drop.`,Math.round(v*d/(60*t)),`(${v} mL × ${d} drops/mL) ÷ (${t} × 60 min), rounded to a whole drop`]}],
 ['Unit conversion','mg',()=>{let n=1+Math.floor(Math.random()*30);return [`Convert ${n/10} g to milligrams.`,n*100,`${n/10} g × 1,000 mg/g`]}]
];
let problem;
views.math=()=>{const m=mathModes[+arg]||mathModes[0];if(!problem||problem[3]!==m[0])problem=[...m[2](),m[0]];return intro('Dosage math','Classroom numbers only. Never use these drills to calculate patient doses.',help('math'))+`<div class="row filters">${mathModes.map((x,i)=>go('math/'+i,x[0],'','chip '+(x===m?'on':''))).join('')}</div><div class="panel narrow stack"><h2>${e(problem[0])}</h2>${problem.length===4?form('math',fields('value','Your answer in '+m[1],'required type="number" inputmode="decimal" min="0" step="any"'),'Check answer'):`<div class="feedback ${problem[4]===problem[1]?'good':'bad'}"><b>${problem[4]===problem[1]?'Correct':'Your answer was '+problem[4]+' '+m[1]}</b><p>${problem[2]} = <b>${problem[1]} ${m[1]}</b></p></div>${btn('newmath','Another question','RefreshCw','btn blue')}`}</div>`};
forms.math=v=>{if(problem.length!==4)return;problem.push(+v.value);mark();log('Dosage math',problem[3],+(+v.value===problem[1]),1);render(true)};
actions.newmath=()=>{problem=null;render(true)};
views.lab=()=>intro('Skills lab','Practice with a partner or work through a scenario at your own pace.',help('lab'))+`<div class="grid two">${tile('cases','Stethoscope','Clinical cases',cases.length+' patient stories',2)}${tile('math','Calculator','Dosage math','Four types of calculation drills',3)}${tile('atlas','Orbit','Anatomy explorer','Rotate the torso and explore layers',1)}${tile('micro','Microscope','Virtual microscope','Explore three illustrated slides',0)}${tile('skills','ClipboardCheck','Skills checklists',CM.skills.length+' supervised practice guides',2)}${tile('lesson/cm-sbar','MessageCircle','SBAR handoff','Practice a concise clinical report',4)}${tile('reference','Library','Reference desk','Glossary, drug classes and lab values',3)}${tile('lesson/cm-teach','MessagesSquare','Patient education','Use teach-back in a clinic visit',1)}</div><div class="below">${section('Anatomy topics')}<div class="grid three">${models.map(m=>`<a class="panel stack lift" href="#lesson/${m[2]}"><div class="artmini">${asset(m[0])}</div><h3>${m[1]}</h3></a>`).join('')}</div></div>`;
views.skills=()=>intro('Skills checklists','Use for supervised rehearsal only. Your school’s current checklist takes priority.')+`<div class="grid two">${CM.skills.map(p=>tile('station/'+p.id,'ListChecks',p.t,(S.skill[p.id]||[]).length+' of '+p.steps.length+' steps rehearsed',2)).join('')}</div>`;
views.station=()=>{let p=CM.skills.find(x=>x.id===arg);if(!p)return views.skills();let a=S.skill[arg]||[];return `<div class="narrow stack">${intro(e(p.t),'Rehearsal only · Use your instructor’s procedure.',go('skills','Skills','ListChecks','textbtn'))}<div class="panel stack">${progress(a.length,p.steps.length)}<b>${a.length} of ${p.steps.length} steps</b>${p.steps.map((t,i)=>btn('step:'+i,bubble(a.includes(i)?'CircleCheck':'CircleDashed',a.includes(i)?2:0)+`<span>${i+1}. ${rich(t)}</span>`,'','item',`aria-pressed="${a.includes(i)}"`)).join('')}${a.length===p.steps.length?btn('recordSkill','Log practice','Check','btn blue'):''}</div></div>`};
actions.step=i=>{let a=S.skill[arg]||[];S.skill[arg]=a.includes(+i)?a.filter(x=>x!==+i):[...a,+i];save();render(true)};
actions.recordSkill=()=>{let p=CM.skills.find(x=>x.id===arg);mark();log('Rehearsal',p.t,p.steps.length,p.steps.length);S.skill[arg]=[];save();nav('skills');toast('Practice logged')};

