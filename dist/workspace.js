'use strict';
const symbols=['BookHeart','HeartPulse','Dna','Microscope','Calculator','GraduationCap','Stethoscope','ClipboardList','Apple','Pill','Users','HeartHandshake','Baby','Activity','Utensils','Bone','ShieldPlus','Hospital','HandHeart','Brain','ShieldCheck','FlaskConical','Monitor','Ambulance','Globe','Siren','BriefcaseMedical','Award'];
const padded=n=>('0'+n).slice(-2);
const bubble=(icon,i=0)=>`<span class="bubble c${i%5}">${ic(icon,22)}</span>`;
const tile=(to,n,t,d,i=0)=>go(to,bubble(n,i)+`<div><h3>${e(t)}</h3><small>${e(d)}</small></div>`,'','item lift');
const opts=(arr,value)=>arr.map(([id,label])=>`<option value="${e(id)}" ${String(value)===String(id)?'selected':''}>${e(label)}</option>`).join('');
const fields=(name,label,attrs,value='')=>`<label>${label}<input name="${name}" ${attrs} value="${e(value)}"></label>`;
const submit=(label,cl='blue')=>`<div class="error" role="alert" tabindex="-1"></div><button type="submit" class="btn ${cl}">${label}</button>`;
const form=(id,s,label,cl='blue')=>`<form id="${id}" class="stack">${s}${submit(label,cl)}</form>`;
const countDone=s=>s.lessons.filter(i=>S.completed[i]).length;
const totalDone=()=>keys.filter(i=>S.completed[i]).length;
const pct=(a,b)=>b?Math.round(a*100/b)+'%':'No attempts';
const lessonMin=i=>Math.max(2,Math.ceil(JSON.stringify({...L[i],quiz:[]}).length/950));
const groupPool=(s='')=>bank.filter(k=>!s||which[QB[k].id]?.id===s);
const missed=()=>Object.keys(S.answers).filter(k=>QB[k]&&!S.answers[k].last);
const accuracy=ids=>ids.reduce(([x,y],id)=>[x+(S.answers[id]?.good||0),y+(S.answers[id]?.n||0)],[0,0]);
const help=key=>ico('help:'+key,'CircleHelp','How this works','iconbtn small');
actions.help=key=>{const data={
 learn:['Find a lesson',['Pick a year or use the search box to find a lesson, clinical case or term.','Use Grid to browse by subject. Switch to List for longer titles.','Tap the bookmark beside a lesson to add it to Saved.']],
 home:['Your study plan',['Choose a year in Settings to focus the lesson list.','Complete a lesson, answer a question, or finish a recall card to count a study day.','Tap Weekly goal to see progress and topics to revisit.']],
 cards:['Spaced review',['Say your answer before revealing the back.','Again puts the card back into this session.','Got it moves the next review out by 1, 3, 7, 14, then 30 days.']],
 quiz:['Practice settings',['Choose a subject or all subjects.','Tutor mode explains each answer. Exam mode waits until the end.','Missed items return in your review queue until you answer correctly.']],
 math:['Dosage math',['Read the units in the prompt. Write a fraction with matching units.','Multiply and cancel shared units. Round only at the end.','Compare your answer to the worked solution. Use classroom examples only.']],
 lab:['Skills lab',['Start with a fictional case or an anatomy model.','Practice explaining your reasoning to a partner.','Bring questions to a supervised skills session before performing a procedure.']],
 plan:['Your planner',['Select a date and add a study task.','Set an exam date for a countdown.','Start the focus timer to study without leaving the app.']]
 }[key];if(!data)return;
 const illustrations={home:['books','quiz','calendar'],learn:['scope','books','cards'],quiz:['books','timer','quiz'],lab:['folder','steth','quiz'],plan:['calendar','quiz','timer'],cards:['cards','books','calendar'],math:['meds','books','quiz']}[key];
 dialog(data[0],'<ol class="how-to">'+data[1].map((v,i)=>`<li>${portrait(illustrations[i])}<p>${v}</p></li>`).join('')+'</ol>'+btn('close','Got it','Check','btn blue'));
 Motion.flow($('.how-to',modal))
}
function years(y,all=true){return (all?[0,1,2,3,4]:[1,2,3,4]).map(n=>btn('year:'+n,n?'Year '+n:'All','','chip '+(n===+y?'on':''),`aria-pressed="${n===+y}"`)).join('')}
function subjectItem(s){
 if(route==='learn')return subjectRow(s);
 let n=subjects.indexOf(s),a=countDone(s);return `<a class="panel subject lift" href="#subject/${s.id}"><div class="inline between">${bubble(symbols[n],n)}<small>Year ${s.yr}</small></div><h3>${e(s.name)}</h3><div><small>${a?a+' of ':''}${s.lessons.length} lessons${a?' complete':''}</small>${progress(a,s.lessons.length)}</div></a>`
}
function yearSubjects(y){return subjects.filter(s=>!+y||s.yr===+y).map(subjectItem).join('')}
actions.year=n=>{$('[data-years]').innerHTML=years(+n,route!=='welcome');$('#yearSubjects').innerHTML=yearSubjects(+n);$('[data-years] .on')?.focus({preventScroll:true});Motion.flow($('#yearSubjects'));if(route==='learn'){arg=n;history.replaceState(null,'','#learn/'+n)}};
function lessonItem(id){let l=L[id];return `<div class="item"><a class="grow inline" href="#lesson/${id}">${bubble(S.completed[id]?'CircleCheck':'BookOpen',S.completed[id]?2:0)}<div><b>${e(l.t)}</b><small>${S.completed[id]?'Completed · ':''}${lessonMin(id)} min · ${l.quiz.length} questions</small></div></a>${ico('bookmark:'+id,S.marks.includes(id)?'BookmarkCheck':'Bookmark',S.marks.includes(id)?'Remove bookmark':'Bookmark lesson')}</div>`}
function referenceRows(w){
 const v=w.toLowerCase().trim().replace(/\s+/g,' '),terms=CM.gloss.filter(x=>x.join(' ').toLowerCase().includes(v));
 const ls=keys.filter(i=>(L[i].t+' '+which[i].name).toLowerCase().includes(v)),cs=cases.filter(c=>(c.t+' '+c.sit).toLowerCase().includes(v));
 return v?`<div class="stack">${ls.length?'<h3>Lessons ('+ls.length+')</h3>'+ls.map(lessonItem).join(''):''}${cs.length?'<h3>Cases</h3>'+cs.map(c=>tile('case/'+c.id,'Stethoscope',c.t,c.qs.length+' decisions',2)).join(''):''}${terms.length?'<h3>Terms</h3>'+terms.map(([t,d])=>`<div class="tinted"><b>${e(t)}</b><p>${e(d)}</p></div>`).join(''):''}${ls.length+cs.length+terms.length===0?empty('No matches','Try a symptom, topic, or subject.','Search'):''}</div>`:''
}
actions.search=()=>nav('search');
const lookup=()=>searchBar('search-all','Search nursing study materials','Search study materials')+'<div id="results"></div>';
views.search=()=>intro('Search')+lookup()+`<div id="browse">${section('Explore topics')}<div class="row">${['Heart','Nursing math','Respiratory','Labor','Ethics','Infection'].map(v=>btn('find:'+v,v,'','chip')).join('')}</div></div>`
actions.find=v=>{const input=$('#search-all');input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}))};
document.addEventListener('input',ev=>{
 let t=ev.target;
 if(t.id==='search-all'){const show=t.value.trim().length>0;$('#browse').hidden=show;$('#results').innerHTML=referenceRows(t.value)}
 if(t.id==='filter-items'){$$('[data-match]').forEach(x=>x.hidden=!x.dataset.match.includes(t.value.trim().toLowerCase()));$('#no-match').hidden=!!$('[data-match]:not([hidden])')}
});
function filterInput(label){return searchBar('filter-items',label)+'<p id="no-match" hidden>No matches. Try another search.</p>'}
views.learn=()=>learnPage();
views.saved=()=>intro('Saved lessons','Your bookmarked topics.',go('learn','All subjects','Library','btn soft'))+`<div class="stack narrow">${S.marks.length?S.marks.map(lessonItem).join(''):empty('Start a reading list','Tap the bookmark next to any lesson to find it here.','Bookmark')}</div>`;
views.subject=()=>{
 const s=bySubject[arg];if(!s?.lessons)return views.learn();let n=countDone(s);
 return intro(e(s.name),`Year ${s.yr} · ${n} of ${s.lessons.length} complete`,btn('subjectquiz:'+s.id,'Practice','ListChecks','btn blue'),go('learn/'+s.yr,'All year '+s.yr+' subjects','Library','textbtn'))+`<div class="narrow stack">${progress(n,s.lessons.length)}${s.lessons.map(lessonItem).join('')}</div>`;
};
actions.bookmark=i=>{const x=S.marks.indexOf(i);if(x===-1)S.marks.unshift(i);else S.marks.splice(x,1);save();if(route==='search'||$('#search-all')?.value){actions.find($('#search-all').value)}else render(true);Motion.favorite(i,x===-1);toast(x===-1?'Lesson saved':'Bookmark removed')};
const table=rows=>`<div class="tablebox" tabindex="0"><table>${rows.map((row,i)=>'<tr>'+row.map(col=>i?'<td>'+rich(col)+'</td>':'<th>'+rich(col)+'</th>').join('')+'</tr>').join('')}</table></div>`;
const bullets=arr=>`<ul>${arr.map(x=>'<li>'+rich(x)+'</li>').join('')}</ul>`;
function topicArt(i){let j=models.findIndex(m=>m[2]===i);if(j<0)return '';const m=models[j];return `<div class="artmini">${asset(m[0])}</div><h3>Explore the ${m[1].toLowerCase()}</h3><div class="row">${[0,1].map(k=>btn('part:'+j+':'+k,m[3+k][0],'Plus','chip')).join('')}</div>`}
actions.part=(n,k)=>{organ=+n;actions.detail(k)};
views.lesson=()=>{
 if(!Object.hasOwn(L,arg))return views.learn();const id=arg,l=L[id],s=which[id];if(S.last!==id||S.reads[id]!==dayKey()){S.last=id;S.reads[id]=dayKey();save()}
 return intro(e(l.t),`${lessonMin(id)} min read · ${l.quiz.length} review questions`,`<div class="row">${ico('bookmark:'+id,S.marks.includes(id)?'BookmarkCheck':'Bookmark','Toggle bookmark')}${btn('note:'+id,'Note','Pencil','btn soft')}</div>`,go('subject/'+s.id,e(s.name),'BookOpen','textbtn'))+`<div class="split"><article class="panel reading stack">
 ${l.intro?`<p class="lede">${rich(l.intro)}</p>`:''}
 ${(l.secs||[]).map(v=>`<section><h2>${e(v.h)}</h2>${v.p?'<p>'+rich(v.p)+'</p>':''}${v.li?bullets(v.li):''}${v.tbl?table(v.tbl):''}</section>`).join('')}
 <section><h2>Key takeaways</h2>${bullets(l.pts)}</section>
 ${l.pearls?.length?'<section><h2>Clinical connections</h2>'+bullets(l.pearls)+'</section>':''}
 ${l.mn?`<div class="tinted"><b>Memory aid</b><p>${rich(l.mn)}</p></div>`:''}
 ${l.tip?`<p>${rich(l.tip)}</p>`:''}
 <div class="row">${btn('complete:'+id,S.completed[id]?'Completed':'Mark complete','Check',S.completed[id]?'btn soft':'btn blue')}${btn('startlesson:'+id,'Take quiz','ListChecks','btn outlined')}</div>
 </article><aside class="stack"><section class="panel stack">${topicArt(id)}<h3>Study this lesson</h3>${btn('startlesson:'+id,'Quiz me','ListChecks','btn blue')}${btn('deck:'+id,'Flashcards','Layers','btn soft')}${btn('addtask:'+id,'Add to planner','CalendarPlus','btn outlined')}</section>
 ${S.notes.filter(x=>x.lesson===id).map(noteTile).join('')}
 <section class="panel stack"><h3>Study references</h3>${l.src?.map(sourceLink).join('')||''}${btn('sources','Reading list','Library','textbtn')}<small>Study material for classroom review. Check current protocols with your instructor before clinical use.</small></section>
 </aside></div>`
};
actions.complete=id=>{if(S.completed[id]){delete S.completed[id];save();render(true);toast('Marked for review');return}S.completed[id]=dayKey();mark();feedback(true);render(true);let s=which[id],next=s.lessons.find(i=>!S.completed[i]);dialog('Lesson complete',`${Motion.seal()}<p>${countDone(s)} of ${s.lessons.length} lessons complete in ${e(s.name)}.</p>${progress(countDone(s),s.lessons.length)}${btn('startlesson:'+id,'Practice this lesson','ClipboardCheck','btn blue')}${next?go('lesson/'+next,'Next · '+e(L[next].t),'BookOpen','btn soft'):go('learn','Browse subjects','BookOpen','btn soft')}`);Motion.burst(modal)}
actions.sources=()=>dialog('Sources and scope',`<p>CourseMate is an independent study aid for BS Nursing. The original lesson bank has had selected updates. Full clinical review is still pending. Use your school’s material and current local guidance for patient care.</p><h3>Topic references</h3>${Object.keys(refs).map(sourceLink).join('')}<h3>Original reading list</h3>${bullets(CM.textbooks)}<small>The linked resources cover specific topics. They do not endorse CourseMate.</small>`);
views.reference=()=>{
 let mode=['terms','drugs','labs'].includes(arg)?arg:'terms',rows=mode==='terms'?CM.gloss:CM.drugs;
 return intro('Reference desk','Study definitions and examples. Confirm clinical values and abbreviations with your facility.',btn('sources','Reading list','Library','btn soft'))+`<div class="row filters">${[['terms','Terms'],['drugs','Drug classes'],['labs','Lab values']].map(([i,n])=>go('reference/'+i,n,'','chip '+(mode===i?'on':''))).join('')}</div>${mode==='labs'?`<div class="grid two">${CM.labs.slice(0,5).map(([n,r])=>`<div class="panel stack"><h3>${e(n)}</h3>${table([['Test','Example range'],...r])}</div>`).join('')}</div>`:filterInput('Filter by name or meaning')+`<div class="grid two">${rows.map(([n,d])=>`<div data-match="${e((n+' '+d).toLowerCase())}" class="item"><div><b>${e(n)}</b><p>${e(d)}</p></div></div>`).join('')}</div>`}`
};
function weekly(){const start=offset(-((new Date().getDay()+6)%7)),days=Array.from({length:7},(_,i)=>offset(i,start)),count=days.filter(d=>S.activity[d]).length;
 return `<div class="panel stack week"><div class="inline between"><h3>Weekly goal</h3>${ico('settings:goal','Settings2','Change your goal','iconbtn small')}</div><div class="pace"><div class="dial" style="--portion:${Math.min(100,count/S.target*100)}%" aria-hidden="true">${ic(count>=S.target?'Check':'Target',24)}</div><div><b class="big">${count}</b> / ${S.target} study days${progress(Math.min(count,S.target),S.target)}</div></div><div class="days">${days.map(d=>`<span class="${S.activity[d]?'did':''} ${d===dayKey()?'today':''}">${nice(d,{weekday:'narrow'})}<b>${S.activity[d]?ic('Check',16):+d.slice(-2)}</b></span>`).join('')}</div>${go('stats','View progress','ChartColumn','textbtn')}</div>`;
}
function nextLesson(){return (S.last&&!S.completed[S.last]?S.last:'')||(!S.yr&&!S.completed['sh-heart']?'sh-heart':keys.find(i=>(!S.yr||S.yr===which[i].yr)&&!S.completed[i]))||keys.find(i=>!S.completed[i])||'sh-heart'}
views.home=()=>homePage();
function activityMonth(){
 const days=Array.from({length:28},(_,i)=>offset(i-27));
 const n=days.filter(d=>S.activity[d]).length;
 return `<section class="panel activity-month"><div class="between"><h3>Last 28 days</h3><b>${n} study day${n===1?'':'s'}</b></div>
 <div>${days.map(d=>btn('planDate:'+d,+d.slice(-2),'',S.activity[d]?'studied':'',`aria-label="${nice(d)}${S.activity[d]?', studied':''}. Open planner"`)).join('')}</div><small>Highlighted dates are study days. Tap a date to open Planner.</small></section>`
}
views.stats=()=>{
 const [g,n]=accuracy(Object.keys(S.answers));let rows=subjects.map(s=>[s,...accuracy(groupPool(s.id))]).filter(x=>x[2]).sort((a,b)=>a[1]/a[2]-b[1]/b[2]);
 return intro('Progress','Based on this browser’s study history.',btn('retry','Review misses ('+missed().length+')','RotateCcw','btn blue'))+`<div class="metrics">${[['Lessons completed',totalDone()+'/'+keys.length],['Questions answered',n],['Accuracy',pct(g,n)],['Focus minutes',S.focus]].map(([t,v])=>`<div class="panel"><small>${t}</small><h2>${v}</h2></div>`).join('')}</div>
 ${activityMonth()}<div class="grid two below"><div>${section('Subjects to revisit')}<div class="stack">${rows.map(([s,g,n])=>`<div class="panel stack"><b>${e(s.name)}</b>${progress(g,n)}<div class="between"><small>${g} of ${n} right · ${pct(g,n)}</small>${btn('subjectquiz:'+s.id,'Practice','','textbtn')}</div></div>`).join('')||empty('No subject scores yet','Complete a lesson quiz to find strengths and areas to revisit.','Target',go('practice','Practice','ListChecks','btn blue'))}</div></div><div>${section('Recent sessions')}<div class="stack">${S.history.slice(0,25).map(x=>`<div class="item"><div><b>${e(x.title)}</b><small>${e(x.type)} · ${nice(x.date)}</small></div><b>${x.right}/${x.total}</b></div>`).join('')||weekly()}</div></div></div>`
};


