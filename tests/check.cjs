// Run with node tests/check.cjs. No packages or network required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const index=fs.readFileSync('dist/index.html','utf8');
const files=[...index.matchAll(/script src="(.+?)"/g)].map(x=>x[1]);
const store=new Map(),localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const element={getBoundingClientRect:()=>({bottom:0}),addEventListener(){},focus(){},animate(){},querySelector(){},classList:{add(){},remove(){},toggle(){}}};
const ctx={document:{addEventListener(){},querySelector(){return element},querySelectorAll:()=>[],documentElement:{...element,dataset:{}},body:{}},window:{addEventListener(){},scrollTo(){}},
 location:{hash:''},navigator:{},scrollY:0,innerHeight:860,matchMedia:()=>({matches:true}),MutationObserver:class{observe(){}},TextEncoder,TextDecoder,crypto,btoa,atob,localStorage,sessionStorage:localStorage,assert,setTimeout,clearTimeout,console};
vm.createContext(ctx);
for(const f of files)vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),ctx,{filename:f});
async function verify(){
const results=await vm.runInContext(`(async()=>{
 let htmls=[],reports=[];
 function checkView(v,a=''){route=v;arg=a;
  try{const html=views[v]();if(!html||html.includes('[object Object]')||html.includes('undefined'))reports.push(v+'/'+a);htmls.push(html)}
  catch(err){reports.push([v,a,err.message])}}
 for(const v in views)checkView(v);
 keys.forEach(i=>checkView('lesson',i));cases.forEach(c=>checkView('case',c.id));CM.skills.forEach(p=>checkView('station',p.id));subjects.forEach(s=>checkView('subject',s.id));['terms','drugs','labs'].forEach(s=>checkView('reference',s));
 const joined=htmls.join('');
 const missing=[...new Set([...joined.matchAll(/data-do="([^:"]+)/g)].map(x=>x[1]).filter(x=>!actions[x]))];
 assert.equal(reports.length,0,JSON.stringify(reports.slice(0,10)));assert.equal(missing.length,0,JSON.stringify(missing));
 for(const hit of joined.matchAll(/href="#([^/"]+)/g))assert.ok(views[hit[1]],hit[1]);
 assert.equal(keys.length,new Set(subjects.flatMap(s=>s.lessons)).size);
 assert.equal(cases.length,new Set(cases.map(c=>c.id)).size);
 for(const x of Object.values(QB)){const [stem,choices,i,reason]=x.q;assert.ok(stem&&reason&&choices[i]&&Number.isInteger(i)&&new Set(choices).size===choices.length,stem)}
 S=initial();S.notes=[{id:UUID(),title:'Test',body:'<b>text only</b>',date:dayKey()}];
 assert.ok(views.notes().includes('&lt;b&gt;'));let exported=exportPayload();assert.equal(safeCopy(exported).notes[0].body,S.notes[0].body);
 assert.throws(()=>safeCopy({format:exported.format,data:{...exported.data,name:123}}));
 const box=await seal('Stable 12 character test!',exported);assert.ok(!JSON.stringify(box).includes('text only'));
 assert.equal((await unseal('Stable 12 character test!',box)).data.notes[0].title,'Test');
 await assert.rejects(()=>unseal('incorrect passphrase',box));
 actions.sample();assert.equal(S.session.keys.length,3);
 for(let i=0;i<3;i++){let x=getIssue(S.session,i);actions.answer(i===0?(x.q[2]+1)%4:x.q[2]);actions.nextQ()}
 assert.equal(S.result.score,2);assert.equal(missed().length,1);assert.equal(S.history.length,1);
 actions.retry();actions.answer(getIssue(S.session,0).q[2]);actions.nextQ();assert.equal(missed().length,0);
 actions.deck('sh-heart');actions.flip();actions.rate('0');assert.equal(dueCards().length,1);
 let size=S.session.keys.length;for(let i=0;i<size;i++){actions.flip();actions.rate('1')}
 assert.equal(S.result.score,size);assert.equal(dueCards().length,0);
 forms.task({id:'',title:'Review',date:dayKey(),lesson:'sh-heart'});assert.equal(S.tasks.length,1);actions.toggleTask(S.tasks[0].id);assert.equal(S.tasks[0].done,true);
 for(let [name,unit,fn] of mathModes)for(let i=0;i<30;i++)assert.ok(fn()[1]>0);
 return {screens:htmls.length,lessons:keys.length,questions:bank.length,cases:cases.length,caseQuestions:Object.keys(QB).length-bank.length,subjects:subjects.length};
})()`,ctx);
console.log('Passed study flows and encrypted backup round-trip.',results)}
verify().catch(e=>{console.error(e);process.exitCode=1});

