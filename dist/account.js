'use strict';
// Passwords and backup passphrases are never stored. Sessions stay outside study exports.
const cfg=window.COURSEMATE_CLOUD,authKey='cm.auth.v1';
let current=null,accountEpoch=0;
function remembered(){try{return JSON.parse(localStorage.getItem(authKey)||sessionStorage.getItem(authKey)||'null')}catch{return null}}
current=remembered();
function cloudUser(){return current?.email||''}
const where=session=>session?.remember?localStorage:sessionStorage;
function keepSession(s){current=s;try{localStorage.removeItem(authKey);sessionStorage.removeItem(authKey);if(s)where(s).setItem(authKey,JSON.stringify(s))}catch{toast('This session will end when you close the page.')}}
window.addEventListener('storage',ev=>{if(ev.key===authKey){let old=current;current=remembered();if(old?.uid!==current?.uid){accountEpoch++;closeModal();render(true)}}});
async function request(endpoint,body,token=''){
 if(!cfg.url||!cfg.publishableKey.startsWith('sb_publishable_'))throw Error('The cloud connection is unavailable. You can still study on this device.');
 const opt={method:'POST',headers:{'Content-Type':'application/json',apikey:cfg.publishableKey},cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',credentials:'omit',body:JSON.stringify(body)};
 if(token)opt.headers.Authorization='Bearer '+token;
 let r;try{r=await fetch(cfg.url+endpoint,{...opt,signal:AbortSignal.timeout(22000)})}catch{throw Error('Cannot reach CourseMate Cloud. Check your connection and refresh before retrying.')}
 const x=await r.json().catch(()=>null);
 if(!r.ok){let err=Error(x?.code==='22023'?x.message:r.status===429?'Please wait before trying again.':r.status===401||r.status===403?'Sign in again or check your access.':x?.error_code==='email_not_confirmed'?'Confirm your email first.':endpoint.includes('/auth/')?'Check your email and password. If you just registered, confirm your email before signing in.':'Request not confirmed. Refresh before trying again.');err.status=r.status;throw err}
 return x
}
function normalizeAuth(x,remember){
 if(!x?.access_token||!x.refresh_token||!x.user?.id||!x.user.email)throw Error('Sign in again to continue.');
 return {uid:x.user.id,email:x.user.email,token:x.access_token,refresh:x.refresh_token,expires:Date.now()+1000*(x.expires_in||3600),remember}
}
let refreshJob;
async function ensureAuth(){
 if(!current)throw Error('Sign in to use this feature.');
 if(current.expires>Date.now()+60000)return current;
 if(refreshJob)return refreshJob;
 const old=current;
 const job=async()=>{
   const latest=remembered();if(latest?.uid===old.uid&&latest.expires>old.expires){if(current?.uid===old.uid)current=latest;return current}
   try{const data=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:old.refresh});
   if(current?.refresh!==old.refresh)throw Error('Session changed. Open your account again.');
   keepSession(normalizeAuth(data,old.remember));return current}catch(err){if(err.status===400&&current===old)keepSession(null);throw err}
 };
 refreshJob=(navigator.locks?navigator.locks.request('cm-auth',job):job()).finally(()=>refreshJob=null);return refreshJob
}
async function rpc(action,input={}){
 const epoch=accountEpoch,s=await ensureAuth();if(!s||epoch!==accountEpoch)throw Error('Account changed.');
 const x=await request('/rest/v1/rpc/coursemate',{p_action:action,p_input:input},s.token);
 if(current?.uid!==s.uid||epoch!==accountEpoch)throw Error('Session changed. Please reopen your account.');
 if(x==null)throw Error('No confirmation received. Refresh first.');return x
}
const status=async()=>{let s=await rpc('status');if(typeof s?.admin!=='boolean'||typeof s?.plus!=='boolean')throw Error('Membership status unavailable.');return s};
const dateLabel=d=>d?new Date(d).toLocaleString('en-PH',{dateStyle:'medium',timeStyle:'short'}):'';
const peso=n=>'₱'+Number(n).toLocaleString('en-PH');
const activeDate=d=>d&&new Date(d)>new Date();
function planCards(){
 return `<div class="grid two plans"><div class="panel stack"><div class="inline">${bubble('BookOpen',0)}<h3>Free</h3></div><h2>₱0</h2><p>Lessons, quizzes, clinical cases, the skills lab, and offline study. Sign in to keep up to 3 encrypted cloud backups.</p>${go('home','Start studying','BookOpen','btn soft')}</div><div class="panel stack plusplan"><div class="inline">${bubble('Crown',1)}<h3>CourseMate Plus</h3></div><h2>₱100 <small>/ 30 days</small></h2><p>Keep up to 30 encrypted cloud backups across devices. Access starts after owner verification. Renew manually with no automatic charges.</p>${btn('membership','View membership','Crown','btn blue')}</div></div>`
}
actions.account=async()=>{
 if(!current)return actions.auth('login');
 dialog('My account',`<div class="tinted"><b>${e(current.email)}</b><p id="remoteStatus"><span class="busy-line">Checking membership…</span></p></div>${btn('membership','Membership and payments','Crown','btn blue')}${btn('backups','Manage backups','Cloud','btn soft')}<div id="privateAccess"></div>${go('home','Open study space','House','btn outlined')}${btn('logout','Sign out','LogOut','textbtn')}`);
 try{let s=await status();if(!$('#remoteStatus'))return;$('#remoteStatus').textContent=s.admin?'Owner account':s.plus?'CourseMate Plus':'Free plan';if(s.admin)$('#privateAccess').innerHTML=btn('owner','Owner control center','ShieldCheck','btn blue')}catch(err){if($('#remoteStatus'))$('#remoteStatus').textContent=err.message}
}
actions.auth=(mode='login')=>{
 const reg=mode==='signup';
 dialog(reg?'Create an account':'Sign in',`<p>${reg?'Confirm your email to enable cloud backups and membership.':'Access your cloud backups and membership.'}</p>
 ${form('auth',`<input type="hidden" name="mode" value="${mode}">${fields('email','Email','type="email" required autocomplete="email" class="auto" maxlength="254"')}${fields('password','Password','type="password" required minlength="8" maxlength="128" autocomplete="'+(reg?'new-password':'current-password')+'" placeholder="At least 8 characters"')}<label class="check"><input type="checkbox" name="remember" checked> Stay signed in on this device</label>`,reg?'Create account':'Sign in')}
 ${btn(reg?'auth:login':'auth:signup',reg?'Already registered? Sign in':'Create an account','','textbtn')}
 ${go('home','Continue without signing in','BookOpen','btn soft')}<small>Study progress stays local unless you create a backup. Use a personal browser.</small>`)
};
forms.auth=async v=>{
 const reg=v.mode==='signup',epoch=accountEpoch;
 const x=await request(reg?'/auth/v1/signup?redirect_to='+encodeURIComponent(location.origin+'/'):'/auth/v1/token?grant_type=password',{email:v.email.trim(),password:v.password});
 if(epoch!==accountEpoch)return;
 if(reg&&!x?.access_token)return dialog('Check your email',`<p>Open the confirmation link in your inbox, then return here to sign in. If you already have an account, sign in directly.</p>${btn('auth:login','Sign in','LogIn','btn blue')}${go('home','Study now','BookOpen','btn soft')}`);
 keepSession(normalizeAuth(x,!!v.remember));accountEpoch++;nav('home');toast('Signed in');
 try{const s=await status();if(s.admin)toast('Owner access active. Open Settings, then Account.')}catch{toast('Signed in. Reopen Account to check your membership.')}
};
actions.logout=async()=>{const s=current;accountEpoch++;keepSession(null);render(true);try{await request('/auth/v1/logout?scope=local',{},s.token);toast('Signed out. Your local notes remain on this device.')}catch{toast('Signed out locally. Cloud sign-out was not confirmed.')}};
function receipt(r,owner=false){
 return `<div class="receipt stack"><div class="between"><b>${e(owner?r.email:r.method)}</b><span class="tag ${e(r.status)}">${e(r.status)}</span></div><p>${peso(r.pesos)} · ${e(r.reference)}<br><small>${dateLabel(r.created_at)}${owner?' · '+e(r.method):''}</small></p>${r.message?'<p>'+e(r.message)+'</p>':''}${r.paid_until?'<small>Paid access through '+dateLabel(r.paid_until)+'</small>':''}${owner&&r.status==='pending'?`<div class="row">${btn('review:'+r.id+':approved','Review payment','Check','btn blue')}${btn('review:'+r.id+':rejected','Reject','','btn outlined')}</div>`:''}</div>`
}
actions.membership=async()=>{
 if(!current)return dialog('Membership',planCards()+btn('account','Sign in for payments and backups','LogIn','btn outlined'),true);
 const s=await status(),o=s.options,waiting=s.history.some(r=>r.status==='pending');
 dialog('Membership',`<div class="tinted stack"><h3>${s.admin?'Owner':s.plus?'CourseMate Plus':'Free plan'}</h3>${activeDate(s.paid_until)?'<p>Paid until '+dateLabel(s.paid_until)+'</p>':''}${activeDate(s.gift_until)?'<p>Gift until '+dateLabel(s.gift_until)+'</p>':''}<p>${s.count} of ${s.limit} cloud backups used</p></div>
 ${s.admin?btn('owner','Owner control center','ShieldCheck','btn blue'):`<h3>Plus · ₱100 for 30 days</h3><p>Up to 30 encrypted cloud backups. Manual renewal after owner verification. Never share a PIN, OTP, password, or card number.</p>${waiting?'<div class="tinted">Your request is pending review. Do not send another payment.</div>':o.enabled?`<div class="tinted"><b>${e(o.method)}</b><p class="preserve">${e(o.instructions)}</p></div><p>Verify the recipient and send exactly ₱100 using the listed method. Enter only the transaction reference below.</p>${form('payment',fields('reference','Payment reference','required maxlength="100" autocomplete="off"')+`<input type="hidden" name="revision" value="${o.revision}"><label class="check"><input type="checkbox" required> I sent ₱100 to the verified recipient.</label>`,'Submit for review')}`:'<div class="tinted">Payments are closed. Please do not send funds.</div>'}`}
 ${section('Payment history',ico('membership','RefreshCw','Refresh status'))}${s.history.map(r=>receipt(r)).join('')||'<p>No payments submitted.</p>'}${btn('account','My account','UserRound','textbtn')}`)
};
forms.payment=async v=>{let reference=v.reference.toUpperCase().replace(/[\s-]/g,'');if(!/^[A-Z0-9]{6,64}$/.test(reference))throw Error('Use 6 to 64 letters or numbers from your receipt.');await rpc('submit',{reference,revision:+v.revision});await actions.membership();toast('Reference submitted for review')};
let adminRows=[],listContext={};
actions.owner=async()=>{
 const s=await rpc('overview'),o=s.settings;
 dialog('Owner control center',`<div class="between"><span class="pill">${ic('ShieldCheck',16)} Owner only</span>${ico('owner','RefreshCw','Refresh overview')}</div>
 <div class="metrics">${[['Students & owners',s.accounts],['Active in 7 days',s.active],['Paid access',s.paid],['Gift access',s.gifts],['Pending',s.pending],['Over 24 hours',s.old],['Last 30 days',peso(s.month)],['All approved',peso(s.total)]].map(([t,n])=>`<div class="tinted"><small>${t}</small><h2>${n}</h2></div>`).join('')}</div>
 <div class="row">${btn('directory:inbox:pending','Payment inbox','Receipt','btn blue')}${btn('directory:directory:all','Accounts and gifts','Users','btn soft')}${btn('directory:audit:all','Audit history','History','btn outlined')}</div>
 <h3>Receiving settings</h3><p>${o.enabled?'Payments open':'Payments closed'} · ₱100 per 30 days. Students can see these instructions when payments are open.</p>
 ${form('config',fields('method','Payment channel','maxlength="60" placeholder="Authorized payment method"',o.method)+`<label>Recipient and payment instructions<textarea name="instructions" maxlength="600" rows="4">${e(o.instructions)}</textarea></label><input type="hidden" name="revision" value="${o.revision}"><label class="check"><input type="checkbox" name="enabled" ${o.enabled?'checked':''}> Enable manual payment requests</label>`,'Save payment settings')}
 ${btn('account','My account','UserRound','textbtn')}`,true)
};
forms.config=async v=>{if(v.enabled&&(!v.method.trim()||!v.instructions.trim()))throw Error('Enter both the channel and recipient instructions.');await rpc('configure',{...v,revision:+v.revision,enabled:!!v.enabled});await actions.owner();toast('Payment settings updated')};
actions.directory=async (name,filter,offset='0',keep='')=>{
 const start=+offset,term=keep?listContext.term:'',params={filter,offset:start,term},rows=await rpc(name,params),inbox=name==='inbox',audit=name==='audit';
 adminRows=rows.slice(0,20);listContext={...params,name};
 const filters=inbox?[['pending','Pending'],['approved','Approved'],['rejected','Rejected']]:[['all','All accounts'],['free','Free'],['paid','Paid'],['gift','Gifted'],['review','Multiple rejections'],['unconfirmed','Unconfirmed']];
 dialog(audit?'Audit history':inbox?'Payment inbox':'Accounts and gifts',`${btn('owner','Control center','ShieldCheck','textbtn')}
 ${audit?'':form('findAccount',`<div class="grid two">${fields('term',inbox?'Email or reference':'Email or user ID','type="search" maxlength="254"',term)}<label>Filter<select name="filter">${opts(filters,filter)}</select></label></div>`,'Search','soft')}
 ${adminRows.map(r=>audit?`<div class="receipt"><b>${e(r.event)} ${r.days?r.days+' days':''}</b><p>${e(r.email)} · ${dateLabel(r.occurred_at)}</p>${r.tx?'<small>'+e(r.tx)+'</small>':''}</div>`:inbox?receipt(r,true):`<div class="receipt stack"><div class="between"><b>${e(r.email)}</b><span class="tag">${r.owner?'Owner':!r.confirmed?'Unconfirmed':activeDate(r.paid_until)?'Paid':activeDate(r.gift_until)?'Gifted':'Free'}</span></div><small>Last sign-in · ${dateLabel(r.last_sign_in_at)||'None'}<br>Payment rejections · ${r.rejected}</small>${r.paid_until?'<p>Paid until '+dateLabel(r.paid_until)+'</p>':''}${r.gift_until?'<p>Gift until '+dateLabel(r.gift_until)+'</p>':''}${r.owner||!r.confirmed?'':`<div class="row">${btn('grant:'+r.id+':gift','Gift Plus','Crown','btn soft')}${activeDate(r.gift_until)?btn('grant:'+r.id+':revoke','Revoke gift','','btn outlined'):''}</div>`}</div>`).join('')||'<p>No matching records.</p>'}
 <div class="between">${start?btn('directory:'+name+':'+filter+':'+(start-20)+':1','Previous','','textbtn'):''}${rows.length>20?btn('directory:'+name+':'+filter+':'+(start+20)+':1','Next','','textbtn'):''}</div>`,true)
};
forms.findAccount=v=>{listContext.term=v.term.trim();return actions.directory(listContext.name,v.filter,'0','yes')};
actions.grant=(id,action)=>{
 const r=adminRows.find(x=>x.id===id),gift=action==='gift';
 dialog(gift?'Gift Plus':'Revoke gift',`<b>${e(r.email)}</b><p>${gift?'Adds time after any active membership. No payment is collected.':'Gift access will end immediately. Paid access and saved backups are preserved.'}</p>${form('gift',`<input type="hidden" name="id" value="${r.id}"><input type="hidden" name="action" value="${action}">${gift?'<label>Duration<select name="days">'+opts([7,30,90,365].map(n=>[n,n+' days']),30)+'</select></label>':''}`,gift?'Confirm gift':'Revoke gift',gift?'blue':'danger')}`)
};
forms.gift=async v=>{await rpc(v.action,{id:v.id,days:+v.days||0});await actions.directory('directory','all');toast('Membership updated')};
actions.review=(id,decision)=>{
 const r=adminRows.find(x=>x.id===id),approve=decision==='approved';
 dialog(approve?'Verify payment':'Reject request',receipt(r)+`<p>${e(r.email)}</p>${form('decision',`<input type="hidden" name="id" value="${id}"><input type="hidden" name="decision" value="${decision}">${approve?'<label class="check"><input type="checkbox" required> I verified the settled ₱100 in the receiving account, matched the reference and checked for duplicate use.</label>':''}${fields('message','Note for the student','maxlength="160" '+(approve?'':'required'))}${fields('confirm','Type '+(approve?'VERIFIED':'REJECT')+' to confirm','required autocomplete="off"')}`,approve?'Approve 30 days':'Confirm rejection',approve?'blue':'danger')}`)
};
forms.decision=async v=>{if(v.confirm.trim()!==(v.decision==='approved'?'VERIFIED':'REJECT'))throw Error('Check the confirmation word.');await rpc('review',{...v,confirm:v.confirm.trim()});await actions.directory('inbox','pending');toast('Decision recorded')};


