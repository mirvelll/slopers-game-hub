'use strict';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function safe(s) {
  try { const url=new URL(s); return url.protocol==='https:' ? url.href : ''; } catch { return ''; }
}
function store(key,value) {
  try {
    if(value===undefined) return localStorage.getItem(key);
    if(value===null) localStorage.removeItem(key);
    else localStorage.setItem(key,value);
    return true;
  } catch { return value===undefined?null:false; }
}
function saved(key,fallback) {
  try {
    const result=JSON.parse(store('slopers-'+key));
    if(result && typeof result==='object' && Array.isArray(result)===Array.isArray(fallback))return result;
  } catch {}
  return fallback;
}
function save(key,value) {
  if(!store('slopers-'+key,JSON.stringify(value))&&!warned) {
    warned=true;
    toast('Браузер не разрешил сохранить настройки. Они действуют до перезагрузки.','error');
  }
}
function toast(message,tone='neutral'){
  const open=[...document.querySelectorAll('dialog[open]')];
  const current=document.activeElement?.closest('dialog[open]')||open.at(-1);
  let region=current?.querySelector(':scope > .dialog-toast-region');
  if(current&&!region){
    region=document.createElement('div');region.className='toast-region dialog-toast-region';
    region.setAttribute('aria-live','polite');current.append(region);
  }
  region=region||$('toastRegion');
  const el=document.createElement('div');el.className='toast '+tone;
  el.innerHTML=icon(tone==='success'?'check':'info',18)+'<span>'+esc(message)+'</span>';
  region.replaceChildren(el); setTimeout(()=>el.remove(),3200);
}
const pages={home:['Главная','home'],library:['Библиотека','grid'],updates:['Обновления','updates'],team:['Команда','users'],
             favorites:['Избранное','heart'],history:['Недавние','history'],downloads:['Загрузки','download']};
const colors=['#55ecc2','#a793ff','#ffad61','#7cc4ff','#ff93b9'];
const viewNames={grid:'Сетка',list:'Список',compact:'Компактно'};
const allCategories='Все проекты';
let data=[], team=[], warned=false, currentPage='home', feed='all';
let favs=saved('favs',[]), seen=saved('seen',{}), recent=saved('recent',[]), downloads=saved('downloads',[]);
let profile=saved('player',{}), libraryView=store('slopers-view')||'grid', homeView=store('slopers-home-view')||'grid';
let filter=allCategories, onlyFav=false, onlyAvailable=false, archiveOnly=false, slide=0;
let selectedProject=null;
const projects=()=>data.filter(p=>!p.draft&&!p.archived);
const publicProject=name=>data.find(p=>!p.draft&&p.name===name);
const favoriteProjects=()=>favs.map(publicProject).filter(Boolean).reverse();
const played=()=>recent.map(publicProject).filter(Boolean);
const clean=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/ё/g,'е').trim();
function validateCatalog(x){
  if(!Array.isArray(x)||x.length>500||!x.every(p=>p&&typeof p.name==='string'&&p.name.trim()&&Array.isArray(p.releases)
    &&p.releases.every(r=>r&&typeof r==='object'&&(!r.files||Array.isArray(r.files)&&r.files.every(f=>f&&typeof f==='object')))))
    throw Error('Неверный формат каталога');
  return x;
}
function validateTeam(x) {
  if(!Array.isArray(x)||!x.every(t=>t&&typeof t.name==='string'))throw Error('Неверный формат команды');
  return x;
}
async function fetchJSON(file) {
  const response=await fetch('./'+file,{cache:'no-store'});
  if(!response.ok)throw Error('HTTP '+response.status);
  return response.json();
}
async function loadPublicData(){
  try {
    if(location.protocol==='file:'){
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');script.src='offline-catalog.js';script.onload=resolve;script.onerror=reject;document.head.append(script);
      });
      data=validateCatalog(window.localCatalog.games);
      team=validateTeam(window.localCatalog.team);
    }else{
      const [games,members]=await Promise.allSettled([fetchJSON('games.json'),fetchJSON('team.json')]);
      if(games.status==='fulfilled')data=validateCatalog(games.value);
      if(members.status==='fulfilled')team=validateTeam(members.value);
      if([games,members].some(r=>r.status==='rejected'))throw Error('Ошибка загрузки');
    }
    $('loadError').hidden=true;
  } catch {
    const err=$('loadError');err.hidden=false;
    err.innerHTML='Не все данные удалось загрузить. <button class="text-button">Повторить</button>';
    err.querySelector('button').onclick=()=>loadPublicData().then(renderAll);
  }
  try {
    const c=saved('confirmed',{});
    const current=location.hostname.replace('.github.io','')+'/'+location.pathname.split('/').filter(Boolean)[0];
    if(c.repo&&Date.now()-c.at<600000&&clean(c.repo)===clean(current)){
      if(JSON.stringify(data)===JSON.stringify(c.games)&&JSON.stringify(team)===JSON.stringify(c.team))store('slopers-confirmed',null);
      else { data=validateCatalog(c.games);team=validateTeam(c.team); }
    }
    if(store('slopers-dirty')==='1'){
      const a=store('slopers-v1'),b=store('slopers-team');
      if(a)data=validateCatalog(JSON.parse(a));
      if(b)team=validateTeam(JSON.parse(b));
    }
  } catch {toast('Не удалось прочитать локальные правки. Проверьте данные в Studio.','error')}
}

