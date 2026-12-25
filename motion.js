'use strict';

(()=>{
  const root=document.documentElement;
  const body=document.body;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

  const getSettings=()=>{
    const get=k=>localStorage.getItem('slopers-setting-'+k);
    let mode=get('motion-mode')||get('motion');
    if(mode==='full')mode='standard';
    if(mode==='low')mode='minimal';
    if(mode==='off')mode='off';
    if(!['off','minimal','standard','cinematic'].includes(mode))mode='standard';
    const speed=clamp(Number(get('motion-speed')||1),.75,1.25);
    return{mode,speed,effects:get('effects')||'on',sound:get('sound')||'off'};
  };
  function applyMotionSettings(){
    const s=getSettings();
    body.dataset.motionMode=s.mode;
    body.dataset.effects=s.effects;
    body.dataset.sound=s.sound;
    root.style.setProperty('--motion-speed',String(s.speed));
    body.classList.toggle('cinematic-motion',s.mode==='cinematic');
  }
  applyMotionSettings();

  const canAnimate=()=>getSettings().mode!=='off'&&!reduced();
  const duration=(ms=300)=>canAnimate()?ms*getSettings().speed:0;
  function animate(el,frames,options={}){
    if(!el||!canAnimate()||typeof el.animate!=='function')return null;
    return el.animate(frames,{duration:duration(options.duration||360),easing:options.easing||'cubic-bezier(.22,1,.36,1)',fill:'both',delay:duration(options.delay||0)});
  }
  function runViewTransition(update,cls='sl-vt-page'){
    if(!canAnimate()||typeof document.startViewTransition!=='function'||document.visibilityState==='hidden')return update();
    root.classList.add(cls);
    const vt=document.startViewTransition(update);
    if(vt?.finished)vt.finished.finally(()=>root.classList.remove(cls));
    return vt;
  }

  body.classList.add('booting');
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    setTimeout(()=>body.classList.remove('booting'),duration(900));
  }));

  const brand=document.querySelector('.brand');
  if(brand){brand.style.viewTransitionName='sl-brand';}
  const cardMark=el=>{try{el.style.viewTransitionName='sl-project-cover'}catch{}};
  document.addEventListener('pointerdown',e=>{
    const b=e.target.closest('button,a');if(!b||b.disabled||!canAnimate())return;
    animate(b,[{transform:'scale(1)'},{transform:'scale(.965)' }],{duration:90,easing:'cubic-bezier(.34,1.56,.64,1)'});
    if(getSettings().sound==='on'&&window.AudioContext){
      try{const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain();osc.frequency.value=180;gain.gain.value=.012;osc.connect(gain);gain.connect(ctx.destination);osc.start();gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.055);osc.stop(ctx.currentTime+.06)}catch{}
    }
  });
  document.addEventListener('pointerup',e=>{
    const b=e.target.closest('button,a');if(!b||b.disabled||!canAnimate())return;
    animate(b,[{transform:'scale(.965)'},{transform:'scale(1)' }],{duration:180,easing:'cubic-bezier(.34,1.56,.64,1)'});
  });

  if(typeof window.showPage==='function'){
    const original=window.showPage;
    window.showPage=function(name){
      if(!canAnimate())return original(name);
      const current=document.querySelector('.page.active');
      const next=document.getElementById('page-'+name);
      if(!next||current===next)return original(name);
      let result;
      (()=>{result=original(name);animate(next,[{opacity:.35,transform:getSettings().mode==='cinematic'?'translateY(14px) scale(.992)':'translateY(8px)'},{opacity:1,transform:'none'}],{duration:getSettings().mode==='cinematic'?520:340});})();
      return result;
    };
  }

  if(typeof window.openProject==='function'){
    const original=window.openProject;
    window.openProject=function(p){
      let card=[...document.querySelectorAll('.project-card')].find(c=>c.dataset.projectIndex===String(data.indexOf(p)));
      if(card&&canAnimate())cardMark(card.querySelector('.card-cover'));
      const run=()=>{original(p);const hero=document.querySelector('#projectDialog .project-hero>img,#projectDialog .project-art');if(hero&&canAnimate())hero.style.viewTransitionName='sl-project-cover'};
      run();
      if(card)card.querySelector('.card-cover').style.viewTransitionName='';
      const hero=document.querySelector('#projectDialog .project-hero>img,#projectDialog .project-art');if(hero)hero.style.viewTransitionName='';
    };
  }

  if(typeof window.openDeveloper==='function'){
    const original=window.openDeveloper;
    window.openDeveloper=function(t){
      original(t);
      if(!canAnimate())return;
      const d=document.getElementById('projectDialog');
      if(!d)return;
      const parts=[d.querySelector('.developer-profile-banner'),d.querySelector('.developer-profile-head'),d.querySelector('.developer-profile-body'),d.querySelector('.similar-section')].filter(Boolean);
      parts.forEach((el,i)=>animate(el,[{opacity:0,transform:'translateY(14px) scale(.985)'},{opacity:1,transform:'none'}],{duration:getSettings().mode==='cinematic'?560:380,delay:i*70}));
    };
  }

  if(typeof window.openSearch==='function'){
    const original=window.openSearch;
    window.openSearch=function(){
      original();
      if(!canAnimate())return;
      const d=document.getElementById('searchDialog');
      const shell=d?.querySelector('.dialog-shell');
      if(shell)animate(shell,[{opacity:0,transform:'translateY(-14px) scale(.95)'},{opacity:1,transform:'none'}],{duration:getSettings().mode==='cinematic'?460:300,easing:'cubic-bezier(.34,1.56,.64,1)'});
    };
  }

  // Close synchronously; a finished fill:both animation used to hide reopened dialogs.
  const nativeClose=HTMLDialogElement.prototype.close;
  HTMLDialogElement.prototype.close=function(...args){
    this.getAnimations().forEach(a=>a.cancel());
    this.classList.remove('closing');
    this.style.removeProperty('opacity');this.style.removeProperty('transform');
    return nativeClose.apply(this,args);
  };

  if(typeof window.openStudio==='function'){
    const original=window.openStudio;
    window.openStudio=function(tab='dashboard'){
      original(tab);
      if(!canAnimate())return;
      const d=document.getElementById('studioDialog');
      const shell=d?.querySelector('.studio-workspace');
      if(shell)shell.getAnimations().forEach(a=>a.cancel());
    };
  }
  if(typeof window.switchStudioTab==='function'){
    const original=window.switchStudioTab;
    let previousIndex=0;
    const order=['dashboard','projects','releases','team','media','categories','settings'];
    window.switchStudioTab=function(tab,initial=false){
      const nextIndex=order.indexOf(tab);
      const forward=nextIndex>=previousIndex;
      original(tab,initial);
      previousIndex=nextIndex;
      if(initial||!canAnimate())return;
      const view=document.querySelector(`.studio-view[data-view="${tab}"]`);
      if(view)animate(view,[{opacity:0,transform:`translateX(${forward?22:-22}px)`},{opacity:1,transform:'none'}],{duration:getSettings().mode==='cinematic'?420:280});
    };
  }

  if(typeof window.openAppearance==='function'){
    const original=window.openAppearance;
    window.openAppearance=function(){
      original();
      if(!canAnimate())return;
      const d=document.getElementById('appearanceDialog');
      animate(d?.querySelector('.dialog-shell'),[{opacity:0,transform:'translateX(22px) scale(.98)'},{opacity:1,transform:'none'}],{duration:getSettings().mode==='cinematic'?460:320});
    };
  }

  if(typeof window.renderLibrary==='function'){
    const original=window.renderLibrary;
    window.renderLibrary=function(){
      const grid=document.getElementById('libraryGrid');
      const before=new Map();
      if(grid&&typeof grid.getBoundingClientRect==='function')grid.querySelectorAll('.project-card').forEach(el=>{const r=el.getBoundingClientRect();before.set(el.dataset.projectIndex||el.textContent,r)});
      original();
      if(!canAnimate()||!grid)return;
      grid.querySelectorAll('.project-card').forEach((el,i)=>{
        el.classList.remove('motion-card-in');
        void el.offsetWidth;
        el.classList.add('motion-card-in');
        animate(el,[{opacity:0,transform:'translateY(14px) scale(.975)'},{opacity:1,transform:'none'}],{duration:getSettings().mode==='cinematic'?520:340,delay:Math.min(i*30,180)});
      });
    };
  }

  if(typeof window.renderFeatured==='function'){
    const original=window.renderFeatured;
    window.renderFeatured=function(){
      original();
      if(!canAnimate())return;
      document.querySelectorAll('#featuredGrid .project-card').forEach((el,i)=>{
        el.classList.remove('motion-card-in');
        void el.offsetWidth;
        el.classList.add('motion-card-in');
        el.style.animationDelay=`${Math.min(i*45,240)*getSettings().speed}ms`;
      });
    };
  }

  if(typeof window.toast==='function'){
    // Existing toast already receives spring CSS; a second native pulse is intentionally avoided.
  }

  document.addEventListener('click',e=>{
    const link=e.target.closest('.download-link');
    if(link&&canAnimate()){link.classList.remove('motion-download');void link.offsetWidth;link.classList.add('motion-download')}
  });
  document.addEventListener('click',e=>{
    const fav=e.target.closest('.fav-button');
    if(fav&&canAnimate())animate(fav,[{transform:'scale(.75) rotate(-12deg)'},{transform:'scale(1.18) rotate(6deg)'},{transform:'scale(1) rotate(0)'}],{duration:380,easing:'cubic-bezier(.34,1.56,.64,1)'});
  });
  document.addEventListener('contextmenu',e=>{
    const card=e.target.closest('.project-card');const member=e.target.closest('[data-team-index]');
    if(!card&&!member)return;
    e.preventDefault();
    document.querySelector('.context-menu')?.remove();
    const menu=document.createElement('div');
    menu.className='context-menu motion-context';
    if(member&&!card){const i=+member.dataset.teamIndex;const t=team[i];if(!t)return;menu.innerHTML='<button data-context="profile">👤 Открыть профиль</button>'+((typeof gh!=='undefined'&&gh&&canEditTeam(t))?'<button data-context="teamedit">✎ Редактировать профиль</button>':'');document.body.append(menu);menu.style.left=Math.max(8,Math.min(e.clientX,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(8,Math.min(e.clientY,innerHeight-menu.offsetHeight-8))+'px';menu.querySelector('[data-context=profile]').onclick=()=>{menu.remove();openDeveloper(t)};menu.querySelector('[data-context=teamedit]')?.addEventListener('click',()=>{menu.remove();openStudio('team');document.getElementById('studioTeamSelect').value=String(i);studioTeamForm()});setTimeout(()=>document.addEventListener('click',()=>menu.remove(),{once:true}),0);return;}
    menu.innerHTML='<button data-context="open">↗ Открыть проект</button><button data-context="favorite">☆ Избранное</button><button data-context="copy">🔗 Скопировать ссылку</button>';
    if(typeof gh!=='undefined'&&gh)menu.insertAdjacentHTML('beforeend','<button data-context="update">🚀 Выпустить обновление</button><button data-context="files">＋ Добавить файл</button><button data-context="edit">✎ Редактировать проект</button>');
    menu.style.left=Math.max(0,Math.min(e.clientX,innerWidth-280))+'px';menu.style.top=Math.max(0,Math.min(e.clientY,innerHeight-200))+'px';
    document.body.append(menu);
    menu.style.top=Math.max(0,Math.min(e.clientY,innerHeight-menu.offsetHeight-8))+'px';
    const close=()=>menu.remove();
    menu.querySelector('[data-context=update]')?.addEventListener('click',()=>{close();quickBuild(+card.dataset.projectIndex)});
    menu.querySelector('[data-context=files]')?.addEventListener('click',()=>{close();quickBuild(+card.dataset.projectIndex,'files')});
    menu.querySelector('[data-context=edit]')?.addEventListener('click',()=>{close();const i=+card.dataset.projectIndex;if(!gh||!data[i])return;closeProject();openStudio('projects');document.getElementById('studioProjectSelect').value=String(i);studioProjectForm()});
    menu.querySelector('[data-context=open]').onclick=()=>{close();const p=data[+card.dataset.projectIndex];if(p)openProject(p)};
    menu.querySelector('[data-context=favorite]').onclick=()=>{close();card.querySelector('.fav-button')?.click()};
    menu.querySelector('[data-context=copy]').onclick=()=>{close();const p=data[+card.dataset.projectIndex];if(p)navigator.clipboard?.writeText(location.origin+location.pathname+'#game='+encodeURIComponent(p.name)).then(()=>toast('Ссылка скопирована','success'))};
    setTimeout(()=>document.addEventListener('click',close,{once:true}),0);
  });

  const heroIndex=document.querySelector('#hero')?.dataset.project;
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-hero-index]');
    if(!b||!canAnimate())return;
    const hero=document.getElementById('hero');
    if(hero)animate(hero,[{opacity:.72,transform:'scale(.995)'},{opacity:1,transform:'none'}],{duration:getSettings().mode==='cinematic'?700:420});
  });

  window.addEventListener('storage',e=>{if(e.key?.startsWith('slopers-setting-'))applyMotionSettings()});
  window.SlopersMotion={apply:applyMotionSettings,get:getSettings,animate,runViewTransition,canAnimate};
})();
