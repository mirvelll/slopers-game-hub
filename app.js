'use strict';

const icons = {
  grid:'▦', list:'☷', download:'↓', link:'⌁', close:'×', play:'▶', calendar:'◷',
  user:'◎', game:'◇', updates:'↗', platform:'⊞', chevron:'›', copy:'⧉'
};

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe = s => { try { const u = new URL(s); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; } };
const store = (key, value) => { try { if (value === undefined) return localStorage.getItem(key); if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch {} };
const toast = (message, tone='neutral') => { const dialogs=[...document.querySelectorAll('dialog[open]')]; const top=dialogs.at(-1); let region=top?.querySelector(':scope > .dialog-toast-region'); if(top&&!region){region=document.createElement('div');region.className='toast-region dialog-toast-region';region.setAttribute('aria-live','polite');top.append(region)} region=region||$('toastRegion'); const el=document.createElement('div'); el.className=`toast ${tone}`; el.innerHTML=`<span class="toast-mark">${tone==='success'?'✓':tone==='error'?'!':'•'}</span><span>${esc(message)}</span>`; region.append(el); requestAnimationFrame(()=>el.classList.add('visible')); setTimeout(()=>{el.classList.remove('visible');setTimeout(()=>el.remove(),220)},3600); };

let data = [];
let team = [];

let filter='Все проекты', onlyFav=false, freshOnly=false, libraryView='grid';
let favs=[]; try { favs=JSON.parse(localStorage.getItem('slopers-favs')||'[]') } catch { favs=[] }
if(!Array.isArray(favs))favs=[];
let seen={}; try { seen=JSON.parse(localStorage.getItem('slopers-seen')||'{}') } catch { seen={} }
if(!seen||typeof seen!=='object'||Array.isArray(seen))seen={};

function validateCatalog(x) {
  if (!Array.isArray(x)||x.length>500) throw Error('Неверный формат игр');
  if (!x.every(p=>p&&typeof p.name==='string'&&Array.isArray(p.releases))) throw Error('Неверный формат каталога');
  return x;
}
function validateTeam(x) {
  return Array.isArray(x)&&x.every(t=>t&&typeof t.name==='string') ? x : team;
}

async function loadPublicData() {
  try { const r=await fetch('./games.json',{cache:'no-store'}); if(r.ok) data=validateCatalog(await r.json()); } catch {}
  try { const r=await fetch('./team.json',{cache:'no-store'}); if(r.ok) team=validateTeam(await r.json()); } catch {}
  try{const c=JSON.parse(store('slopers-confirmed')||'null');if(c&&Date.now()-c.at<600000&&c.repo.toLowerCase()===(location.hostname.replace('.github.io','')+'/'+location.pathname.split('/').filter(Boolean)[0]).toLowerCase()){if(JSON.stringify(data)===JSON.stringify(c.games)&&JSON.stringify(team)===JSON.stringify(c.team))store('slopers-confirmed',null);else{data=validateCatalog(c.games);team=validateTeam(c.team)}}}catch{}
  if(store('slopers-dirty')==='1'){try{const a=store('slopers-v1'),b=store('slopers-team');if(a)data=validateCatalog(JSON.parse(a));if(b)team=validateTeam(JSON.parse(b))}catch{}}
  renderAll();
}

function plain(s,max=180){
  const t=String(s||'').split('\n').filter(l=>!/^\s*(#{1,6}\s|---)/.test(l)).join(' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/(\*\*|__|`)/g,'').replace(/(^|\s)[-*>]\s+/g,'$1').replace(/\s+/g,' ').trim();
  return t.length>max?t.slice(0,max).replace(/\s+\S*$/,'')+'…':t;
}
function getLatest(p){ return p.releases?.find(r=>!r.secondary) || null; }
function isNew(p){ const r=getLatest(p); return !!r && seen[p.name]!==r.version; }
function accent(p){ return /^#[0-9a-f]{6}$/i.test(p.accent||'') ? p.accent : ['#7c67b8','#4d8c91','#a06d78','#6683a8','#a17b4d','#6f7d69','#755d91'][Math.abs([...p.name].reduce((n,c)=>n+c.charCodeAt(0),0))%7]; }
function projectMark(p){return esc(p.name.split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase())}
function coverUrl(p){ return safe(p.cover||p.banner||''); }
function download(r){ if(!safe(r?.url)&&Array.isArray(r?.files))r=r.files.find(f=>safe(f.url)); return safe(r?.url) ? `<a class="download-link" href="${esc(safe(r.url))}" target="_blank" rel="noopener noreferrer"><span>↓</span> Скачать сборку</a>` : `<span class="muted small">Сборка не опубликована</span>`; }

function renderAll(){
  renderHero();
  renderFeatured();
  renderLibrary();
  renderTeam();
  renderUpdates();
  renderNavCounts();
}

function renderHero(){
  const hero=$('hero');
  const publicData=data.filter(p=>!p.draft&&!p.archived);
  const featured=publicData.filter(p=>p.featured).slice(0,5);
  const list=(featured.length?featured:publicData).slice(0,5);
  if(!list.length){ hero.innerHTML=`<div class="hero-empty"><span class="eyebrow">SLOPERS / Независимая игровая студия</span><h1>Проекты появятся здесь</h1><p>Опубликованные проекты можно добавить через Studio.</p></div>`; return; }
  let p=hero.dataset.project?list.find(x=>x.name===hero.dataset.project)||list[0]:list[0];
  hero.dataset.project=p.name;
  const r=getLatest(p);
  hero.style.setProperty('--project-accent',accent(p));
  hero.innerHTML=`${safe(p.banner||p.cover)?`<img class="hero-media" src="${esc(safe(p.banner||p.cover))}" alt="">`:`<div class="hero-art"><span>${projectMark(p)}</span></div>`}
    <div class="hero-scrim"></div>
    <div class="hero-content">
      <span class="status-pill" data-status="${projectStatus(p)}">${esc(p.category||'Проект')}</span>
      <h1>${esc(p.name)}</h1>
      <p>${esc(plain(p.description)||'Проект независимой студии SLOPERS.')}</p>
      <div class="hero-meta"><span>${r?esc(r.version):'Сборок пока нет'}</span>${r?.date?`<span>${esc(r.date)}</span>`:''}</div>
      <div class="hero-actions"><button class="primary-button" data-open-project="${esc(p.name)}">Подробнее <span>→</span></button>${r?download(r):''}</div>
    </div>
    <div class="hero-pagination">${list.map((x,i)=>`<button class="${x.name===p.name?'active':''}" data-hero-index="${i}" aria-label="${esc(x.name)}"><span>${String(i+1).padStart(2,'0')}</span><b>${esc(x.name)}</b></button>`).join('')}</div>`;
}

function renderFeatured(){
  const list=data.filter(p=>!p.draft&&!p.archived).slice(0,8);
  $('featuredGrid').innerHTML=list.map((p,i)=>projectCard(p,i)).join('')||`<div class="empty-state"><span>◇</span><h3>Каталог пуст</h3><p>Опубликованные проекты появятся после публикации через Studio.</p></div>`;
}

function projectStatus(p){const c=String(p.category||'').toLowerCase();return ({'в разработке':'development','концепция':'concept','pre-alpha':'prealpha','alpha':'alpha','beta':'beta','ранний доступ':'early','релиз':'release','на паузе':'paused','архив':'archive','закрытые':'closed','отменён':'closed','отменен':'closed'})[c]||'concept';}
function projectCard(p,index=0){
  const r=getLatest(p), hasCover=!!coverUrl(p);
  const newMark=isNew(p)?'<span class="new-mark">NEW</span>':'';
  return `<article class="project-card" style="--project-accent:${accent(p)}" data-project-index="${data.indexOf(p)}">
    <div class="card-cover" data-open-project="${esc(p.name)}" role="button" tabindex="0" aria-label="Открыть ${esc(p.name)}">
      ${hasCover?`<img src="${esc(coverUrl(p))}" alt="" loading="lazy">`:`<div class="cover-fallback"><span>${projectMark(p)}</span><i></i></div>`}
      <div class="cover-gradient"></div>
      <button class="fav-button ${favs.includes(p.name)?'active':''}" data-fav="${esc(p.name)}" aria-label="Избранное">${favs.includes(p.name)?'★':'☆'}</button>
      ${newMark}
    </div>
    <div class="card-body">
      <div class="card-status" data-status="${projectStatus(p)}"><span></span>${esc(p.category||'Проект')}</div>
      <h3>${esc(p.name)}</h3>
      <p>${esc(plain(r?.notes||p.description,120)||'Описание появится вместе с публикацией.')}</p>
      <div class="card-footer"><span>${r?esc(r.version):'Без релизов'}</span><span>${r?.date?esc(r.date):'Дата не указана'}</span></div>
    </div>
  </article>`;
}

function renderLibrary(){
  let list=data.map((p,i)=>({p,i})).filter(({p})=>
    !p.draft && (!onlyFav||favs.includes(p.name)) &&
    (filter==='Все проекты'||p.category===filter||(filter==='Архив'&&p.archived)) &&
    `${p.name} ${p.description||''} ${p.platforms||''} ${p.releases?.map(r=>r.author||'').join(' ')}`.toLowerCase().includes(($('librarySearch')?.value||'').toLowerCase())
  );
  const sort=$('librarySort')?.value||'default';
  if(sort==='name') list.sort((a,b)=>a.p.name.localeCompare(b.p.name));
  if(sort==='recent') list.sort((a,b)=>String(getLatest(b.p)?.date||'').localeCompare(String(getLatest(a.p)?.date||'')));
  $('libraryGrid').className=`project-grid library-grid view-${libraryView}`;
  $('libraryGrid').innerHTML=list.map(({p,i})=>projectCard(p,i)).join('')||`<div class="empty-state wide"><span>⌕</span><h3>Ничего не найдено</h3><p>Измените фильтр или поисковый запрос.</p></div>`;
}

function renderTeam(){
  const cards=team.map((t,i)=>{
    const works=data.filter(p=>p.releases?.some(r=>r.author===t.name));
    const publications=works.reduce((n,p)=>n+p.releases.filter(r=>r.author===t.name).length,0);
    return `<article class="developer-card" style="--developer-accent:${/^#[0-9a-f]{6}$/i.test(t.accent||'')?t.accent:'#8a78be'}" data-team-index="${i}" tabindex="0">
      ${safe(t.banner)?`<img loading="lazy" decoding="async" class="developer-banner" src="${esc(safe(t.banner))}" alt="">`:`<div class="developer-banner fallback"></div>`}
      <div class="developer-main"><div class="developer-avatar">${safe(t.avatar)?`<img src="${esc(safe(t.avatar))}" alt="">`:`<span>${esc(t.name.slice(0,2).toUpperCase())}</span>`}</div><div><h3>${esc(t.name)}</h3><span>${esc(t.role||'Разработчик')}</span></div></div>
      <p>${esc(t.bio||'Участник студии SLOPERS.')}</p>
      <div class="developer-stats"><div><strong>${works.length}</strong><span>Проектов</span></div><div><strong>${publications}</strong><span>Публикаций</span></div></div>
      ${safe(t.social)?`<a href="${esc(safe(t.social))}" target="_blank" rel="noopener noreferrer">Социальная ссылка <span>↗</span></a>`:''}
    </article>`;
  });
  const groups=[...new Set(team.map(t=>t.group||'Команда'))];const grouped=groups.map(g=>`<h3 class="team-group-title wide">${esc(g)}</h3>`+cards.filter((_,i)=>(team[i].group||'Команда')===g).join('')).join('');
  $('teamGrid').innerHTML=(typeof gh!=='undefined'&&gh?'<div class="team-manage wide"><button class="secondary-button" id="manageTeam">Управление командой</button></div>':'')+(grouped||`<div class="empty-state wide"><span>◎</span><h3>Команда пока не заполнена</h3><p>Профили добавляются в Studio.</p></div>`);
  $('manageTeam')?.addEventListener('click',()=>openStudio('team'));
  $('homeTeam').innerHTML=team.slice(0,4).map((t,i)=>`<button class="team-mini-card" data-team-index="${i}"><span class="mini-avatar">${safe(t.avatar)?`<img src="${esc(safe(t.avatar))}" alt="">`:esc(t.name.slice(0,2).toUpperCase())}</span><span><strong>${esc(t.name)}</strong><small>${esc(t.role||'Разработчик')}</small></span><b>›</b></button>`).join('')||'<p class="muted">Профили пока не добавлены.</p>';
}

function renderUpdates(){
  const rows=data.flatMap(p=>!p.draft&&p.releases?p.releases.map(r=>({p,r})):[]);
  rows.sort((a,b)=>String(b.r.date||'').localeCompare(String(a.r.date||'')));
  $('recentReleases').innerHTML=rows.slice(0,5).map(({p,r})=>`<button class="release-row" data-open-project="${esc(p.name)}"><span class="release-index">${esc(p.name.slice(0,2).toUpperCase())}</span><span><strong>${esc(p.name)}</strong><small>${esc(r.version||'Версия')} · ${esc(r.date||'Дата не указана')}</small></span><b>›</b></button>`).join('')||'<div class="empty-state inline"><span>↗</span><p>Релизы появятся после первой публикации сборки.</p></div>';
  $('updatesFeed').innerHTML=rows.map(({p,r})=>`<article class="update-row"><time>${esc(r.date||'Без даты')}</time><div><span class="update-dot"></span><h3>${esc(p.name)} <small>${esc(r.version||'')}</small></h3><p>${esc(r.notes||'Информация о сборке не указана.')}</p>${download(r)}</div></article>`).join('')||'<div class="empty-state wide"><span>↗</span><h3>Обновлений пока нет</h3><p>История будет собрана из реальных версий проектов.</p></div>';
}

function renderNavCounts(){
  const count=data.filter(p=>!p.draft&&!p.archived).length;
  document.querySelectorAll('[data-page="library"]').forEach(b=>{ b.setAttribute('aria-label',`Библиотека, ${count} проектов`) });
}

function showPage(name){
  document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===`page-${name}`));
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===name&&(name!=='library'||(b.dataset.category||'Все проекты')===filter)));
  $('sectionName').textContent=({home:'Главная',library:'Библиотека',team:'Команда',updates:'Обновления'})[name]||name;
  history.replaceState(null,'',location.pathname+'#'+name);
  if(name==='library') renderLibrary();
  document.querySelector('.sidebar')?.classList.remove('open');

}