// Planner, notebook and class quiz authoring
let chosenDay=dayKey();
function taskTile(t){return `<div class="item">${ico('toggleTask:'+t.id,t.done?'CheckCircle':'CircleDashed',t.done?'Mark incomplete':'Mark complete')}<div class="grow"><b class="${t.done?'strike':''}">${e(t.title)}</b><small>${nice(t.date)} ${t.lesson?go('lesson/'+t.lesson,'Open lesson','','textbtn'):''}</small></div>${ico('editTask:'+t.id,'Pencil','Edit task','iconbtn small')}</div>`}
views.planner=()=>plannerPage();
actions.week=n=>actions.chooseDay(offset(+n,chosenDay));actions.today=()=>actions.chooseDay(dayKey());
actions.chooseDay=d=>{const back=d<chosenDay;chosenDay=d;render(true);Motion.week(back);$('.calendar .on')?.focus({preventScroll:true})};
document.addEventListener('change',ev=>{if(ev.target.id==='dateJump'&&ev.target.value&&ev.target.validity.valid)actions.chooseDay(ev.target.value)});
forms.exam=v=>{S.exam=v.date;save();render(true);toast(v.date?'Countdown saved':'Exam date removed')};
actions.toggleTask=id=>{let t=S.tasks.find(t=>t.id===id);t.done=!t.done;save();render(true);if(t.done)Motion.checked(id)};
actions.addtask=(lesson='',id='')=>{
 const old=S.tasks.find(t=>t.id===id);
 dialog(old?'Edit task':'New task',form('task',fields('title','Study task','class="auto" required maxlength="160"',old?.title||L[lesson]?.t)+fields('date','Date','type="date" min="1900-01-01" max="9998-12-31" required',old?.date||(route==='planner'?chosenDay:dayKey()))+`<input type="hidden" name="lesson" value="${e(lesson)}"><input type="hidden" name="id" value="${e(id)}">`,'Save task')+(old?btn('remove:tasks:'+id,'Delete task','Trash2','textbtn'):''))
};
actions.editTask=id=>actions.addtask(S.tasks.find(x=>x.id===id).lesson,id);
forms.task=v=>{if(!v.title.trim())throw Error('Name the task.');let t=S.tasks.find(t=>t.id===v.id);if(t)Object.assign(t,v);else S.tasks.push({...v,id:UUID(),done:false});chosenDay=v.date;save();render(true);toast('Task saved')};
function noteTile(note){return `<div class="panel stack"><div class="between"><h3>${e(note.title)}</h3>${ico('editnote:'+note.id,'Pencil','Edit note')}</div><p class="preserve">${e(note.body)}</p><div class="row"><small>${nice(note.date)}</small>${note.lesson?go('lesson/'+note.lesson,e(L[note.lesson]?.t),'BookOpen','textbtn'):''}</div></div>`}
views.notes=()=>intro('Notebook','Keep study notes here. Never enter real patient details.',btn('note','New note','Plus','btn blue'))+`<div class="row filters">${btn('care','Care plan','ClipboardPenLine','btn soft')}${btn('sbar','SBAR template','MessagesSquare','btn soft')}${btn('pdf','Reference a PDF','FileText','btn soft')}</div>`+(S.notes.length?filterInput('Search notes')+'<div class="grid two">'+S.notes.map(n=>`<div data-match="${e((n.title+' '+n.body).toLowerCase())}">${noteTile(n)}</div>`).join('')+'</div>':empty('A place for your notes','Write a note or choose a template above.','NotebookPen'));
actions.note=(lesson='',id='',title='',body='')=>{
 const old=S.notes.find(n=>n.id===id);
 dialog(old?'Edit note':'Study note',form('note',fields('title','Title','maxlength="180" required',old?.title||title||L[lesson]?.t)+`<label>Note<textarea class="auto" name="body" maxlength="12000" rows="9" required>${e(old?.body||body)}</textarea></label><small>Use fictional cases only. Leave out identifying details.</small><input type="hidden" name="id" value="${e(id)}"><input type="hidden" name="lesson" value="${e(lesson)}">`,'Save note')+(old?btn('remove:notes:'+id,'Delete note','Trash2','textbtn'):''),true)
};
actions.editnote=id=>actions.note(S.notes.find(n=>n.id===id).lesson,id);
actions.sbar=id=>{let c=cases.find(x=>x.id===id);actions.note('cm-sbar','','SBAR · '+(c?.t||'Practice handoff'),(c?c.sit+'\n\n':'')+'Situation\n\nBackground\n\nAssessment\n\nRecommendation or request\n')};
actions.care=()=>actions.note('n-adpie','','Nursing care plan','Assessment cues\n\nPriority nursing problem\n\nMeasurable outcome and time frame\n\nInterventions and reasons\n\nEvaluation and follow-up\n');
actions.pdf=()=>dialog('Read a PDF',`<p>Choose a textbook or class handout. Open it locally and note the page you want to return to. The PDF stays on this device.</p><input type="file" accept=".pdf,application/pdf" id="pdf"><div id="pdfLink"></div>`);
let fileUrl;
document.addEventListener('change',ev=>{if(ev.target.id==='pdf'){let f=ev.target.files[0];if(!f||f.type!=='application/pdf')return toast('Choose a PDF.');if(fileUrl)URL.revokeObjectURL(fileUrl);fileUrl=URL.createObjectURL(f);$('#pdfLink').innerHTML=`<a class="btn soft" target="_blank" rel="noopener" href="${fileUrl}">Open PDF</a>${form('pdfnote',fields('file','File','readonly',f.name)+fields('page','Page','type="number" required min="1" max="100000"','1'),'Write note')}`}});
forms.pdfnote=v=>actions.note('','',v.file.slice(0,145)+' · p. '+v.page);
forms.note=v=>{if(!v.title.trim()||!v.body.trim())throw Error('Add a title and note.');const i=S.notes.findIndex(x=>x.id===v.id);if(i>=0)S.notes.splice(i,1);S.notes.unshift({...v,id:v.id||UUID(),date:dayKey()});save();render(true);toast('Note saved in Notebook')};
actions.remove=(key,id)=>dialog('Delete this item?',`<p>It will be removed from this device.</p><div class="row">${btn('close','Cancel','','btn outlined')}${btn('confirmRemove:'+key+':'+id,'Delete','Trash2','btn danger')}</div>`);
actions.confirmRemove=(key,id)=>{if(!['notes','cards','tasks','tests'].includes(key))return;if(key==='cards'&&S.session?.keys.includes(id))return toast('Finish your active deck first.');S[key]=S[key].filter(x=>x.id!==id);if(key==='cards')delete S.reviews[id];save();render(true)};
function updateTimer(){
 const t=S.timer;if(!t)return;
 let left=t.end?Math.max(0,t.end-Date.now()):t.left;
 $$('[data-timer]').forEach(x=>x.textContent=formatTime(left));
 if(left===0){S.focus+=t.minutes;S.timer=null;mark();feedback(true);toast('Focus session complete');if(route==='focus'&&!modal.open)render(true);else $$('[data-timer]').forEach(x=>x.textContent='Done')}
}
views.focus=()=>`<div class="narrow stack">${intro('Focus timer',S.focus+' minutes of focused study completed.')}<div class="panel stack centered"><div class="clockface" data-timer>25:00</div>${S.timer?`<div class="row">${btn('pauseTimer',S.timer.end?'Pause':'Resume',S.timer.end?'Pause':'Play','btn blue')}${btn('stopTimer','Reset','RotateCcw','btn outlined')}${go('learn','Study','Library','btn soft')}</div>`:`<p>Choose a session length. Your timer follows you across CourseMate.</p><div class="row">${[5,15,25,50].map(n=>btn('timer:'+n,n+' min','Play',n===25?'btn blue':'btn soft')).join('')}</div>`}</div></div>`;
actions.timer=n=>{S.timer={minutes:+n,end:Date.now()+60000*n};save();render(true)};
actions.pauseTimer=()=>{let t=S.timer;if(t.end){t.left=Math.max(0,t.end-Date.now());t.end=null}else t.end=Date.now()+t.left;save();render(true)};
actions.stopTimer=()=>{S.timer=null;save();render(true)};
const download=(payload,name)=>{let url=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),6000)};
views.author=()=>intro('My quizzes','Create practice sets for yourself or your class. Shared files include the answer key.',btn('newtest','New quiz','Plus','btn blue'))+`<div class="row filters">${btn('importTest','Import quiz','FileUp','btn outlined')}</div><div class="grid two">${S.tests.map(t=>`<div class="panel stack"><h3>${e(t.title)}</h3><p>${t.qs.length} questions</p><div class="row">${btn('myquiz:'+t.id,'Play','Play','btn blue')}${btn('addquestion:'+t.id,'Add question','Plus','btn soft')}${ico('sharetest:'+t.id,'Download','Export quiz')}${ico('remove:tests:'+t.id,'Trash2','Delete quiz')}</div></div>`).join('')||empty('No class quizzes yet','Build a four-choice question and add its explanation.','FilePlus')}</div>`;
actions.newtest=()=>actions.addquestion('');
actions.addquestion=id=>dialog('Write a question',form('writeQ',`<input type="hidden" name="id" value="${e(id)}">${id?'':fields('name','Quiz title','required maxlength="100"')}${fields('q','Question','required maxlength="500"')}<div class="grid two">${[0,1,2,3].map(j=>fields('op'+j,'Option '+(j+1),'required maxlength="300"')).join('')}</div><label>Correct answer<select name="correct">${opts([0,1,2,3].map(i=>[i,'Option '+(i+1)]),0)}</select></label>${fields('why','Explanation','required maxlength="600"')}`,'Save question'),true)
forms.writeQ=v=>{let t=S.tests.find(x=>x.id===v.id);let a=[v.op0,v.op1,v.op2,v.op3].map(s=>s.trim());if(!a.every(Boolean)||new Set(a).size!==4)throw Error('Write four different choices.');if(!t){t={id:UUID(),title:v.name,qs:[]};S.tests.unshift(t)}if(t.qs.length>=100)throw Error('Start a second quiz after 100 questions.');t.qs.push([v.q,a,+v.correct,v.why]);save();render(true)};
actions.myquiz=id=>{const t=S.tests.find(x=>x.id===id);if(S.session)return dialog('Finish your current session first',go('session','Open session','BookOpen','btn blue'));S.session={own:t.qs,mode:'quiz',title:t.title,keys:t.qs.map((_,i)=>id+'~'+i),order:t.qs.map(()=>shuffle([0,1,2,3])),answers:[],index:0};save();nav('session')};
actions.sharetest=id=>download(S.tests.find(x=>x.id===id),'CourseMate-Quiz.json');
actions.importTest=()=>dialog('Open a quiz',`<p>Import a CourseMate Nursing quiz from a classmate. Treat shared answers as peer study notes.</p><input type="file" id="testFile" accept=".json">`);
const stringOk=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n;
function validQuiz(t){return t&&stringOk(t.title,100)&&Array.isArray(t.qs)&&t.qs.length&&t.qs.length<=100&&t.qs.every(q=>Array.isArray(q)&&stringOk(q[0],500)&&Array.isArray(q[1])&&q[1].length===4&&q[1].every(x=>stringOk(x,300))&&[0,1,2,3].includes(q[2])&&stringOk(q[3],600))}
document.addEventListener('change',async ev=>{
 let t=ev.target;if(!['testFile','backupFile'].includes(t.id)||!t.files[0])return;
 try{let f=t.files[0];if(f.size>5000000)throw Error('Choose a file smaller than 5 MB.');let data=JSON.parse(await f.text());
 if(t.id==='testFile'){if(!validQuiz(data))throw Error();S.tests.unshift({id:UUID(),title:data.title,qs:data.qs});save();render(true);toast('Quiz imported')}
 else restorePrompt(data)}catch{toast('Could not open this CourseMate Nursing file. Check its format and size.')}
});
actions.settings=(mode)=>{
 dialog('Settings',`<div class="preferences"><span class="save-state" role="status" id="prefState">Changes save automatically</span><div class="account-bar">${btn('account',cloudUser()?'Account':'Sign in','UserRound','btn blue')}${btn('membership','Membership','Crown','btn soft')}${btn('backups','Backups','Database','btn soft')}</div>
 <details class="pref-group" ${document.documentElement.classList.contains('update-ready')?'open':''}><summary>${ic('Download',20)}App updates${ic('ChevronDown',18)}</summary>${Updates.panel()}</details>
 <div class="app-links">${btn('replayOpening','Replay opening','Play','textbtn')}${btn('news','What’s new','BookOpen','textbtn')}</div>
 ${form('settings',`<details class="pref-group"><summary>${ic('UserRound',20)}Profile and study goals${ic('ChevronDown',18)}</summary><div class="stack">${fields('name','Display name','maxlength="24" placeholder="Your name"',S.name)}<div class="grid two"><label>Study year<select name="yr">${opts([0,1,2,3,4].map(n=>[n,n?'Year '+n:'All years']),S.yr)}</select></label><label>Weekly goal<select name="target">${opts([1,2,3,4,5,6,7].map(n=>[n,n+' study day'+(n>1?'s':'')]),S.target)}</select></label></div></div></details>
 ${Campus.patterns()}
 <div class="pref-list">${[['theme','Dark mode'],['large','Larger text'],['motion','Motion effects'],['haptics','Touch feedback'],['sound','Completion sounds']].map(([k,n])=>`<label class="check"><input type="checkbox" name="${k}" ${(k==='theme'?S.theme==='dark':S[k])?'checked':''}> ${n}</label>`).join('')}</div>`,'Done')}

 <details class="pref-group"><summary>${ic('Lock',20)}Privacy and offline access${ic('ChevronDown',18)}</summary><div class="row">${btn('install',Pulse.installed()?'Offline access':'Install','Download','textbtn')}${btn('sources','Sources','BookOpen','textbtn')}${btn('privacy','Privacy','Lock','textbtn')}</div><small id="offlineState">Checking offline access…</small>${go('welcome','Welcome page','House','btn outlined')}</details></div>`);
 if(mode==='goal'){const group=modal.querySelector?.('#settings details');if(group)group.open=true}
 Updates.sync();showOffline()
 if(mode==='goal')modal.querySelector?.('[name=target]')?.scrollIntoView({block:'center'})
};
let updateWaiting=false;
let offlineNote='Offline study needs a supported browser over HTTPS.';
function displayOffline(note){offlineNote=note;if($('#offlineState'))$('#offlineState').textContent=note}
async function registerStudyFiles(){
 try{
  displayOffline('Preparing offline study files…');
  setTimeout(()=>{if(offlineNote.startsWith('Preparing'))displayOffline('Offline access could not be confirmed. Reopen online to try again.')},30000);
  const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
  Updates.attach(reg);
  navigator.serviceWorker.ready.then(()=>showOffline());const report=()=>{updateWaiting=!!(reg.waiting&&navigator.serviceWorker.controller);if(updateWaiting){const message='Update ready. Open App updates in Settings.';if(offlineNote!==message&&!modal.open)toast(message);displayOffline(message)}else showOffline()};
  const watch=()=>{let job=reg.installing;if(job)job.addEventListener('statechange',()=>{if(job.state==='redundant'&&!reg.active)displayOffline('Study files did not finish downloading. Reopen online to retry.');else report()})};
  reg.addEventListener('updatefound',watch);watch();navigator.serviceWorker.addEventListener('controllerchange',report);report();
 }catch(err){console.warn('Offline registration',err.message);displayOffline('Offline study is unavailable in this browser. Open the HTTPS site in another browser to try again.')}
}
async function showOffline(){
 try{
  const id=navigator.serviceWorker?.controller;
  if(id){const names=(await caches.keys()).filter(n=>n.startsWith('cm-nursing-'));if(names.length&&await caches.match(new URL('index.html',document.baseURI).href)&&!updateWaiting)return displayOffline('Study files saved for offline use.')}
 }catch{}
 displayOffline(offlineNote);
}
// Commit only the control that changed. Keep active quizzes and unsent forms mounted.
let prefTimer;
function updatePreference(t){
 if(!t||t.form?.getAttribute('id')!=='settings')return;
 const k=t.name, status=$('#prefState');
 let ok=true;
 switch(k){
 case 'surface':ok=Campus.save(t.value);Campus.apply();break;
 case 'name':S.name=t.value.trim().slice(0,24);break;
 case 'target':S.target=+t.value;break;
 case 'yr':S.yr=+t.value;
  if(route==='learn'&&arg!==''){arg='';history.replaceState(null,'','#learn')}
  break;
 case 'theme':S.theme=t.checked?'dark':'light';break;
 case 'motion':case 'large':case 'haptics':case 'sound':S[k]=t.checked;break;
 default:return
 }
 if(k!=='surface'){save();ok=storeOK}
 appearance();
 if(k==='sound'&&S.sound)feedback(true);
 if(k==='haptics'&&S.haptics){try{navigator.vibrate?.(24)}catch{}}
 if(route==='home'&&['name','yr','target'].includes(k)){
  if(k==='name'){
   const h=$('.hello h1');if(h){
    const hour=new Date().getHours();h.textContent=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
    if(S.name){const em=document.createElement('em');em.textContent=S.name;h.append(', ',em)}
   }
  }else{main.innerHTML=homePage();Updates.sync()}
 }
 if(route==='learn'&&k==='yr'){
  const yearsBox=$('[data-years]');if(yearsBox)yearsBox.innerHTML=years(S.yr);
  const subjectsBox=$('#yearSubjects');if(subjectsBox)subjectsBox.innerHTML=yearSubjects(S.yr)
 }
 t.form.dataset.edited=ok?'':'1';
 const unsupported=k==='haptics'&&S.haptics&&!navigator.vibrate;
 const msg=!ok?'Couldn’t save. Check device storage.':unsupported?'Vibration unavailable in this browser.':k==='motion'&&S.motion&&matchMedia('(prefers-reduced-motion: reduce)').matches?'Device reduces motion.':'Saved on this device';
 if(status){status.textContent=msg;status.dataset.error=ok?'no':'yes'}
 const heading=$('#modalTitle',modal);
 if(heading){heading.textContent=ok?'Settings · Saved':'Settings · Unsaved';clearTimeout(prefTimer);
  if(ok)prefTimer=setTimeout(()=>{if(heading.isConnected)heading.textContent='Settings'},1350)}
 if(!ok||unsupported||msg.startsWith('Device'))toast(msg)
}
document.addEventListener('input',ev=>{if(ev.target.name==='name'&&!ev.isComposing)updatePreference(ev.target)});
document.addEventListener('change',ev=>updatePreference(ev.target));
forms.settings=(v,form)=>{
 if(form?.dataset.edited){toast('Check device storage. Your last change could not be saved.');return}
 closeModal()
};
actions.privacy=()=>dialog('Privacy and storage',`<p>Lessons work without an account. Study activity, notes, name and settings are kept in this browser, including after sign-out. Avoid shared browsers for private work. Leave real patient data out of all exercises.</p><p>Signing in connects to CourseMate’s Supabase project. Account email, membership dates, payment references and decisions are visible to the owner. The owner control center does not show your notes. Cloud backups are optional and encrypted on your device with a separate passphrase.</p><p>Local exports are readable JSON. Keep them private. Clearing site data deletes local progress. Download a backup first.</p>${btn('backups','Manage backups','Database','btn soft')}`)