const rawBase='https://raw.githubusercontent.com/mirvelll/slopers-game-hub/main/';
function bundled(url,folder,files){
  const prefix=rawBase+folder+'/';
  if(!url.startsWith(prefix))return '';
  const key=url.slice(prefix.length);
  return Object.hasOwn(files,key)?files[key]:'';
}
function imageURL(source){
  const url=safe(source);
  return bundled(url,'assets/studio',bundledImages)||url;
}
function coverUrl(p){return imageURL(p.cover)||imageURL(p.banner)}
function artwork(p,mode='card'){
  const cover=coverUrl(p),banner=imageURL(p.banner);
  const catalogAsset=cover.startsWith('./assets/games/');
  if(mode==='hero'){
    if(!banner&&cover.endsWith('/1ic67sg.webp'))return './assets/games/arena.webp';
    if(cover.endsWith('/gl1h998.webp')&&banner.endsWith('/w859vpw.webp'))return cover;
    if(cover.endsWith('/p5fzh0w.webp')||cover.endsWith('/4qdbj88.webp'))return cover;
    return banner||cover;
  }
  if(!catalogAsset)return cover;
  if(cover.endsWith('/4qdbj88.webp'))return './assets/games/e8dcnv3.webp';
  if(['/p5fzh0w.webp','/bkt1b5c.webp','/crx8dfs.webp'].some(id=>cover.endsWith(id)))return banner||cover;
  return cover;
}
function projectMark(p){return esc(p.name.trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase())}
function accent(p){return /^#[0-9a-f]{6}$/i.test(p.accent||'')?p.accent:'#51dec1'}
function picture(url,priority=false){
  return url?`<img src="${esc(url)}" alt="" ${priority?'fetchpriority="high"':'loading="lazy"'} decoding="async">`:'';
}
document.addEventListener('error',event=>{
  const el=event.target;
  if(el instanceof HTMLImageElement)el.hidden=true;
},true);
function thumb(p){return `<span aria-hidden="true" class="thumb" style="--project-accent:${accent(p)}">${projectMark(p)}${picture(coverUrl(p))}</span>`}
function platforms(p){return String(p.platforms||'').split(/[,;\n]/).map(s=>s.trim()).filter(Boolean)}
function platformIcon(value){return icon(({windows:'windows','minecraft java':'cube',roblox:'roblox'})[clean(value)]||'monitor',16)}
function platform(p){return platforms(p).length?`<span class="platform">${platformIcon(platforms(p)[0])}${esc(platforms(p).join(', '))}</span>`:''}
function status(p){
  const type=({'в разработке':'blue','pre-alpha':'purple','alpha':'amber','beta':'mint','релиз':'mint','закрытые':'red'})[clean(p.category)]||'gray';
  return `<span class="status ${type}">${esc(p.archived?'Архив':p.category||'Проект')}</span>`;
}
function formatDate(str,withYear=true) {
  if(!str)return 'Без даты';
  const d=new Date(str);
  if(Number.isNaN(d.getTime()))return String(str);
  return d.toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:withYear?'numeric':undefined,timeZone:'UTC'}).replace(' г.','');
}
function plain(s,max=150){
  const t=String(s||'').split('\n').filter(l=>!/^\s*(#{1,6}\s|---)/.test(l)).join(' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/(\*\*|__|`)/g,'').replace(/(^|\s)[-*>]\s+/g,'$1').replace(/\s+/g,' ').trim();
  return t.length>max?t.slice(0,max).replace(/\s+\S*$/,'')+'…':t;
}
function summary(p){
  if(p.summary)return plain(p.summary,140);
  const text=plain(p.description,450);
  if(!text||text==='a')return '';
  const lines=text.split(/(?<=[.!?])\s+/);
  let intro=lines[0];
  if(intro.length<48&&lines[1])intro+=' '+lines[1];
  return plain(intro,118);
}

// В исходном каталоге одна сборка Absolute Chaos содержит JAR другого мода.
// Сохранить запись для редактора, исключить только неверный файл на витрине.
function mislinked(p,url){
  if(safe(url)===rawBase+'builds/1798175689917-g8garbd-chaoslink-0.7.0.jar')return true;
  return clean(p.name)==='absolute chaos' && /\/\d+-[a-z0-9]+-chaoslink-0\.7\.0\.jar$/i.test(safe(url));
}
function filesFor(p,r){
  const list=Array.isArray(r?.files)?r.files.slice():[];
  if(safe(r?.url)&&!list.some(f=>f.url===r.url))list.unshift({url:r.url,size:r.size});
  return list.filter(f=>safe(f.url)&&!mislinked(p,f.url));
}
function releases(p){
  return (p.releases||[]).filter(r=>filesFor(p,r).length||![r,...(r.files||[])].some(f=>mislinked(p,f.url)));
}
function getLatest(p){return releases(p).find(r=>!r.secondary)||null}
function preferred(p){
  const r=getLatest(p);
  return (r&&filesFor(p,r).length?r:releases(p).find(item=>filesFor(p,item).length))||null;
}
function isNew(p){const r=getLatest(p);return !!r&&seen[p.name]!==r.version}
function releaseRows(){
  return projects().flatMap(p=>releases(p).map(r=>({p,r}))).sort((a,b)=>String(b.r.date||'').localeCompare(String(a.r.date||'')));
}
function filename(f){
  const name=f.name&&f.name!=='Сборка'?f.name:safe(f.url).split(/[?#]/)[0].split('/').at(-1).replace(/^\d{13}-[a-z0-9]+-/,'');
  try{return decodeURIComponent(name)||'Сборка'}catch{return name||'Сборка'}
}
function download(p,r,f=filesFor(p,r)[0],compact=false){
  if(!r||!f||!safe(f.url)||mislinked(p,f.url))return '';
  const url=safe(f.url), local=bundled(url,'builds',bundledDownloads);
  const label='Скачать '+p.name+' '+(r.version||'')+' · '+filename(f);
  return `<a class="download-link ${compact?'icon-button':'primary-button'}" href="${esc(local||url)}" ${local?'download="'+esc(filename(f))+'"':'target="_blank" rel="noopener noreferrer"'} data-dl="${data.indexOf(p)}" data-version="${p.releases.indexOf(r)}" data-file="${esc(url)}" title="${esc(label)}" aria-label="${esc(label)}">${icon('download',19)}${compact?'':'Скачать'}</a>`;
}
function rememberDownload(el){
  const p=data[+el.dataset.dl], r=p?.releases[+el.dataset.version];
  if(!r||!filesFor(p,r).some(f=>f.url===el.dataset.file))return;
  const record={project:p.name, version:r.version,url:el.dataset.file,at:Date.now()};
  downloads=[record,...downloads.filter(x=>x.url!==record.url)].slice(0,50);
  save('downloads',downloads);
  setTimeout(renderDownloads,200);
}
function empty(title,body='',glyph='game',action=''){
  return `<div class="empty-state">${icon(glyph,34)}<h3>${esc(title)}</h3>${body?'<p>'+esc(body)+'</p>':''}${action}</div>`;
}
function heart(p,extra=''){
  const active=favs.includes(p.name);
  const label=(active?'Убрать из избранного':'В избранное')+' · '+p.name;
  return `<button class="fav-button ${extra}" data-fav="${esc(p.name)}" aria-label="${esc(label)}" title="${esc(label)}" aria-pressed="${active}">${icon('heart',21)}</button>`;
}
function toggleFavorite(name){
  if(!publicProject(name))return;
  const remove=favs.includes(name);
  favs=remove?favs.filter(x=>x!==name):[...favs,name];
  save('favs',favs);
  document.querySelectorAll('[data-fav]').forEach(el=>{
    if(el.dataset.fav!==name)return;
    const text=(remove?'В избранное':'Убрать из избранного')+' · '+name;
    el.setAttribute('aria-pressed',String(!remove));el.title=text;el.setAttribute('aria-label',text);
  });
  renderPersonal();renderNav();renderUpdates();
  if(onlyFav)renderLibrary();
  toast(remove?'Удалено из избранного':'Добавлено в избранное','success');
}

function renderNav(){
  const nav=Object.entries(pages);
  const item=([page,[label,glyph]])=>{
    const count=page==='favorites'?favoriteProjects().length:page==='updates'?projects().filter(isNew).length:0;
    return `<button class="nav-item" data-page="${page}">${icon(glyph,21)}${label}${count?`<small>${count}</small>`:''}</button>`;
  };
  $('navigation').innerHTML=nav.slice(0,4).map(item).join('')+'<div class="nav-heading">Личное</div>'+nav.slice(4).map(item).join('');
  $('navigation').insertAdjacentHTML('beforeend',`<button class="nav-item mobile-random" id="randomMobile">${icon('dice',21)}Случайный проект</button>`);
  $('randomMobile').onclick=()=>{setMenu(false);$('random').click()};
  $('mobileTabs').innerHTML=['home','library','favorites','updates'].map(page=>item([page,pages[page]])).join('');
  const unread=projects().filter(isNew).length;
  $('bell').classList.toggle('unread',!!unread);
  $('bell').setAttribute('aria-label','Уведомления'+(unread?', новых '+unread:''));
  $('player').innerHTML=robot(colors[profile.color]||colors[0]);
  $('player').title=profile.nick||'Мой профиль';
  selectNav();
}
function selectNav(){
  document.querySelectorAll('.nav-item[data-page]').forEach(el=>{
    if(el.dataset.page===currentPage)el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
  });
}
function heroProjects(){
  const list=projects();
  return [...list.filter(p=>p.featured),...list.filter(p=>!p.featured)].slice(0,6);
}
function renderHero(){
  const list=heroProjects(), h=$('hero');
  if(!list.length){h.innerHTML=empty('Пока нет проектов');return}
  slide=(slide+list.length)%list.length;
  const p=list[slide], art=artwork(p,'hero');
  const key=art.split('/').pop();
  const kind=['p5fzh0w.webp','4qdbj88.webp'].includes(key)?'square':key==='arena.webp'?'arena':'wide';
  const label=p.featured?'Выбор студии':'На витрине';
  const name=p.name.trim().split(/\s+/), largeTitle=name.length>1&&p.name.length>=12;
  const split=name.length===3&&name[0].length<5?2:1;
  const title=largeTitle?esc(name.slice(0,split).join(' '))+'<br>'+esc(name.slice(split).join(' ')):esc(p.name);

  h.dataset.project=p.name;
  h.innerHTML=`<div class="hero-scene ${kind}" aria-live="polite" style="--project-accent:${accent(p)}">
    ${art?picture(art,true):'<div class="hero-fallback">'+projectMark(p)+'</div>'}
    <div class="hero-tint"></div>
    <div class="hero-content">
      <div class="hero-kicker">${icon('star',16)} ${label}</div>
      <h1 class="${p.name.length>19?'small-title':''}">${title}</h1>
      <div class="hero-meta">${platform(p)}${status(p)}</div>
      <div class="hero-actions"><button class="primary-button" data-open-project="${esc(p.name)}">${icon('game',23)} Подробнее</button>${heart(p,'hero-heart')}</div>
    </div>
  </div>
  ${list.length>1?`<div class="pager">${list.map((v,i)=>`<button data-slide="${i}" aria-label="Показать ${esc(v.name)}" aria-pressed="${i===slide}"></button>`).join('')}</div>
  <div class="slide-controls"><button data-step="-1" aria-label="Предыдущий проект">${icon('prev',21)}</button><button data-step="1" aria-label="Следующий проект">${icon('next',21)}</button></div>`:''}`;
}
function moveHero(i,restore){
  slide=i;renderHero();if(restore)$('hero').querySelector(restore)?.focus({preventScroll:true});
}
function projectCard(p){
  const r=preferred(p), img=artwork(p), name=esc(p.name);
  const title=r?`<span class="build-tag">v${esc(r.version)}</span>`:'';
  return `<article class="project-card" data-project-index="${data.indexOf(p)}" style="--project-accent:${accent(p)}">
    <div class="card-cover" aria-hidden="true"><span>${projectMark(p)}</span>${picture(img)}</div>
    ${heart(p,'card-heart')}
    <div class="card-body">
      <h3><button data-open-project="${name}" aria-label="Открыть ${name}">${name}</button></h3>
      <div class="card-meta">${platform(p)}${status(p)}${title}</div>
      <p>${esc(summary(p))}</p>
    </div>
    ${r?download(p,r,undefined,true):''}
  </article>`;
}
function populateFilters(){
  const allPlatforms=[...new Set(projects().flatMap(platforms))].sort((a,b)=>a.localeCompare(b));
  function options(el,values,label,value=''){
    const prev=el.value;el.replaceChildren(new Option(label,value),...values.map(v=>new Option(v,v)));
    if(values.includes(prev))el.value=prev;
  }
  options($('homePlatform'),allPlatforms,'Все платформы');
  options($('platformFilter'),[...new Set(data.filter(p=>!p.draft).flatMap(platforms))],'Все платформы');
  options($('categoryFilter'),[...new Set(data.filter(p=>!p.draft&&!!p.archived===archiveOnly).map(p=>p.category).filter(Boolean))],'Все стадии',allCategories);
  filter=$('categoryFilter').value;
}
function setGrid(id,items,view,message,action){
  const grid=$(id);
  grid.className='project-grid view-'+(Object.hasOwn(viewNames,view)?view:'grid');
  grid.innerHTML=items.map(p=>projectCard(p)).join('')||empty(message,'','search',action);
}
function viewSwitch(section,view){
  document.querySelectorAll(`[data-switch="${section}"] button`).forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.view===view));
}
function renderFeatured(){
  const selected=$('homePlatform').value;
  const list=projects().filter(p=>!selected||platforms(p).includes(selected));
  // Place available builds together at the top, preserving editorial order per group.
  list.sort((a,b)=>Number(!!preferred(b))-Number(!!preferred(a)));
  $('homeCount').textContent=list.length;
  viewSwitch('home',homeView);
  setGrid('featuredGrid',list,homeView,'Проекты появятся здесь');
}
function searchable(p){
  return clean([p.name,p.platforms,p.category,p.description,p.summary,
    ...releases(p).flatMap(r=>[r.author,r.version,'v'+r.version,r.notes,r.channel])].join(' '));
}
function matches(p,query){const value=searchable(p);return clean(query).split(/\s+/).every(word=>value.includes(word))}
function renderLibrary(){
  const q=$('librarySearch').value, plat=$('platformFilter').value, sort=$('librarySort').value;
  const list=data.filter(p=>!p.draft&&!!p.archived===archiveOnly&&(!onlyFav||favs.includes(p.name))&&(!onlyAvailable||preferred(p))&&
    (!plat||platforms(p).includes(plat))&&(filter===allCategories||filter===p.category)&&matches(p,q));
  if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
  if(sort==='recent')list.sort((a,b)=>String(getLatest(b)?.date||'').localeCompare(String(getLatest(a)?.date||'')));
  $('libraryCount').textContent='Найдено '+list.length;
  for(const [id,flag] of [['favoritesFilter',onlyFav],['availableFilter',onlyAvailable],['archiveFilter',archiveOnly]])$(id).setAttribute('aria-pressed',flag);
  $('resetFilters').hidden=!(q||plat||onlyFav||onlyAvailable||archiveOnly||filter!==allCategories||sort!=='default');
  viewSwitch('library',libraryView);
  setGrid('libraryGrid',list,libraryView,'Ничего не найдено','<button class="secondary-button" data-reset>Сбросить фильтры</button>');
}
function resetLibrary(){
  filter=allCategories;onlyFav=onlyAvailable=archiveOnly=false;
  $('categoryFilter').value=filter;
  $('platformFilter').value=$('librarySearch').value='';
  $('librarySort').value='default';populateFilters();renderLibrary();
}
function renderPersonal(){
  const browse='<button class="primary-button" data-page="library">В библиотеку</button>';
  setGrid('favoriteGrid',favoriteProjects(),libraryView,'Здесь появятся проекты, отмеченные сердцем',browse);
  setGrid('historyGrid',played(),libraryView,'Вы ещё не открывали проекты',browse);
  $('clearHistory').hidden=!played().length;
  document.querySelector('[data-favorite-updates]').hidden=!favoriteProjects().length;
}
function row(p,subtitle,end=''){
  return `<button class="small-row" data-open-project="${esc(p.name)}">${thumb(p)}<span><strong>${esc(p.name)}</strong><small>${esc(subtitle)}</small></span>${end||icon('next',18)}</button>`;
}
function renderDownloads(){
  const records=downloads.flatMap(x=>{
    const p=publicProject(x?.project);
    if(!p)return [];
    const r=releases(p).find(v=>v.version===x.version),f=filesFor(p,r).find(v=>v.url===x.url);
    if(!r||!f)return [];
    const last=preferred(p),notice=last&&last!==r&&p.releases.indexOf(last)<p.releases.indexOf(r);
    return [`<article class="build-row">
      ${row(p,(r.version||'')+' · '+filename(f))}
      <div class="row-detail">${notice?`<button class="text-button" data-open-project="${esc(p.name)}">Доступна v${esc(last.version)}</button>`:esc(formatDate(x.at))}</div>
      ${download(p,r,f)}</article>`];
  });
  $('clearDownloads').hidden=!records.length;
  $('downloadsList').innerHTML=records.length?
    '<p class="muted">Здесь сохраняются ссылки на запрошенные файлы. Статус скачивания можно проверить в браузере.</p>'+records.join(''):
    empty('История загрузок пуста','Ссылки на сборки сохранятся здесь после нажатия «Скачать».','download','<button class="primary-button" data-available>Посмотреть сборки</button>');
}
function renderUpdates(){
  const all=releaseRows(),rows=all.filter(({p,r})=>feed==='new'?(isNew(p)&&r===getLatest(p)):feed==='favorites'?favs.includes(p.name):true);
  $('recentReleases').innerHTML=all.slice(0,4).map(({p,r})=>row(p,'v'+r.version,`<time>${esc(formatDate(r.date,false))}</time>`)).join('')||empty('Пока нет обновлений');
  $('markAll').hidden=!projects().some(isNew);
  document.querySelectorAll('[data-feed]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.feed===feed));
  let day=null;
  $('updatesFeed').innerHTML=rows.map(({p,r})=>{
    const date=formatDate(r.date), heading=day!==date?`<h2 class="day">${esc(date)}</h2>`:'';
    day=date;
    const unread=isNew(p)&&r===getLatest(p),f=filesFor(p,r)[0];
    return `${heading}<article class="build-row">
      ${row(p,['v'+r.version,r.channel,r.author].filter(Boolean).join(' · '))}
      <div class="row-detail">${unread?'<span class="new">Новое</span>':''}${esc(f?.size||r.size||'')}</div>
      ${download(p,r)}
      ${r.notes?`<p>${esc(r.notes)}</p>`:''}
    </article>`;
  }).join('')||empty(feed==='new'?'Вы прочитали все обновления':'Здесь пока нет обновлений','','updates');
}
function markRead(){
  for(const p of projects())if(getLatest(p))seen[p.name]=getLatest(p).version;
  save('seen',seen);renderUpdates();renderNav();
}
function avatar(t){return `<span aria-hidden="true" class="avatar" style="--project-accent:${accent(t)}">${projectMark(t)}${location.protocol==='file:'&&!imageURL(t.avatar).startsWith('.')?'':picture(imageURL(t.avatar))}</span>`}
function works(t){return projects().filter(p=>releases(p).some(r=>r.author===t.name))}
function member(t){return `${avatar(t)}<span><strong>${esc(t.name)}</strong><small>${esc(t.role||'Разработчик')}</small></span>`}
function renderTeam(){
  $('homeTeam').innerHTML=team.slice(0,4).map((t,i)=>`<button class="small-row" data-team-index="${i}">${member(t)}${icon('next',18)}</button>`).join('')||empty('Нет участников');
  const grouped=[...new Set(team.map(t=>t.group||'Разработка'))];
  $('teamGrid').innerHTML=(typeof gh!=='undefined'&&gh?'<button class="secondary-button" id="manageTeam">Управление командой</button>':'')+
    (grouped.map(g=>`<h2 class="day">${esc(g)}</h2><div class="people">${team.filter(t=>(t.group||'Разработка')===g).map(t=>`<button class="member-card" data-team-index="${team.indexOf(t)}">
       <span class="member-banner" style="--project-accent:${accent(t)}">${picture(imageURL(t.banner))}</span>
       <span class="person">${member(t)}${icon('next')}</span></button>`).join('')}</div>`).join('')||empty('Нет участников'));
  $('manageTeam')?.addEventListener('click',()=>openStudio('team'));
}
function renderAll(){
  populateFilters();renderHero();renderFeatured();renderLibrary();renderTeam();renderPersonal();renderDownloads();renderUpdates();renderNav();
  $('random').disabled=!projects().length;
}
function projectDescription(value){return String(value||'Описание проекта не указано.').split('\n').map(line=>{const t=esc(line).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');if(/^#{1,3} /.test(line))return '<h3>'+t.replace(/^#{1,3} /,'')+'</h3>';if(/^[-*] /.test(line))return '<p class="description-bullet">• '+t.slice(2)+'</p>';return line.trim()?'<p>'+t+'</p>':'<div class="description-space"></div>'}).join('')}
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

function releaseBlock(p,r){
  const files=filesFor(p,r);
  return `<article class="version">
    <div class="version-head"><h3>v${esc(r.version||'—')} ${esc(r.channel||'')}</h3><small>${esc([r.author,formatDate(r.date)].filter(Boolean).join(' · '))}</small></div>
    ${r.notes?`<p>${esc(r.notes)}</p>`:''}
    ${files.map(f=>`<div class="version-file"><span>${esc(filename(f))}<small>${esc([f.kind,f.size||r.size].filter(Boolean).join(' · '))}</small></span>${download(p,r,f)}</div>`).join('')}
    ${gh?`<button class="text-button" data-edit-build="${p.releases.indexOf(r)}">Изменить сборку</button>`:''}
  </article>`;
}
function detailDialog(html,hash,title,route=true){
  const d=$('projectDialog');
  if(route){
    const url=location.pathname+location.search+'#'+hash;
    if(!d.open)history.pushState({overlay:true,base:currentPage},'',url);
    else history.replaceState(history.state,'',url);
  }
  d.innerHTML=`<button class="project-close" aria-label="Закрыть" data-close>${icon('close')}</button>`+html;
  d.oncancel=e=>{e.preventDefault();closeProject()};
  d.querySelector('[data-close]').onclick=closeProject;
  if(!d.open)d.showModal();
  d.scrollTop=0;
  d.querySelector('[data-close]').focus({preventScroll:true});
  document.title=title+' · SLOPERS';
}
function openProject(p,route=true){
  if(!p||p.draft)return;
  selectedProject=p;
  if(getLatest(p)){seen[p.name]=getLatest(p).version;save('seen',seen)}
  recent=[p.name,...recent.filter(name=>name!==p.name)].slice(0,24);save('recent',recent);
  const linked=(a,b)=>String(a.related||'').split('\n').some(s=>clean(s)===clean(b.name));
  const related=projects().filter(x=>x!==p&&(linked(x,p)||linked(p,x)));
  const similar=projects().filter(x=>x!==p&&!related.includes(x)).sort((a,b)=>Number(b.platforms===p.platforms)-Number(a.platforms===p.platforms)).slice(0,3);
  const r=preferred(p),shots=String(p.shots||'').split('\n').map(safe).filter(Boolean).slice(0,60);
  const art=artwork(p,'hero');
  const description=p.description&&p.description!=='a'?p.description:p.summary;
  const cards=(name,list)=>list.length?`<section class="similar-section"><h2>${name}</h2><div class="project-grid">${list.map(projectCard).join('')}</div></section>`:'';
  const square=art.endsWith('/4qdbj88.webp')||art.endsWith('/p5fzh0w.webp');
  detailDialog(`<header class="project-hero ${square?'square':''}" style="--project-accent:${accent(p)}">
    ${picture(art,true)}<div class="hero-tint"></div>
    <div class="project-intro">
      <div class="hero-meta">${platform(p)}${status(p)}</div>
      <h1 id="detailTitle">${esc(p.name)}</h1>
      <div class="detail-actions">${download(p,r)}${heart(p,'hero-heart')}
        <button id="copyProjectLink" class="secondary-button" aria-label="Скопировать ссылку">${icon('link')}<span>Ссылка</span></button>
        ${gh?'<button class="secondary-button" data-edit-project>Править</button>':''}
      </div>
    </div></header>
    <div class="project-padding">
      <div class="project-layout">
        <div class="project-main">
          ${description?`<section><h2>О проекте</h2><div class="project-description">${projectDescription(description)}</div></section>`:''}
          ${videoEmbed(p.trailer)?`<section><h2>Трейлер</h2>${videoEmbed(p.trailer)}</section>`:''}
          ${shots.length?`<section><h2>Галерея <span class="count">${shots.length}</span></h2>
          <div class="gallery-grid">${shots.map((u,i)=>`<button class="gallery-shot" data-shot="${esc(u)}" aria-label="Скриншот ${i+1}">${picture(imageURL(u))}</button>`).join('')}</div></section>`:''}
          ${releases(p).length||gh?`<section id="versions"><h2>Сборки и версии</h2>${gh?'<button class="secondary-button" data-quick-build>Выпустить обновление</button>':''}
          ${releases(p).map(item=>releaseBlock(p,item)).join('')}</section>`:''}
        </div>
        <aside class="project-side"><section>
          <h2>Информация</h2>
          ${[['Платформа',p.platforms],['Статус',p.archived?'Архив':p.category],['Версия',r?.version],['Дата',r?.date?formatDate(r.date):''],['Размер',r?.size]].filter(x=>x[1]).map(([key,val])=>`<div><span>${key}</span><strong>${esc(val)}</strong></div>`).join('')}
          ${r?'<button class="text-button" data-versions>К списку версий</button>':'<p class="muted">Сборок для скачивания пока нет.</p>'}
        </section>
        ${[['Требования',p.requirements],['Планы разработки',p.roadmap]].filter(x=>x[1]).map(([label,text])=>`<section><h2>${label}</h2><p>${esc(text)}</p></section>`).join('')}
        ${[[safe(p.trailer),'Открыть трейлер'],[safe(p.bugs),'Сообщить об ошибке']].filter(x=>x[0]).map(([url,label])=>`<a class="secondary-button" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`).join('')}
        </aside>
      </div>${cards('Связанные проекты',related)}${cards('Похожие проекты',similar)}
    </div>`,'game='+encodeURIComponent(p.name),p.name,route);
  const d=$('projectDialog');
  $('copyProjectLink').onclick=()=>copyProject(p);
  d.querySelector('[data-versions]')?.addEventListener('click',()=>$('versions').scrollIntoView({block:'start'}));
  d.querySelector('[data-edit-project]')?.addEventListener('click',()=>editProject(p));
  d.querySelector('[data-quick-build]')?.addEventListener('click',()=>quickBuild(data.indexOf(p)));
  d.querySelectorAll('[data-edit-build]').forEach(btn=>btn.onclick=()=>{
    closeProject();openStudio('releases');$('studioReleaseProject').value=data.indexOf(p);$('studioReleaseForm').replaceChildren();
    studioReleaseForm();$('studioReleaseSelect').value=btn.dataset.editBuild;studioReleaseForm();
  });
  galleryFolders(d,p);
  d.querySelectorAll('[data-shot]').forEach(btn=>btn.onclick=()=>openLightbox(btn.dataset.shot,[...d.querySelectorAll('[data-shot]:not([hidden])')].map(b=>b.dataset.shot)));
  renderPersonal();renderNav();renderUpdates();
}
function editProject(p){
  if(!gh||!p)return;
  closeProject();openStudio('projects');$('studioProjectSelect').value=data.indexOf(p);studioProjectForm();
}
async function copyProject(p){
  const url=new URL(location.href);url.hash='game='+encodeURIComponent(p.name);
  try {
    await navigator.clipboard.writeText(url.href);
    toast('Ссылка скопирована','success');
  }catch {prompt('Скопируйте ссылку на проект',url.href)}
}
function openDeveloper(t,route=true){
  if(!t)return;
  selectedProject=null;
  const items=works(t);
  const count=items.reduce((n,p)=>n+releases(p).filter(r=>r.author===t.name).length,0);
  detailDialog(`<div class="profile-banner" style="--project-accent:${accent(t)}">${picture(imageURL(t.banner),true)}</div>
    <div class="project-padding"><div class="person profile-person">${avatar(t)}<div><h1 id="detailTitle">${esc(t.name)}</h1><span>${esc(t.role||'Разработчик')} · SLOPERS</span></div></div>
      ${t.bio?`<p>${esc(t.bio)}</p>`:''}
      <div class="profile-links">
        ${safe(t.social)?`<a class="secondary-button" href="${esc(safe(t.social))}" target="_blank" rel="noopener noreferrer">Соцсеть</a>`:''}
        ${t.githubLogin?`<a class="secondary-button" href="https://github.com/${esc(encodeURIComponent(t.githubLogin))}" target="_blank" rel="noopener noreferrer">GitHub</a>`:''}
      </div>
      ${items.length?`<h2>Проекты <span class="count">${items.length}</span></h2><p class="muted">Опубликовано сборок · ${count}</p>
        <div class="project-grid">${items.map(projectCard).join('')}</div>`:''}
    </div>`,'member='+encodeURIComponent(t.name),t.name,route);
}
function dismissDetail(){
  const d=$('projectDialog');
  d.querySelector('.lightbox[open]')?.close();
  if(d.open)d.close();
  d.replaceChildren();
  selectedProject=null;
  document.title=pages[currentPage][0]+' · SLOPERS';
}
function closeProject(){
  const d=$('projectDialog');
  if(!d.open)return;
  dismissDetail();
  if(history.state?.overlay)history.back();
  else history.replaceState(null,'','#'+currentPage);
}
function swipe(node,onChange){
  let start;
  node.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  node.addEventListener('touchend',e=>{
    if(!start)return;
    const touch=e.changedTouches[0],dx=touch.clientX-start.clientX,dy=touch.clientY-start.clientY;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.7)onChange(dx>0?-1:1);
    start=null;
  },{passive:true});
}
function openLightbox(url,shots){
  let i=shots.indexOf(url);
  const d=document.createElement('dialog');d.className='lightbox';d.setAttribute('aria-label','Скриншоты');
  d.innerHTML=`<button class="project-close" aria-label="Закрыть">${icon('close')}</button><img alt="">
    <div><button class="icon-button" id="prevShot" aria-label="Предыдущий снимок">${icon('prev')}</button><span aria-live="polite"></span>
    <button class="icon-button" id="nextShot" aria-label="Следующий снимок">${icon('next')}</button></div>`;
  $('projectDialog').append(d);
  const step=n=>{
    i=(i+n+shots.length)%shots.length;
    const img=d.querySelector('img');img.hidden=false;img.src=imageURL(shots[i]);img.alt='Скриншот '+(i+1);
    d.querySelector('span').textContent=`${i+1} / ${shots.length}`;
  };
  d.querySelector('.project-close').onclick=()=>d.close();
  $('prevShot').onclick=()=>step(-1);$('nextShot').onclick=()=>step(1);
  if(shots.length<2)d.querySelector('div').hidden=true;
  d.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}};
  swipe(d,step);step(0);d.showModal();
}
function showPage(name,route=true){
  if(!Object.hasOwn(pages,name))name='home';
  currentPage=name;
  $('panel').close();$('searchDialog').close();
  if($('projectDialog').open)dismissDetail();
  document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+name));
  document.title=pages[name][0]+' · SLOPERS';
  if(route&&location.hash!=='#'+name)history.pushState(null,'','#'+name);
  if(name==='library'){populateFilters();renderLibrary()}
  if(name==='updates')renderUpdates();
  selectNav();setMenu(false);
  if(route)window.scrollTo(0,0);
}
function followRoute(){
  const hash=location.hash.slice(1);
  let key;
  try {key=decodeURIComponent(hash.slice(hash.indexOf('=')+1))}catch{}
  const base=history.state?.base||'home';
  if(hash.startsWith('game=')||hash.startsWith('member=')){
    showPage(base,false);
    if(hash.startsWith('game=')&&publicProject(key)){openProject(publicProject(key),false);return}
    const t=team.find(x=>x.name===key);
    if(hash.startsWith('member=')&&t){openDeveloper(t,false);return}
    toast('Ссылка больше не доступна');
    history.replaceState(null,'','#home');
  }
  if(hash==='main')return;
  showPage(hash,false);
}

function panel(title,body){
  const d=$('panel');
  d.innerHTML=`<div class="dialog-shell"><div class="dialog-head"><h2 id="panelTitle">${esc(title)}</h2><button data-close aria-label="Закрыть">${icon('close')}</button></div>${body}</div>`;
  d.querySelector('[data-close]').onclick=()=>d.close();
  if(!d.open)d.showModal();
  return d;
}
function openNotifications(){
  const fresh=releaseRows().filter(({p,r})=>isNew(p)&&getLatest(p)===r);
  const d=panel('Уведомления',`<div class="row-list">${fresh.map(({p,r})=>row(p,`v${r.version} · ${formatDate(r.date)}`)).join('')||empty('Вы всё прочитали','','bell')}</div>
    <div class="panel-actions"><button class="secondary-button" data-page="updates">Все обновления</button>
      ${fresh.length?'<button class="primary-button" id="readAll">Прочитать всё</button>':''}</div>`);
  if($('readAll'))$('readAll').onclick=()=>{markRead();d.close();toast('Все обновления прочитаны','success')};
}
function openPlayer(){
  let color=profile.color||0;
  const d=panel(profile.nick||'Мой профиль',`<form id="playerForm">
    <span class="form-label">Аватар</span>
    <div class="robots">${colors.map((c,i)=>`<button type="button" data-robot="${i}" aria-label="Робот ${i+1}" aria-pressed="${color===i}">${robot(c)}</button>`).join('')}</div>
    <label>Имя игрока<input name="nick" type="text" maxlength="32" autocomplete="nickname" placeholder="Игрок" value="${esc(profile.nick||'')}"></label>
    <div class="profile-stats"><button type="button" data-page="favorites"><b>${favoriteProjects().length}</b>В избранном</button>
    <button type="button" data-page="history"><b>${played().length}</b>Недавние</button></div>
    <p class="muted">Профиль, избранное и история хранятся в этом браузере.</p>
    <div class="panel-actions"><button type="button" class="secondary-button" id="playerAppearance">Оформление</button><button class="primary-button">Сохранить</button></div></form>`);
  const pick=d.querySelectorAll('[data-robot]');
  pick.forEach(b=>b.onclick=()=>{color=Number(b.dataset.robot);pick.forEach(el=>el.setAttribute('aria-pressed',el===b))});
  $('playerForm').onsubmit=e=>{
    e.preventDefault();profile={color,nick:e.target.elements.nick.value.trim()};save('player',profile);renderNav();
    d.close();toast('Профиль сохранён','success');
  };
  $('playerAppearance').onclick=()=>{d.close();openAppearance()};
}
function openSearch(){
  if(document.querySelector('dialog[open]'))return;
  setMenu(false);
  const d=$('searchDialog');
  d.innerHTML=`<div class="dialog-shell"><div class="dialog-head"><h2>Быстрый поиск</h2><button data-close aria-label="Закрыть">${icon('close')}</button></div>
  <label class="search-field">${icon('search')}<input id="commandInput" type="search" placeholder="Проект, версия, платформа, автор…" autocomplete="off" aria-label="Поиск" aria-controls="commandResults" autofocus></label>
  <div id="commandResults"></div></div>`;
  const input=$('commandInput'),out=$('commandResults');
  let index=0;
  function move(n,scroll=false){
    const buttons=[...out.querySelectorAll('button')];
    if(!buttons.length)return;
    index=(index+n+buttons.length)%buttons.length;
    buttons.forEach((b,i)=>b.classList.toggle('highlight',i===index));
    if(scroll)buttons[index].scrollIntoView({block:'nearest'});
  }
  function search(){
    const q=clean(input.value);
    const members=team.filter(t=>q&&clean([t.name,t.githubLogin,t.role,t.group].join(' ')).includes(q));
    const results=data.filter(p=>!p.draft&&matches(p,q)).sort((a,b)=>Number(clean(b.name).startsWith(q))-Number(clean(a.name).startsWith(q))||Number(!!a.archived)-Number(!!b.archived));
    const list=!q?[...new Set([...played(),...results])]:results;
    out.innerHTML=(members.length?'<h3>Команда</h3>'+members.slice(0,4).map(t=>`<button class="small-row" data-team-index="${team.indexOf(t)}">${member(t)}${icon('next')}</button>`).join(''):'')+
      (list.length?`<h3>${!q&&played().length?'Недавние и другие проекты':'Проекты'}</h3>`+list.slice(0,24).map(p=>row(p,[p.archived?'Архив':p.platforms,getLatest(p)?.version].filter(Boolean).join(' · '))).join(''):'')
      ||empty('Совпадений нет','Попробуйте другой запрос','search');
    index=0;move(0);out.scrollTop=0;
  }
  input.oninput=search;
  input.onkeydown=e=>{
    if(['ArrowDown','ArrowUp','Enter'].includes(e.key))e.preventDefault();
    if(e.key==='ArrowDown')move(1,true);
    if(e.key==='ArrowUp')move(-1,true);
    if(e.key==='Enter')out.querySelector('.highlight')?.click();
  };
  d.querySelector('[data-close]').onclick=()=>d.close();
  search();d.showModal();input.focus();
}
const smallScreen=matchMedia('(max-width: 900px)');
function setMenu(state){
  const on=state&&smallScreen.matches, side=$('sidebar');
  side.classList.toggle('open',on);side.inert=smallScreen.matches&&!on;
  $('mobileMenu').setAttribute('aria-expanded',on);
  document.querySelector('.shade').hidden=!on;
  $('main').inert=$('mobileTabs').inert=on;
  document.body.classList.toggle('menu-open',on);
  if(on)$('menuClose').focus();
}
function setup(){
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon,21));
  document.querySelectorAll('.brand').forEach(el=>el.innerHTML=logo+'<strong>SLOPERS</strong>');
  document.querySelectorAll('[data-switch]').forEach(w=>{
    w.innerHTML=Object.keys(viewNames).filter(v=>v!=='compact'||w.dataset.switch!=='home')
      .map(v=>`<button data-view="${v}" title="${viewNames[v]}" aria-label="${viewNames[v]}">${icon(v,19)}</button>`).join('');
    w.onclick=e=>{
      const choice=e.target.closest('[data-view]')?.dataset.view;
      if(!choice)return;
      if(w.dataset.switch==='home'){homeView=choice;store('slopers-home-view',choice);renderFeatured()}
      else {libraryView=choice;store('slopers-view',choice);renderLibrary();renderPersonal()}
    };
  });
  smallScreen.addEventListener('change',()=>setMenu(false));setMenu(false);
  $('mobileMenu').onclick=()=>setMenu(true);
  $('menuClose').onclick=document.querySelector('.shade').onclick=()=>{setMenu(false);$('mobileMenu').focus()};
  $('quickSearch').onclick=openSearch;$('bell').onclick=openNotifications;$('player').onclick=openPlayer;
  let lastRandom;
  $('random').onclick=()=>{
    const list=projects().filter(p=>p!==lastRandom);
    lastRandom=list[Math.floor(Math.random()*list.length)]||projects()[0];
    openProject(lastRandom);
  };
  $('homePlatform').onchange=renderFeatured;
  $('librarySearch').oninput=renderLibrary;
  $('categoryFilter').onchange=e=>{filter=e.target.value;renderLibrary()};
  $('librarySort').onchange=$('platformFilter').onchange=renderLibrary;
  $('favoritesFilter').onclick=()=>{onlyFav=!onlyFav;renderLibrary()};
  $('availableFilter').onclick=()=>{onlyAvailable=!onlyAvailable;renderLibrary()};
  $('archiveFilter').onclick=()=>{archiveOnly=!archiveOnly;onlyAvailable=onlyFav=false;$('librarySearch').value=$('platformFilter').value='';$('categoryFilter').value=filter=allCategories;populateFilters();renderLibrary()};
  $('resetFilters').onclick=resetLibrary;
  $('markAll').onclick=markRead;
  $('clearHistory').onclick=()=>{if(confirm('Очистить список недавних проектов в этом браузере?')){recent=[];save('recent',recent);renderPersonal()}};
  $('clearDownloads').onclick=()=>{if(confirm('Очистить список загрузок? Скачанные файлы останутся на устройстве.')){downloads=[];save('downloads',downloads);renderDownloads()}};
  swipe($('hero'),change=>moveHero(slide+change));
  document.addEventListener('click',e=>{
    const el=e.target.closest('button,a');
    if(!el)return;
    const a=el.dataset;
    if(a.page){
      if(a.page==='updates')feed='all';
      if(a.page==='library'&&currentPage!=='library')resetLibrary();
      showPage(a.page);
    }
    if(a.fav!==undefined)toggleFavorite(a.fav);
    if(a.dl!==undefined)rememberDownload(el);
    if(a.slide!==undefined)moveHero(+a.slide,e.detail===0?'[data-slide="'+a.slide+'"]':'');
    if(a.step)moveHero(slide+Number(a.step),e.detail===0?'[data-step="'+a.step+'"]':'');
    if(a.openProject||a.teamIndex!==undefined){
      $('searchDialog').close();$('panel').close();
      if(a.openProject)openProject(publicProject(a.openProject));
      else openDeveloper(team[+a.teamIndex]);
    }
    if(a.feed){feed=a.feed;renderUpdates()}
    if('favoriteUpdates' in a){feed='favorites';showPage('updates')}
    if('reset' in a)resetLibrary();
    if('available' in a){resetLibrary();onlyAvailable=true;showPage('library')}
  });
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();openSearch()}
    if(document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'&&document.body.classList.contains('menu-open')){setMenu(false);$('mobileMenu').focus()}
    if(e.target.closest('#hero')&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();const change=e.key==='ArrowRight'?1:-1;moveHero(slide+change,'[data-step="'+change+'"]');
    }
    if(e.key==='/'&&!e.target.matches('input,textarea,select,[contenteditable]')){e.preventDefault();openSearch()}
  });
  window.addEventListener('popstate',followRoute);
  window.addEventListener('storage',e=>{
    if(e.key==='slopers-favs'){favs=saved('favs',[]);renderAll()}
    if(e.key==='slopers-seen'){seen=saved('seen',{});renderUpdates();renderNav()}
    if(e.key==='slopers-recent'){recent=saved('recent',[]);renderPersonal()}
    if(e.key==='slopers-downloads'){downloads=saved('downloads',[]);renderDownloads()}
  });
}
async function init(){
  setup();await loadPublicData();renderAll();followRoute();
}
const publicReady=new Promise(resolve=>document.addEventListener('DOMContentLoaded',()=>resolve(init()),{once:true}));