function openProjectByName(name){
  const p=data.find(x=>x.name===name);
  if(p&&!p.draft) openProject(p);
}

function openProject(p){
  if(!p)return;
  const d=$('projectDialog'), r=getLatest(p), shots=String(p.shots||'').split('\n').map(safe).filter(Boolean);
  const related=data.filter(x=>x!==p&&!x.draft&&!x.archived&&(String(p.related||'').split('\n').map(v=>v.trim().toLowerCase()).includes(x.name.toLowerCase())||String(x.related||'').split('\n').map(v=>v.trim().toLowerCase()).includes(p.name.toLowerCase())));const similar=data.filter(x=>x!==p&&!x.draft&&!x.archived&&!related.includes(x)).slice(0,4);
  d.innerHTML=`<div class="project-page">
    <header class="project-hero" style="--project-accent:${accent(p)}">
      ${safe(p.banner||p.cover)?`<img src="${esc(safe(p.banner||p.cover))}" alt="">`:`<div class="project-art">${projectMark(p)}</div>`}
      <div class="project-hero-scrim"></div><button class="project-close" data-close aria-label="Закрыть">×</button>
      <div class="project-hero-content"><span class="status-pill" data-status="${projectStatus(p)}">${esc(p.category||'Проект')}</span><h1>${esc(p.name)}</h1><p>${esc(plain(p.description)||'Описание проекта не указано.')}</p><div class="project-hero-actions">${r?download(r):''}<button class="secondary-button" id="copyProjectLink">⧉ Ссылка</button></div></div>
    </header>
    <div class="project-layout">
      <div class="project-main">
        <section><span class="eyebrow">О проекте</span><h2>${esc(p.name)}</h2><div class="project-description">${projectDescription(p.description)}</div></section>
        ${videoEmbed(p.trailer)?`<section><h2>Трейлер</h2>${videoEmbed(p.trailer)}</section>`:''}
        ${shots.length?`<section><div class="section-heading compact"><div><span class="eyebrow">Media</span><h2>Галерея</h2></div></div><div class="gallery-grid">${shots.slice(0,60).map(u=>`<button class="gallery-shot" data-shot="${esc(u)}"><img loading="lazy" decoding="async" src="${esc(u)}" alt="Скриншот ${esc(p.name)}" loading="lazy"></button>`).join('')}</div></section>`:''}
        ${p.requirements||p.platforms||p.roadmap?`<section class="project-details">${p.platforms?`<article><span class="eyebrow">Платформы</span><h3>${esc(p.platforms)}</h3></article>`:''}${p.requirements?`<article><span class="eyebrow">Системные требования</span><p>${esc(p.requirements)}</p></article>`:''}${p.roadmap?`<article><span class="eyebrow">Разработка</span><p>${esc(p.roadmap)}</p></article>`:''}</section>`:''}
        ${p.releases?.length?`<section><span class="eyebrow">История</span><h2>Версии</h2>${typeof gh!=='undefined'&&gh?`<button class="secondary-button" data-quick-build>+ Выпустить обновление</button>`:''}<div class="version-timeline">${p.releases.map(x=>`<article><time>${esc(x.date||'Дата не указана')}</time><div><h3>${esc(x.version||'Без номера')} ${x.channel?' · '+esc(x.channel):''}</h3><small>${esc(x.author||'')}</small><p>${esc(x.notes||'Описание изменений не указано.')}</p><div class="version-actions">${Array.isArray(x.files)&&x.files.length?x.files.map(f=>`<div class="version-file"><span>${esc(f.name||'Файл')} · ${esc(f.kind||'')} ${esc(f.size||'')}</span>${download(f)}</div>`).join(''):download(x)}${typeof gh!=='undefined'&&gh?`<button class="secondary-button" data-edit-build="${p.releases.indexOf(x)}">Редактировать сборку</button>`:''}</div></div></article>`).join('')}</div></section>`:''}
      </div>
      <aside class="project-sidebar">
        <section><span class="eyebrow">Сборка</span><dl><div><dt>Последняя версия</dt><dd>${esc(r?.version||'Нет релиза')}</dd></div><div><dt>Обновление</dt><dd>${esc(r?.date||'Не указано')}</dd></div><div><dt>Платформы</dt><dd>${esc(p.platforms||'Не указано')}</dd></div><div><dt>Размер</dt><dd>${esc(r?.size||p.size||'Не указано')}</dd></div></dl></section>
        ${p.trailer||p.bugs?`<section><span class="eyebrow">Ссылки</span>${safe(p.trailer)?`<a href="${esc(safe(p.trailer))}" target="_blank" rel="noopener noreferrer">▶ Трейлер</a>`:''}${safe(p.bugs)?`<a href="${esc(safe(p.bugs))}" target="_blank" rel="noopener noreferrer">Сообщить о баге ↗</a>`:''}</section>`:''}
      </aside>
    </div>
    ${related.length?`<section class="similar-section"><h2>Связанные проекты</h2><div class="project-grid">${related.map(x=>projectCard(x)).join('')}</div></section>`:''}
    ${similar.length?`<section class="similar-section"><div class="section-heading compact"><div><span class="eyebrow">Ещё проекты</span><h2>Похожие проекты</h2></div></div><div class="project-grid">${similar.map(x=>projectCard(x)).join('')}</div></section>`:''}
  </div>`;
  d.getAnimations().forEach(a=>a.cancel());d.classList.remove('closing');if(!d.open)d.showModal();
  history[history.state?.project?'replaceState':'pushState']({project:true},'',location.pathname+`#game=${encodeURIComponent(p.name)}`);
  d.oncancel=e=>{e.preventDefault();closeProject()};d.querySelector('[data-close]').onclick=()=>closeProject();d.querySelector('#editCurrentProject')?.addEventListener('click',()=>{closeProject();openStudio('projects');document.getElementById('studioProjectSelect').value=String(data.indexOf(p));studioProjectForm()});
  d.querySelector('#copyProjectLink')?.addEventListener('click',()=>navigator.clipboard?.writeText(location.origin+location.pathname+`#game=${encodeURIComponent(p.name)}`).then(()=>toast('Ссылка скопирована','success')).catch(()=>toast('Не удалось скопировать','error')));
  d.querySelector('[data-quick-build]')?.addEventListener('click',()=>quickBuild(data.indexOf(p)));
  d.querySelectorAll('[data-edit-build]').forEach(b=>b.onclick=()=>{closeProject();openStudio('releases');document.getElementById('studioReleaseProject').value=String(data.indexOf(p));document.getElementById('studioReleaseForm').replaceChildren();studioReleaseForm();document.getElementById('studioReleaseSelect').value=b.dataset.editBuild;studioReleaseForm()});
  galleryFolders(d,p);
  d.querySelectorAll('[data-shot]').forEach(b=>b.onclick=()=>openLightbox(b.dataset.shot,shots));
}
function closeProject(){ const d=$('projectDialog');d.getAnimations().forEach(a=>a.cancel());d.classList.remove('closing');d.style.removeProperty('opacity');d.style.removeProperty('transform');d.querySelectorAll('.trailer').forEach(e=>e.remove());if(d.open)d.close(); if(history.state?.project){history.replaceState(null,'',location.href);history.back();}else clearProjectHash(); }
function clearProjectHash(){if(location.hash.startsWith('#game='))history.replaceState(null,'',location.pathname+'#'+(document.querySelector('.page.active')?.id.replace('page-','')||'library'));}
$('projectDialog').addEventListener('close',()=>{if(!$('projectDialog').open)clearProjectHash()});
function openLightbox(src,shots){
  const d=$('projectDialog'); let i=shots.indexOf(src);
  const el=document.createElement('dialog'); el.className='lightbox'; el.innerHTML=`<button class="project-close" data-close>×</button><img src="${esc(src)}" alt=""><div><button id="prevShot">←</button><span>${i+1}/${shots.length}</span><button id="nextShot">→</button></div>`; d.append(el); el.showModal();
  const render=()=>{el.querySelector('img').src=shots[i];el.querySelector('span').textContent=`${i+1}/${shots.length}`}; el.querySelector('[data-close]').onclick=()=>el.close(); el.querySelector('#prevShot').onclick=()=>{i=(i-1+shots.length)%shots.length;render()}; el.querySelector('#nextShot').onclick=()=>{i=(i+1)%shots.length;render()};
}