// Only study data enters a local export or encrypted snapshot.
function exportPayload(){const {timer,session,result,...data}=S;return {format:'coursemate.nurse.1',date:dayKey(),data}}
function safeCopy(payload){
 if(payload?.format!=='coursemate.nurse.1'||!payload.data||typeof payload.data!=='object')throw Error('Use a CourseMate Nursing backup.');
 const d=payload.data,s=initial(),bad=()=>{throw Error('Invalid study backup. No changes were made.')};
 const validID=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,90}$/.test(x);
 const integer=n=>Number.isSafeInteger(n)&&n>=0&&n<1e9;
 const date=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d));
 const validLesson=id=>!id||Object.hasOwn(L,id);
 if(typeof d.name!=='string'||d.name.length>24||![0,1,2,3,4].includes(d.yr)||!Number.isInteger(d.target)||d.target<1||d.target>7||!['dark','light'].includes(d.theme)||!validLesson(d.last)||d.exam&&!date(d.exam)||!integer(d.focus))bad();
 for(const k of ['name','yr','target','theme','last','exam','focus'])s[k]=d[k];
 for(const k of ['motion','sound','large','haptics'])s[k]=d[k]===true;
 for(const k of ['tasks','notes','cards','history','tests','marks'])if(!Array.isArray(d[k]))bad();
 for(const k of ['tasks','notes','cards','tests'])for(const x of d[k]){
  if(!x||!validID(x.id)||!validLesson(x.lesson)||['__proto__','constructor','prototype'].includes(x.id))bad();
  if(k==='tests'&&!validQuiz(x))bad();
  if(k==='cards'&&(!stringOk(x.front,240)||!stringOk(x.back,900)))bad();
  if(['tasks','notes'].includes(k)&&(!stringOk(x.title,180)||!date(x.date)))bad();
  if(k==='notes'&&!stringOk(x.body,12000))bad();
  s[k].push(x)
 }
 for(const v of d.history)if(stringOk(v.title,500)&&integer(v.right)&&integer(v.total)&&!isNaN(Date.parse(v.date))&&typeof v.date==='string')s.history.push({date:v.date,title:v.title,right:v.right,total:v.total,type:String(v.type),id:String(v.id)});
 s.marks=[...new Set(d.marks.filter(x=>Object.hasOwn(L,x)))];
 for(const [k,v] of Object.entries(d.activity||{}))if(date(k)&&integer(v))s.activity[k]=v;
 for(const k of keys)for(const f of ['completed','reads'])if(date(d[f]?.[k]))s[f][k]=d[f][k];
 for(const [k,v] of Object.entries(d.answers||{}))if(QB[k]?.q&&integer(v.n)&&integer(v.good)&&v.good<=v.n)s.answers[k]={n:v.n,good:v.good,last:!!v.last};
 for(const [k,v] of Object.entries(d.reviews||{}))if((QB[k]?.q||s.cards.some(x=>x.id===k))&&date(v.due)&&integer(v.level)&&v.level<=5)s.reviews[k]={due:v.due,level:v.level};
 for(const p of CM.skills)if(Array.isArray(d.skill?.[p.id]))s.skill[p.id]=[...new Set(d.skill[p.id].filter(i=>integer(i)&&i<p.steps.length))];
 return s
}
let restoration;
function restorePrompt(data){restoration=safeCopy(data);dialog('Replace local study data?',`<p>This backup contains ${restoration.notes.length} notes, ${restoration.tasks.length} tasks and ${restoration.marks.length} bookmarks. Restoring it replaces current progress and clears active sessions. Your sign-in stays the same.</p>${btn('export','Download current backup','Download','btn soft')}${btn('confirmRestore','Replace local data','','btn danger')}${btn('close','Cancel','','btn outlined')}`)}
actions.confirmRestore=()=>{if(!restoration)return;try{localStorage.setItem(storage,JSON.stringify(restoration))}catch{throw Error('Could not save the backup. Check available storage.')}S=restoration;restoration=null;nav('home');toast('Backup restored')};
actions.export=()=>download(exportPayload(),'CourseMate-Nursing-'+dayKey()+'.json');
actions.backups=async()=>{
 dialog('Study backups',`<p>Includes notes, progress, tasks, personal quizzes and preferences. Active sessions, passwords and sign-in tokens are excluded.</p>${btn('export','Download local backup','Download','btn blue')}<label>Restore a local backup<input type="file" accept=".json" id="backupFile"></label><small>Local files are readable JSON. Store them privately.</small><h3>Encrypted cloud backups</h3><div id="cloudList" class="stack">${current?'Loading…':btn('account','Sign in for cloud backups','Cloud','btn soft')}</div>`);
 if(!current)return;const target=$('#cloudList');
 try{let [s,rows]=await Promise.all([status(),rpc('snapshots')]);target.innerHTML=`<p>${rows.length} of ${s.limit} backups. Use a separate passphrase you will remember. Lost passphrases cannot be recovered.</p>${btn('cloud:backup','Create cloud backup','CloudUpload','btn soft',rows.length>=s.limit?'disabled':'')}${rows.map(row=>`<div class="between"><b>${dateLabel(row.created_at)}</b><div class="inline">${ico('cloud:restore:'+row.id,'CloudDownload','Restore snapshot')}${ico('deleteBackup:'+row.id,'Trash','Delete snapshot')}</div></div>`).join('')}${btn('membership','Membership','','textbtn')}`}catch(err){target.textContent=err.message}
};
const bytes64=buf=>{let a=new Uint8Array(buf),s='';for(let i=0;i<a.length;i+=0x4000)s+=String.fromCharCode(...a.subarray(i,i+0x4000));return btoa(s)};
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),enc=new TextEncoder();
async function backupKey(pass,salt){
 const material=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function seal(pass,data){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const bytes=enc.encode(JSON.stringify(data));if(bytes.length>1400000)throw Error('Backup is too large for cloud storage. Export a local copy.');
 return {v:1,salt:bytes64(salt),iv:bytes64(iv),data:bytes64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await backupKey(pass,salt),bytes))}
}
async function unseal(pass,box){
 if(box.v!==1)throw Error('Unrecognized backup');
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(box.iv)},await backupKey(pass,un64(box.salt)),un64(box.data));
 return JSON.parse(new TextDecoder().decode(plain))
}
actions.cloud=(op,id='')=>dialog(op==='backup'?'Encrypt a backup':'Unlock backup',form('cloud',`<input type="hidden" name="op" value="${op}"><input type="hidden" name="id" value="${id}">${fields('pass','Backup passphrase','type="password" required minlength="12" maxlength="180" autocomplete="off" placeholder="12 or more characters"')}${op==='backup'?fields('repeat','Repeat passphrase','type="password" required autocomplete="off"'):''}<small>Your passphrase stays on this device. Keep a separate copy in a safe place.</small>`,op==='backup'?'Encrypt and upload':'Unlock and review'));
forms.cloud=async v=>{let epoch=accountEpoch;if(v.op==='backup'){if(v.pass!==v.repeat)throw Error('The passphrases do not match.');let box=await seal(v.pass,exportPayload());if(epoch!==accountEpoch)return;await rpc('backup',{box});await actions.backups();toast('Encrypted backup saved')}else{const box=await rpc('restore',{id:v.id});let data;try{data=await unseal(v.pass,box)}catch{throw Error('Unable to unlock this backup. Check the passphrase.')}if(epoch===accountEpoch)restorePrompt(data)}};
actions.deleteBackup=id=>dialog('Delete this cloud backup?',`<p>Your local work will stay on this device.</p>${btn('deleteNow:'+id,'Delete permanently','Trash','btn danger')}${btn('close','Cancel','','btn outlined')}`);
actions.deleteNow=async id=>{await rpc('delete_backup',{id});await actions.backups();toast('Backup removed')};

