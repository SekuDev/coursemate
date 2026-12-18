'use strict';
// Capture the browser invitation before the lesson bundles finish loading.
const Pulse = (() => {
  const standalone = matchMedia('(display-mode: standalone)');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let invitation, installed = standalone.matches || navigator.standalone === true;
  let dismissed = false, first = true, motion = true;
  try {
    dismissed = localStorage.getItem('cm.install.hidden') === '1';
    first = !sessionStorage.getItem('cm.opened');
    motion = JSON.parse(localStorage.getItem('cm.nurse.1') || '{}').motion !== false;
  } catch {}
  const started = performance.now();
  const root = document.documentElement;
  if (!motion) root.classList.add('still');
  if (!first || quiet.matches || !motion) root.classList.add('brief');
  function sync() {
    document.querySelectorAll('[data-install-entry]').forEach(el => {
      el.hidden = installed || (dismissed && el.classList.contains('pocket'));
    });
    const primary = document.querySelector('#native-install');
    if (primary) primary.hidden = !invitation || installed;
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    invitation = event;
    sync();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    invitation = null;
    sync();
    if (document.querySelector('#native-install')) closeModal();
    toast('CourseMate installed');
  });
  const platforms = {
    android: ['Android', ['Open CourseMate in Chrome.', 'Tap the three dots and choose Add to Home screen or Install app.', 'Choose Install if offered, then confirm.']],
    ios: ['iPhone & iPad', ['Open CourseMate in Safari.', 'Tap Share, then Add to Home Screen. Check More if Share is hidden.', 'Turn on Open as Web App if shown, then tap Add.']],
    desktop: ['Computer', ['Open CourseMate in Chrome or Edge.', 'Choose the install icon in the address bar or find Install in the browser menu.', 'Confirm Install, then open CourseMate from your apps.']]
  };
  const platform = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)
    ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : 'desktop';
  function guide(device = platform) {
    if (!Object.hasOwn(platforms, device)) device = platform;
    const [label,steps] = platforms[device];
    dialog(installed ? 'CourseMate on this device' : 'Install CourseMate',
      '<div class="install-art"><img src="media/icon192.png" alt=""><div><b>CourseMate</b><span>' +
      (installed ? 'Installed on this device' : 'Your study space, one tap away') + '</span></div></div>' +
      (installed ? '' : btn('nativeInstall','Install now','Download','btn blue','id="native-install"') +
      '<div class="devices" role="group" aria-label="Device">' +
      Object.entries(platforms).map(([k,[name]])=>btn('device:'+k,name,'','device','aria-pressed="'+(k===device)+'"')).join('') +
      '</div><ol class="guide-steps" aria-label="'+label+'">' +
      steps.map(step=>'<li>'+step+'</li>').join('') + '</ol>') +
      '<div class="install-note"><b id="offlineState" role="status">'+e(offlineNote)+'</b><p>Lessons and practice work offline once saved. Sign-in and cloud backups need internet.</p></div>');
    sync();
    showOffline();
  }
  async function request() {
    if (!invitation) return guide();
    const prompt = invitation;
    invitation = null;
    sync();
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === 'accepted' && document.querySelector('#native-install')) closeModal();
    } catch { guide(); }
  }
  function hide() {
    dismissed = true;
    try { localStorage.setItem('cm.install.hidden','1'); } catch {}
    sync();
    toast('You can install later from Profile.');
  }
  function pocket() {
    return installed || dismissed ? '' : '<aside class="pocket" data-install-entry><button data-do="install"><img src="media/mark.svg" alt=""><span>Install CourseMate<small>Open faster and study offline</small></span>'+ic('Download',19)+'</button>'+ico('hideInstall','X','Dismiss install reminder','iconbtn small')+'</aside>';
  }
  function reveal() {
    const cover = document.getElementById('launch');
    if (!cover) return;
    const delay = root.classList.contains('brief') ? 0 : Math.max(0,1450-(performance.now()-started));
    const finish = () => {
      if (!cover.isConnected) return;
      cover.classList.add('away');
      cover.inert = true;
      setTimeout(()=>cover.remove(),quiet.matches || !motion ? 0 : 400);
    };
    cover.addEventListener('pointerdown',finish,{once:true});
    document.addEventListener('keydown',finish,{once:true});
    setTimeout(finish,delay);
    try { sessionStorage.setItem('cm.opened','1'); } catch {}
  }
  function enter(prev, next, stay) {
    sync();
    document.querySelectorAll('.navlink.current').forEach(link=>link.setAttribute('aria-current','page'));
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
    if (stay || !S.motion || quiet.matches || !main.animate) return;
    const rank = page => navItems.findIndex(([id])=>id===(active[page]||page));
    const dir = Math.sign(rank(next)-rank(prev));
    const options = {duration:315,easing:'cubic-bezier(.2,.82,.24,1)'};
    if (next !== 'welcome') {
      main.getAnimations().forEach(a=>a.cancel());
      main.animate([{transform:'translate3d('+dir*10+'px,7px,0)',opacity:.89},{transform:'none',opacity:1}],options);
      const lead = main.querySelector('.homehero,.toolgrid,.subjectgrid,.metrics');
      if(lead) lead.animate([{transform:'translateY(10px)'},{transform:'none'}],{...options,duration:410});
    }
    if (rank(next)!==rank(prev)) document.querySelectorAll('.navlink.current svg').forEach(icon=>
      icon.animate([{transform:'scale(.87)'},{transform:'scale(1.13)',offset:.55},{transform:'scale(1)'}],options));
  }
  return {guide,request,hide,pocket,reveal,enter,installed:()=>installed};
})();