function openSearch(){
  const d=$('searchDialog');
  d.innerHTML=`<div class="dialog-shell"><div class="dialog-head"><div><span class="eyebrow">Быстрый поиск</span><h2>Найти в SLOPERS</h2></div><button data-close>×</button></div><label class="command-search"><span>⌕</span><input id="commandInput" placeholder="Проект, разработчик, версия…" autocomplete="off"></label><div id="commandResults"></div></div>`;
  d.getAnimations().forEach(a=>a.cancel());d.classList.remove('closing');if(!d.open)d.showModal(); const input=$('commandInput');
  const update=()=>{ const q=input.value.trim().toLowerCase(); const projects=data.filter(p=>!p.draft&&`${p.name} ${p.description||''} ${p.platforms||''} ${p.releases?.map(r=>r.version).join(' ')}`.toLowerCase().includes(q)).slice(0,12); $('commandResults').innerHTML=projects.map(p=>`<button class="command-result" data-result="${esc(p.name)}"><span>${projectMark(p)}</span><span><strong>${esc(p.name)}</strong><small>${esc(getLatest(p)?.version||p.category||'Проект')}</small></span><b>↗</b></button>`).join('')||'<div class="empty-state inline"><span>⌕</span><p>Совпадений не найдено.</p></div>'; d.querySelectorAll('[data-result]').forEach(b=>b.onclick=()=>{d.close();openProject(data.find(p=>p.name===b.dataset.result));}); };
  input.oninput=update; d.querySelector('[data-close]').onclick=()=>d.close(); update(); input.focus();
}

