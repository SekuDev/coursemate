// Wait for a user request to activate, or until all older windows have closed.
const CACHE='cm-nursing-20261219-r13';
const files=['index.html','ui.css','campus.css','folio.css','surfaces.css','campus.js','motion.js','updates.js','media/objects.webp','pulse.css','welcome.css','pulse.js','manifest.webmanifest','icons.js','study.js','year1.js','year2.js','year3.js','year4.js','config.js','app.js','practice.js','workspace.js','lab.js','account.js',
 ...['cards','heart','lungs','brain','cases','quiz','calc'].map(x=>'media/'+x+'.webp'),
 'media/mark.svg','media/icon192.png','media/icon512.png','media/mask512.png',
 ...['DMSans_400Regular','DMSans_700Bold','Manrope_700Bold','Lora_400Regular_Italic'].map(x=>'fonts/'+x+'.woff')];
const paths=new Set(files.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 const clients=await self.clients.matchAll?.({type:'window',includeUncontrolled:true})||[];
 let count=0;
 try{
  if(self.registration.active)await c.put(new URL('upgraded',self.registration.scope).href,new Response('yes'));
  await Promise.all(files.map(async f=>{
    const url=new URL(f,self.registration.scope);const res=await fetch(url,{cache:'reload',redirect:'follow'});
    if(!res.ok||new URL(res.url).origin!==self.location.origin||(!f.endsWith('html')&&res.headers.get('Content-Type')?.includes('text/html')))throw Error('Study resource unavailable: '+f);
    // Pages redirects index.html to /. Store a direct response for offline navigations.
    const direct=f==='index.html'&&res.redirected?new Response(await res.arrayBuffer(),{status:res.status,headers:res.headers}):res;
    await c.put(url.href,direct);
    count++;
    for(const client of clients)client.postMessage({type:'cm:progress',count,total:files.length});
  }));
 }catch(err){await caches.delete(CACHE);throw err}
})()));
self.addEventListener('message',event=>{
 if(event.data?.type==='cm:version')event.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  const upgraded=!!await c.match(new URL('upgraded',self.registration.scope).href);
  event.source?.postMessage({type:'cm:active',build:'2026.12.19.6',upgraded});
 })());
 if(event.data?.type==='cm:activate')event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const id of await caches.keys())if(id.startsWith('cm-nursing-')&&id!==CACHE)await caches.delete(id);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
 const key=r.mode==='navigate'&&[self.registration.scope,new URL('index.html',self.registration.scope).href].includes(r.url.split('?')[0])?new URL('index.html',self.registration.scope).href:r.url;
 if(!paths.has(key))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(key))||fetch(r)})())
});
