// Exercise the actual cache handlers against local assets. Does not require a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const scope='https://example.invalid/',listeners={},cache=new Map(),offline=Error('offline');
let connected=true;
const ctx={
 self:{addEventListener:(key,fn)=>listeners[key]=fn,location:new URL(scope),registration:{scope},clients:{claim(){}}},
 caches:{open:async()=>({put:async(k,v)=>cache.set(k,v),match:async k=>cache.get(k)}),keys:async()=>[],delete:async()=>true}, URL,console,
 fetch:async url=>{if(!connected)throw offline;let name=new URL(url).pathname.slice(1);let text=fs.readFileSync('dist/'+name);return {ok:true,url:String(url),headers:{get:()=>name.endsWith('html')?'text/html':''},text}}
};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('dist/sw.js','utf8'),ctx);
(async()=>{
 for(const key of ['install','activate']){let promise;listeners[key]({waitUntil:p=>promise=p});await promise}
 connected=false;
 function handler(url,mode='navigate',method='GET'){let r;listeners.fetch({request:{url,method,mode},respondWith:v=>r=v});return r}
 const index=(await handler(scope)).text.toString();
 assert.ok(index.includes('CourseMate Nursing'));
 for(const ref of index.matchAll(/(?:href|src)="([^"#][^"]*)"/g))assert.ok(cache.has(scope+ref[1]),ref[1]);
 for(const item of fs.readdirSync('dist',{recursive:true}).filter(x=>/\.(?:js|css|webp|woff|png|html|svg|webmanifest)$/.test(x)&&!x.endsWith('sw.js')))assert.ok((await handler(scope+item,'cors'))?.text?.length,item);
 assert.equal(handler(scope+'config.js','cors','POST'),undefined);
 assert.equal(handler('https://example.supabase.co/auth/v1/user','cors'),undefined);
 console.log('Offline route and asset checks passed for '+cache.size+' files. Remote API requests bypass the cache.');
})().catch(e=>{console.error(e);process.exitCode=1});