document.addEventListener('click',e=>{
  const page=e.target.closest('[data-page]'); if(page){if(page.dataset.category){filter=page.dataset.category;onlyFav=false;$('favoritesFilter').classList.remove('active');$('categoryFilter').value=filter;}else if(page.dataset.page==='library'){filter='Все проекты';onlyFav=false;$('favoritesFilter').classList.remove('active');$('categoryFilter').value=filter;}showPage(page.dataset.page);if(page.dataset.category){document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b===page));}} 
  const hero=e.target.closest('[data-hero-index]'); if(hero){ const publicData=data.filter(p=>!p.draft&&!p.archived); const featured=publicData.filter(p=>p.featured).slice(0,5); const list=(featured.length?featured:publicData).slice(0,5); $('hero').dataset.project=list[+hero.dataset.heroIndex]?.name||''; renderHero(); }
  const open=e.target.closest('[data-open-project]'); if(open) openProject(data.find(p=>p.name===open.dataset.openProject));
  const fav=e.target.closest('[data-fav]'); if(fav){e.stopPropagation();const name=fav.dataset.fav;favs=favs.includes(name)?favs.filter(x=>x!==name):[...favs,name];localStorage.setItem('slopers-favs',JSON.stringify(favs));renderAll();toast(favs.includes(name)?'Добавлено в избранное':'Удалено из избранного','success');}
  const teamCard=e.target.closest('[data-team-index]'); if(teamCard && e.target.tagName!=='A') openDeveloper(team.find((_,i)=>i===+teamCard.dataset.teamIndex));
});

