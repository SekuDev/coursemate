'use strict';
const nav=document.querySelector('nav'),screens=document.querySelector('main');
const sets=[['home','learn','practice'],['lab','planner','chooser'],['lesson/sh-heart','session','settings'],['focus','stats','cards'],['welcome','reference','practice'],['home'],['settings'],['practice'],['planner'],['lab'],['news','settings','home']];
const widths=[390,320,360,430,768,1024];
let selected=0,width=390;
function choice(title,fn){
 let b=document.createElement('button');b.textContent=title;b.onclick=()=>{fn();draw()};nav.append(b)
}
sets.forEach((pages,i)=>choice(pages.join(' / '),()=>selected=i));
widths.forEach(n=>choice(n+'px',()=>width=n));
nav.insertAdjacentHTML('beforeend','<label><input id="night" type="checkbox">Dark</label><label><input id="big" type="checkbox">Large</label>');
nav.onchange=draw;
let template;
fetch('index.html').then(r=>r.text()).then(s=>{
 template=s.replace('<script src="config.js" defer></script>','').replace('</head>','<script src="phone-page.js" defer></script></head>');
 const ref=document.createElement('span');nav.append(ref);
 let first=0,count=0;function calibrate(t){
  if(!first)first=t;else count++;
  if(t-first<1000)return requestAnimationFrame(calibrate);
  ref.textContent='Idle control '+Math.round(count*1000/(t-first))+' fps';
  draw()
 }
 requestAnimationFrame(calibrate)
});
function draw(){
 const night=document.querySelector('#night').checked,big=document.querySelector('#big').checked;
 screens.replaceChildren();
 for(const page of sets[selected]){
  const box=document.createElement('section'),status=document.createElement('span'),frame=document.createElement('iframe');
  frame.width=width;frame.height=Math.round(width<600?width*2.1:840);
  frame.title=page;frame.srcdoc=template.replace('<body>',`<body data-test="${page}" data-theme-test="${night?'dark':'light'}" data-size-test="${big}">`);
  box.append(status,frame);screens.append(box);
  frame.onload=()=>{
   requestAnimationFrame(()=>{
    const d=frame.contentDocument;
    const refresh=()=>{status.textContent=page+' · '+d.documentElement.scrollWidth+'px / '+width+'px · '+(d.body.dataset.frames||'')};
    refresh();for(const delay of [1600,3000,5000,7500,11000])setTimeout(refresh,delay);
   })
  }
 }
}
