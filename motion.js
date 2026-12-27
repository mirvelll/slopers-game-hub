'use strict';

(()=>{
  let sound;
  const canAnimate=()=>document.body.dataset.motionMode!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  function apply(){
    const settings=getAppearance();
    document.documentElement.style.setProperty('--motion-speed',settings.motionSpeed);
    document.body.dataset.sound=settings.sound;
  }
  apply();
  document.addEventListener('pointerdown',e=>{
    const el=e.target.closest('button,a');
    if(!el||el.disabled)return;
    if(document.body.dataset.sound==='on'&&window.AudioContext){
      try {
        sound=sound||new AudioContext();
        const osc=sound.createOscillator(),gain=sound.createGain();
        osc.frequency.value=190;gain.gain.value=.018;osc.connect(gain);gain.connect(sound.destination);
        osc.start();gain.gain.exponentialRampToValueAtTime(.0001,sound.currentTime+.05);
        osc.stop(sound.currentTime+.06);
      }catch{}
    }
  });
  document.addEventListener('click',e=>{
    const heart=e.target.closest('.fav-button')?.querySelector('svg');
    if(heart&&canAnimate()&&heart.animate)heart.animate([{transform:'scale(.75)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:310});
  });
  function closeMenu(){document.querySelector('.context-menu')?.remove()}
  document.addEventListener('contextmenu',e=>{
    closeMenu();
    const card=e.target.closest('.project-card'),memberEl=e.target.closest('[data-team-index]');
    if((!card&&!memberEl)||e.target.closest('a, [inert]'))return;
    const p=data[+card?.dataset.projectIndex], t=team[+memberEl?.dataset.teamIndex];
    if(!p&&!t)return;
    e.preventDefault();
    const menu=document.createElement('div');menu.className='context-menu';
    function add(glyph,text,action){
      const b=document.createElement('button');
      b.innerHTML=icon(glyph,17)+esc(text);b.onclick=()=>{closeMenu();action()};menu.append(b);
    }
    if(p){
      add('game','Открыть проект',()=>openProject(p));
      add('heart',favs.includes(p.name)?'Убрать из избранного':'В избранное',()=>toggleFavorite(p.name));
      add('link','Скопировать ссылку',()=>copyProject(p));
      if(gh){
        add('updates','Выпустить обновление',()=>quickBuild(data.indexOf(p)));
        add('plus','Добавить файл',()=>quickBuild(data.indexOf(p),'files'));
        add('edit','Изменить проект',()=>editProject(p));
      }
    }else{
      add('users','Открыть профиль',()=>{$('searchDialog').close();openDeveloper(t)});
      if(gh&&canEditTeam(t))add('edit','Изменить профиль',()=>{openStudio('team');$('studioTeamSelect').value=team.indexOf(t);studioTeamForm()});
    }
    (e.target.closest('dialog')||document.body).append(menu);
    menu.style.top=Math.max(8,Math.min(e.clientY,innerHeight-menu.offsetHeight-8))+'px';
    menu.style.left=Math.max(8,Math.min(e.clientX,innerWidth-menu.offsetWidth-8))+'px';
  });
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.context-menu'))closeMenu()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.context-menu')){e.preventDefault();closeMenu()}});
  window.addEventListener('scroll',closeMenu,true);
  window.addEventListener('resize',closeMenu);
  window.addEventListener('storage',e=>{if(e.key?.startsWith('slopers-setting-')){applyAppearance();apply()}});
  window.SlopersMotion={apply,canAnimate};
})();