function openDeveloper(t){
  if(!t)return;
  const works=data.filter(p=>p.releases?.some(r=>r.author===t.name));
  const publications=works.reduce((n,p)=>n+p.releases.filter(r=>r.author===t.name).length,0);
  const d=$('projectDialog');
  d.innerHTML=`<div class="developer-profile-page">
    <button class="project-close" data-close>×</button>${safe(t.banner)?`<img class="developer-profile-banner" src="${esc(safe(t.banner))}" alt="">`:`<div class="developer-profile-banner fallback"></div>`}
    <div class="developer-profile-head"><div class="developer-avatar large">${safe(t.avatar)?`<img src="${esc(safe(t.avatar))}" alt="">`:`<span>${esc(t.name.slice(0,2).toUpperCase())}</span>`}</div><div><span class="eyebrow">Профиль разработчика</span><h1>${esc(t.name)}</h1><p>${esc(t.role||'Разработчик')} · SLOPERS</p></div></div>
    <div class="developer-profile-body"><section><h2>О разработчике</h2><p>${esc(t.bio||'Информация не указана.')}</p>${safe(t.social)?`<a class="secondary-button" href="${esc(safe(t.social))}" target="_blank" rel="noopener noreferrer">Социальная ссылка ↗</a>`:''}</section><section><h2>Публикации</h2><div class="developer-stats"><div><strong>${works.length}</strong><span>Проектов</span></div><div><strong>${publications}</strong><span>Публикаций</span></div></div></section></div>
    ${works.length?`<section class="similar-section"><div class="section-heading compact"><div><span class="eyebrow">Витрина</span><h2>Проекты разработчика</h2></div></div><div class="project-grid">${works.map(p=>projectCard(p)).join('')}</div></section>`:''}
  </div>`;
  d.getAnimations().forEach(a=>a.cancel());d.classList.remove('closing');if(!d.open)d.showModal();d.oncancel=e=>{e.preventDefault();closeProject()};d.querySelector('[data-close]').onclick=()=>closeProject();
}



$('mobileMenu').onclick=()=>document.querySelector('.sidebar').classList.toggle('open');
$('quickSearch').onclick=openSearch;$('topSearch').onclick=openSearch;
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}if(e.key==='Escape'&&document.querySelector('.sidebar.open'))document.querySelector('.sidebar').classList.remove('open')});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.card-cover')){e.preventDefault();openProject(data.find(p=>p.name===e.target.dataset.openProject))}});
$('librarySearch').oninput=renderLibrary;$('categoryFilter').onchange=e=>{filter=e.target.value;showPage('library')};
$('librarySort').onchange=renderLibrary;$('favoritesFilter').onclick=()=>{onlyFav=!onlyFav;$('favoritesFilter').classList.toggle('active',onlyFav);renderLibrary()};
document.querySelectorAll('button[data-view]').forEach(b=>b.onclick=()=>{libraryView=b.dataset.view;document.querySelectorAll('button[data-view]').forEach(x=>x.classList.toggle('active',x===b));renderLibrary()});

async function init(){
  await loadPublicData();
  const hash=location.hash.slice(1);
  if(hash==='library'||hash==='team'||hash==='updates'||hash==='home') showPage(hash);
  else if(location.hash.startsWith('#game=')){let name;try{name=decodeURIComponent(location.hash.slice(6))}catch{} showPage('library');if(name)openProjectByName(name);}
  else showPage('home');
}
const publicReady=init();

function projectDescription(value){return String(value||'Описание проекта не указано.').split('\n').map(line=>{const t=esc(line).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');if(/^#{1,3} /.test(line))return '<h3>'+t.replace(/^#{1,3} /,'')+'</h3>';if(/^[-*] /.test(line))return '<p class="description-bullet">• '+t.slice(2)+'</p>';return line.trim()?'<p>'+t+'</p>':'<div class="description-space"></div>'}).join('')}

// Меню на телефоне закрывается нажатием мимо него
document.addEventListener('click',e=>{const s=document.querySelector('.sidebar.open');if(s&&!s.contains(e.target)&&!e.target.closest('#mobileMenu')){s.classList.remove('open');e.preventDefault();e.stopPropagation()}},true);

// Кнопка «Назад» закрывает проект, а не уводит с сайта
window.addEventListener('popstate',()=>{if($('projectDialog').open)closeProject();if(location.hash.startsWith('#game='))clearProjectHash()});

// Трейлер: YouTube, Rutube или прямая ссылка на MP4/WebM
function videoEmbed(value){
  const link=safe(value);if(!link)return '';
  const u=new URL(link),host=u.hostname.replace(/^(www|m)\./,'');
  if(/\.(mp4|webm)$/i.test(u.pathname))return `<video class="trailer" controls preload="metadata" playsinline><source src="${esc(link)}" type="video/${/webm$/i.test(u.pathname)?'webm':'mp4'}"></video>`;
  let src='',m;
  if(host==='youtu.be'||host==='youtube.com'){
    const id=host==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||(u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)||[])[1];
    if(/^[\w-]{11}$/.test(id||''))src='https://www.youtube-nocookie.com/embed/'+id;
  }else if(host==='rutube.ru'&&(m=u.pathname.match(/^\/video\/([a-f0-9]{32})/i)))src='https://rutube.ru/play/embed/'+m[1];
  return src?`<iframe class="trailer" src="${src}" title="Трейлер" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`:'';
}

// Папки галереи: строка «# Название» начинает папку, ниже идут ссылки
function galleryFolders(d,p){
  let folder='Скриншоты';const map=new Map();
  for(const line of String(p.shots||'').split('\n')){const t=line.trim();if(t.startsWith('#'))folder=t.slice(1).trim()||'Скриншоты';else if(safe(t))map.set(safe(t),folder);}
  const grid=d.querySelector('.gallery-grid'),names=[...new Set(map.values())];
  if(!grid||names.length<2)return;
  const bar=document.createElement('div');bar.className='folders';
  const shots=[...grid.querySelectorAll('[data-shot]')];
  for(const name of ['Всё',...names]){
    const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-pressed',name==='Всё');
    b.onclick=()=>{for(const x of bar.children)x.setAttribute('aria-pressed',x===b);for(const s of shots)s.hidden=name!=='Всё'&&map.get(s.dataset.shot)!==name;};
    bar.append(b);
  }
  grid.before(bar);
}
