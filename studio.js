'use strict';

let gh=null, studioDirty=false, studioTab='dashboard';
const studioDialog=()=>document.getElementById('studioDialog');
const studioStore=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch{}};

function openStudio(tab='dashboard'){
  studioTab=tab;
  const d=studioDialog();
  d.innerHTML=`<div class="studio-workspace">
    <aside class="studio-sidebar">
      <div class="studio-brand"><span class="brand-mark"><span></span><span></span></span><div><strong>SLOPERS</strong><small>STUDIO</small></div></div>
      <nav>${[['dashboard','Обзор','⌂'],['projects','Проекты','▦'],['releases','Сборки','↗'],['team','Команда','◎'],['media','Медиа','◫'],['categories','Категории','≡'],['settings','Настройки','⚙']].map(x=>`<button data-tab="${x[0]}" class="${studioTab===x[0]?'active':''}"><span>${x[2]}</span>${x[1]}</button>`).join('')}</nav>
      <div class="studio-github"><span class="github-dot ${gh?'connected':''}"></span><div><small>GitHub</small><strong>${gh?esc(gh.repo):'Не подключено'}</strong></div></div>
    </aside>
    <main class="studio-main">
      <header class="studio-top"><div><span class="eyebrow">Workspace</span><h1 id="studioTitle">Обзор</h1></div><div class="studio-top-actions"><span class="dirty-state ${studioDirty?'visible':''}">Несохранённые изменения</span><button id="studioPreview" class="secondary-button">Предпросмотр</button><button id="studioClose" class="studio-close">×</button></div></header>
      <div class="studio-content">
        <section class="studio-view active" data-view="dashboard">${studioDashboard()}</section>
        <section class="studio-view" data-view="projects">${studioProjects()}</section>
        <section class="studio-view" data-view="releases">${studioReleases()}</section>
        <section class="studio-view" data-view="team">${studioTeam()}</section>
        <section class="studio-view" data-view="media">${studioMedia()}</section>
        <section class="studio-view" data-view="categories">${studioCategories()}</section>
        <section class="studio-view" data-view="settings">${studioSettings()}</section>
      </div>
    </main>
  </div>`;
  if(!d.open)d.showModal();
  d.querySelector('#studioClose').onclick=()=>d.close();
  d.querySelector('#studioPreview').onclick=studioPreview;
  d.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>switchStudioTab(b.dataset.tab));
  switchStudioTab(studioTab,true);
  bindStudioForms();
}
function switchStudioTab(tab,initial=false){
  studioTab=tab;
  const d=studioDialog();
  d.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  d.querySelectorAll('[data-view]').forEach(v=>v.classList.toggle('active',v.dataset.view===tab));
  const names={dashboard:'Обзор',projects:'Проекты',releases:'Сборки',team:'Команда',media:'Медиафайлы',categories:'Категории',settings:'Настройки'};
  d.querySelector('#studioTitle').textContent=names[tab];
  if(!initial)bindStudioForms();
}
function studioDashboard(){
  const projects=data.filter(p=>!p.draft&&!p.archived).length,drafts=data.filter(p=>p.draft).length,releases=data.reduce((n,p)=>n+(p.releases?.length||0),0);
  return `<div class="studio-metrics"><article><span>Проекты</span><strong>${projects}</strong><small>Опубликовано</small></article><article><span>Черновики</span><strong>${drafts}</strong><small>Локально</small></article><article><span>Сборки</span><strong>${releases}</strong><small>В каталоге</small></article><article><span>Команда</span><strong>${team.length}</strong><small>Профилей</small></article></div>
  <div class="studio-dashboard-grid"><section><div class="studio-section-head"><div><span class="eyebrow">Activity</span><h2>Последние изменения</h2></div></div><div class="studio-activity">${data.flatMap(p=>p.releases?.map(r=>({p,r}))||[]).sort((a,b)=>String(b.r.date||'').localeCompare(String(a.r.date||''))).slice(0,5).map(({p,r})=>`<div><span>${esc(p.name.slice(0,2).toUpperCase())}</span><div><strong>${esc(p.name)}</strong><small>${esc(r.version||'Версия')} · ${esc(r.date||'Без даты')}</small></div></div>`).join('')||'<p class="muted">Новых релизов пока нет.</p>'}</div></section>
  <section><div class="studio-section-head"><div><span class="eyebrow">GitHub</span><h2>Подключение</h2></div></div><div class="studio-connect-card"><span class="github-dot ${gh?'connected':''}"></span><div><strong>${gh?esc(gh.repo):'Репозиторий не подключён'}</strong><p>${gh?'Доступ и SHA каталогов проверены':'Токен будет храниться только в памяти вкладки.'}</p></div><button id="openGitHubConnect" class="secondary-button">${gh?'Проверить заново':'Подключить'}</button></div></section></div>`;
}
function projectOptions(){return data.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join('')+`<option value="-1">+ Новый проект</option>`}
function studioProjects(){
  return `<div class="studio-section-head"><div><span class="eyebrow">Catalog</span><h2>Проекты</h2></div><select id="studioProjectSelect">${projectOptions()}</select></div><form id="studioProjectForm" class="studio-form"></form>`;
}
function studioReleases(){
  return `<div class="studio-section-head"><div><span class="eyebrow">Builds</span><h2>Сборки и версии</h2></div><select id="studioReleaseProject">${data.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join('')||'<option value="-1">Нет проектов</option>'}</select></div><form id="studioReleaseForm" class="studio-form"></form>`;
}
function studioTeam(){
  return `<div class="studio-section-head"><div><span class="eyebrow">People</span><h2>Профили команды</h2></div><select id="studioTeamSelect">${team.map((t,i)=>`<option value="${i}">${esc(t.name)}</option>`).join('')+`<option value="-1">+ Новый профиль</option>`}</select></div><form id="studioTeamForm" class="studio-form"></form>`;
}
function studioMedia(){
  return `<div class="studio-section-head"><div><span class="eyebrow">Assets</span><h2>Медиафайлы</h2></div></div><section class="studio-dropzone" id="studioDropzone"><span>◫</span><strong>Перетащите изображение сюда</strong><p>PNG, JPEG, WebP или GIF до 1 МБ</p><input type="file" id="studioMediaInput" accept="image/png,image/jpeg,image/webp,image/gif"></section><div id="studioMediaPreview" class="studio-media-preview"></div>`;
}
function studioCategories(){
  const categories=['В разработке','Релиз','Закрытые'];
  return `<div class="studio-section-head"><div><span class="eyebrow">Taxonomy</span><h2>Категории проектов</h2></div></div><div class="category-grid">${categories.map(c=>`<article><span></span><div><strong>${esc(c)}</strong><small>${data.filter(p=>p.category===c).length} проектов</small></div></article>`).join('')}</div><p class="muted">Категории синхронизированы с публичными фильтрами. Смена категории доступна в форме проекта.</p>`;
}
function studioSettings(){
  return `<div class="studio-section-head"><div><span class="eyebrow">Session</span><h2>Настройки Studio</h2></div></div>${gh?`<div class="studio-account"><img src="${esc(gh.user.avatar_url)}" alt=""><div><strong>${esc(gh.user.login)}</strong><p>GitHub: доступ к записи в репозиторий</p></div><button id="studioLogout" class="secondary-button">Выйти</button></div>`:`<p>Локальный режим: изменения не публикуются.</p>`}<div class="studio-help"><details><summary>Как подключить GitHub и зачем это нужно?</summary><p>GitHub хранит каталог игр и файлы сайта. Подключение позволяет публиковать изменения для всех посетителей.</p><ol><li>Владелец добавляет ваш GitHub-аккаунт в Collaborators с правом записи.</li><li>Создайте <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">fine-grained токен</a> только для нужного репозитория с Contents: Read and write.</li><li>Введите репозиторий и свой токен ниже. Не передавайте токен другим людям.</li></ol><p>Для личного репозитория у приглашённых пользователей могут быть ограничения fine-grained токенов. Используйте организацию GitHub при необходимости.</p></details></div><form id="studioGitForm" class="studio-form"><div class="form-grid"><label>Репозиторий<input name="repo" value="${esc(gh?.repo||localStorage.getItem('slopers-repo')||guessRepo())}" placeholder="owner/repository"></label><label>Fine-grained токен<input name="token" type="password" autocomplete="off" placeholder="Не сохраняется в браузере"></label></div><button class="primary-button">Подключить GitHub</button></form><div class="studio-preview-card"><div><span class="eyebrow">Safety</span><h3>Публикация защищена</h3><p>Перед изменением каталогов проверяется актуальный SHA ветки и правка токена не сохраняется.</p></div><button id="studioPublish" class="primary-button">Предпросмотр публикации</button></div>`;
}

function escField(v){return esc(v??'')}
function studioProjectForm(){
  const i=Number(document.getElementById('studioProjectSelect')?.value||0),p=data[i]||{};
  document.getElementById('studioProjectForm').innerHTML=`<div class="form-grid">
    <label>Название<input name="name" value="${escField(p.name)}" required></label><label>Акцент<input name="accent" type="color" value="${/^#[0-9a-f]{6}$/i.test(p.accent||'')?p.accent:'#78a4cf'}"></label>
    <label>Категория<select name="category">${['В разработке','Релиз','Закрытые'].map(c=>`<option ${p.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label>Платформы<input name="platforms" value="${escField(p.platforms)}" placeholder="Windows, Linux…"></label>
    <label class="wide">Описание<textarea name="description" rows="4">${escField(p.description)}</textarea></label>
    <label>Обложка<input name="cover" type="url" value="${escField(p.cover)}" placeholder="https://…"></label><label>Баннер<input name="banner" type="url" value="${escField(p.banner)}" placeholder="https://…"></label>
    <label>Трейлер<input name="trailer" type="url" value="${escField(p.trailer)}" placeholder="https://…"></label><label>Баг-репорты<input name="bugs" type="url" value="${escField(p.bugs)}" placeholder="https://…"></label>
    <label class="wide">Скриншоты<textarea name="shots" rows="3" placeholder="Одна HTTPS-ссылка на строку">${escField(p.shots)}</textarea></label>
    <label class="wide">Системные требования<textarea name="requirements" rows="3">${escField(p.requirements)}</textarea></label>
    <label class="wide">Roadmap<textarea name="roadmap" rows="3">${escField(p.roadmap)}</textarea></label>
  </div><div class="studio-form-checks"><label><input type="checkbox" name="featured" ${p.featured?'checked':''}>Рекомендуемый проект</label><label><input type="checkbox" name="draft" ${p.draft?'checked':''}>Черновик</label><label><input type="checkbox" name="archived" ${p.archived?'checked':''}>Архив</label></div>
  <div class="studio-form-actions"><button class="primary-button">${i<0?'Создать проект':'Сохранить проект'}</button>${i>=0?'<button type="button" id="studioDeleteProject" class="danger-button">Удалить проект</button>':''}</div>`;
  const form=document.getElementById('studioProjectForm');
  form.onsubmit=e=>{
    e.preventDefault();const f=Object.fromEntries(new FormData(form));const q={releases:[],...p,...f,name:f.name.trim(),featured:!!f.featured,draft:!!f.draft,archived:!!f.archived};
    if(!q.name)return toast('Укажите название проекта','error');if(data.some((x,j)=>j!==i&&x.name.toLowerCase()===q.name.toLowerCase()))return toast('Название проекта должно быть уникальным','error');
    if(i<0)data.push(q);else data[i]=q;localStorage.setItem('slopers-v1',JSON.stringify(data));studioDirty=true;renderAll();openStudio('projects');toast('Проект сохранён локально','success');
  };
  document.getElementById('studioDeleteProject')?.addEventListener('click',()=>{if(confirm('Удалить проект и все его локальные сборки?')){data.splice(i,1);localStorage.setItem('slopers-v1',JSON.stringify(data));studioDirty=true;renderAll();openStudio('projects');toast('Проект удалён','success')}});
}
function studioReleaseForm(){
  const pi=Number(document.getElementById('studioReleaseProject')?.value||0),p=data[pi];if(!p)return;
  const ri=Number(document.getElementById('studioReleaseSelect')?.value||-1),r=p.releases?.[ri]||{};
  document.getElementById('studioReleaseForm').innerHTML=`<label>Запись<select id="studioReleaseSelect"><option value="-1">+ Новая сборка</option>${(p.releases||[]).map((x,j)=>`<option value="${j}" ${j===ri?'selected':''}>${esc(x.version||'Без номера')} · ${esc(x.date||'Без даты')}</option>`).join('')}</select></label>
  <div class="form-grid"><label>Версия<input name="version" value="${escField(r.version)}" required placeholder="0.7.0"></label><label>Дата<input name="date" type="date" value="${escField(r.date)}"></label><label>Автор<select name="author">${[...new Set([...team.map(t=>t.name),'Команда SLOPERS'])].map(n=>`<option ${r.author===n?'selected':''}>${esc(n)}</option>`).join('')}</select></label><label>Размер сборки<input name="size" value="${escField(r.size)}" placeholder="Например: 245 МБ"></label><label class="wide">Ссылка на сборку<input name="url" type="url" value="${escField(r.url)}" placeholder="https://github.com/.../releases/download/...zip"></label><label class="wide">Список изменений<textarea name="notes" rows="5">${escField(r.notes)}</textarea></label></div>
  <div class="studio-form-actions"><button class="primary-button">${ri<0?'Добавить сборку':'Сохранить сборку'}</button>${ri>=0?'<button type="button" id="studioDeleteRelease" class="danger-button">Удалить сборку</button>':''}</div>`;
  const form=document.getElementById('studioReleaseForm');
  document.getElementById('studioReleaseSelect').onchange=studioReleaseForm;
  form.onsubmit=e=>{
    e.preventDefault();const f=Object.fromEntries(new FormData(form));if(!f.version.trim())return toast('Укажите номер версии','error');
    if(p.releases?.some((x,j)=>j!==ri&&String(x.version).toLowerCase()===f.version.trim().toLowerCase()))return toast('Такая версия уже есть','error');
    p.releases=p.releases||[];if(ri<0)p.releases.unshift({...f,version:f.version.trim(),notes:f.notes.trim()});else p.releases[ri]={...p.releases[ri],...f,notes:f.notes.trim()};
    localStorage.setItem('slopers-v1',JSON.stringify(data));studioDirty=true;renderAll();openStudio('releases');toast('Сборка сохранена локально','success');
  };
  document.getElementById('studioDeleteRelease')?.addEventListener('click',()=>{if(confirm('Удалить эту сборку из проекта?')){p.releases.splice(ri,1);localStorage.setItem('slopers-v1',JSON.stringify(data));studioDirty=true;renderAll();openStudio('releases')}});
}
function studioTeamForm(){
  const i=Number(document.getElementById('studioTeamSelect')?.value||0),t=team[i]||{};
  document.getElementById('studioTeamForm').innerHTML=`<div class="form-grid"><label>Имя<input name="name" value="${escField(t.name)}" required></label><label>Роль<input name="role" value="${escField(t.role)}"></label><label>Акцент<input name="accent" type="color" value="${/^#[0-9a-f]{6}$/i.test(t.accent||'')?t.accent:'#78a4cf'}"></label><label>Социальная ссылка<input name="social" type="url" value="${escField(t.social)}"></label><label class="wide">О себе<textarea name="bio" rows="4">${escField(t.bio)}</textarea></label><label>Аватар<input name="avatar" type="url" value="${escField(t.avatar)}"></label><label>Баннер<input name="banner" type="url" value="${escField(t.banner)}"></label></div><div class="studio-form-actions"><button class="primary-button">${i<0?'Создать профиль':'Сохранить профиль'}</button>${i>=0?'<button type="button" id="studioDeleteTeam" class="danger-button">Удалить профиль</button>':''}</div>`;
  const form=document.getElementById('studioTeamForm');
  form.onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(form));f.name=f.name.trim();if(!f.name)return toast('Укажите имя','error');if(team.some((x,j)=>j!==i&&x.name.toLowerCase()===f.name.toLowerCase()))return toast('Имя профиля должно быть уникальным','error');if(i<0)team.push(f);else team[i]={...team[i],...f};localStorage.setItem('slopers-team',JSON.stringify(team));studioDirty=true;renderAll();openStudio('team');toast('Профиль сохранён','success')};
  document.getElementById('studioDeleteTeam')?.addEventListener('click',()=>{if(confirm('Удалить профиль разработчика?')){team.splice(i,1);localStorage.setItem('slopers-team',JSON.stringify(team));studioDirty=true;renderAll();openStudio('team')}});
}
function bindStudioForms(){
  const d=studioDialog();
  if(d.querySelector('#studioProjectSelect')){d.querySelector('#studioProjectSelect').onchange=studioProjectForm;studioProjectForm()}
  if(d.querySelector('#studioReleaseProject')){d.querySelector('#studioReleaseProject').onchange=studioReleaseForm;studioReleaseForm()}
  if(d.querySelector('#studioTeamSelect')){d.querySelector('#studioTeamSelect').onchange=studioTeamForm;studioTeamForm()}
  d.querySelector('#studioGitForm').onsubmit=connectStudioGit;
  const logout=d.querySelector('#studioLogout');if(logout)logout.onclick=()=>{gh=null;openStudio('settings');toast('Вы вышли из GitHub','success')};
  d.querySelector('#studioPublish')?.addEventListener('click',publishStudioPreview);
  d.querySelector('#openGitHubConnect')?.addEventListener('click',()=>switchStudioTab('settings'));
  bindStudioMedia();
}

async function studioPreview(){
  const d=studioDialog();
  const preview=document.createElement('dialog');preview.className='studio-preview-dialog';preview.innerHTML=`<div class="studio-preview-shell"><div class="dialog-head"><div><span class="eyebrow">Предпросмотр</span><h2>Публикация каталога</h2></div><button data-close>×</button></div><div class="preview-cards">${data.filter(p=>!p.draft).slice(0,6).map(p=>`<article><strong>${esc(p.name)}</strong><span>${esc(p.category||'Проект')}</span></article>`).join('')}</div><p>${studioDirty?'Есть несохранённые локальные изменения.':'Локальных изменений нет.'}</p><div class="studio-form-actions"><button id="confirmStudioPreview" class="primary-button">Перейти к публикации</button><button data-close class="secondary-button">Закрыть</button></div></div>`;
  d.append(preview);preview.showModal();preview.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>preview.close());preview.querySelector('#confirmStudioPreview').onclick=()=>{preview.close();switchStudioTab('settings')};
}

function guessRepo(){const h=location.hostname;return h.endsWith('.github.io')?h.replace('.github.io','')+'/'+(location.pathname.split('/').filter(Boolean)[0]||h.replace('.github.io','')):''}
async function githubApi(path,opt={},token=gh?.token){
  const r=await fetch('https://api.github.com/repos/'+path,{...opt,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token}});
  if(!r.ok)throw Error({401:'Неверный fine-grained токен',403:'Недостаточно прав GitHub или превышен лимит',404:'Репозиторий или файл недоступен',409:'Каталог изменился, подключитесь заново'}[r.status]||`Ошибка GitHub ${r.status}`);
  return r.json();
}
async function connectStudioGit(e){
  e.preventDefault();const f=new FormData(e.target),repo=String(f.get('repo')).trim(),token=String(f.get('token')).trim();
  if(!/^[\w.-]+\/[\w.-]+$/.test(repo)||!token)return toast('Укажите owner/repository и fine-grained токен','error');
  try{if(studioDirty&&!confirm('Подключение заменит текущие локальные изменения удалённым каталогом. Продолжить?'))return;const identity=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},cache:'no-store'});if(!identity.ok)throw Error('Не удалось подтвердить GitHub-аккаунт');const user=await identity.json();const info=await githubApi(repo,{},token);if(!info.permissions?.push)throw Error('У аккаунта нет прав записи');const remoteGames=await remoteJson(repo,'games.json',token),remoteTeam=await remoteJson(repo,'team.json',token);if(remoteGames.json)data=remoteGames.json;if(remoteTeam.json)team=remoteTeam.json;gh={repo,token,user,branch:info.default_branch,sha:{'games.json':remoteGames.sha,'team.json':remoteTeam.sha}};studioStore('slopers-repo',repo);studioDirty=false;renderAll();openStudio('settings');toast('GitHub подключён','success')}catch(err){toast(err.message,'error')}
}
async function remoteJson(repo,path,token){
  try{const f=await githubApi(repo+'/contents/'+path,{},token);const json=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));return{sha:f.sha,json}}catch(e){if(String(e.message).includes('404'))return{};throw e}
}
function publishStudioPreview(){
  if(!gh)return toast('Сначала подключите GitHub','error');
  if(!confirm('Опубликовать реальные games.json и team.json из каталога Studio?'))return;
  publishCatalog();
}
async function publishCatalog(){
  try{const head=(await githubApi(gh.repo+'/git/ref/heads/'+gh.branch)).object.sha;
    for(const file of ['games.json','team.json']){const remote=await remoteJson(gh.repo,file+'?ref='+gh.branch,gh.token);if(remote.sha&&remote.sha!==gh.sha[file])throw Error('Каталог изменился другим разработчиком. Подключитесь заново.')}
    const base=(await githubApi(gh.repo+'/git/commits/'+head)).tree.sha;
    const post=(path,body)=>githubApi(gh.repo+path,{method:'POST',body:JSON.stringify(body)});
    const tree=await post('/git/trees',{base_tree:base,tree:[['games.json',data.filter(p=>!p.draft)],['team.json',team]].map(([path,obj])=>({path,mode:'100644',type:'blob',content:JSON.stringify(obj,null,2)}))});
    const commit=await post('/git/commits',{message:'Studio 0.7: обновление каталога',tree:tree.sha,parents:[head]});
    await githubApi(gh.repo+'/git/refs/heads/'+gh.branch,{method:'PATCH',body:JSON.stringify({sha:commit.sha,force:false})});
    for(const file of ['games.json','team.json']){gh.sha[file]=(await remoteJson(gh.repo,file+'?ref='+encodeURIComponent(gh.branch),gh.token)).sha}studioDirty=false;toast('Каталог опубликован','success');
  }catch(e){toast(e.message,'error')}
}

function bindStudioMedia(){
  const zone=document.getElementById('studioDropzone'),input=document.getElementById('studioMediaInput');
  if(!zone)return;
  const process=async file=>{
    if(!file)return;if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>1024*1024)return toast('Допустимы PNG, JPEG, WebP или GIF до 1 МБ','error');
    if(!gh)return toast('Для загрузки в репозиторий сначала подключите GitHub','error');
    zone.classList.add('loading');
    try{const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));const ext={ 'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif'}[file.type];const path=`assets/studio/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;await githubApi(gh.repo+'/contents/'+path,{method:'PUT',body:JSON.stringify({message:'Studio: загрузка медиафайла',content:btoa(binary),branch:gh.branch})});const url=`https://raw.githubusercontent.com/${gh.repo}/${encodeURIComponent(gh.branch)}/${path.split('/').map(encodeURIComponent).join('/')}`;document.getElementById('studioMediaPreview').innerHTML=`<article><img src="${esc(url)}" alt=""><div><strong>${esc(file.name)}</strong><input readonly value="${esc(url)}"></div></article>`;toast('Изображение загружено','success')}catch(e){toast(e.message,'error')}finally{zone.classList.remove('loading')}
  };
  input.onchange=()=>process(input.files[0]);zone.onclick=()=>input.click();['dragenter','dragover'].forEach(ev=>zone.addEventListener(ev,e=>{e.preventDefault();zone.classList.add('drag')}));['dragleave','drop'].forEach(ev=>zone.addEventListener(ev,e=>{e.preventDefault();zone.classList.remove('drag')}));zone.ondrop=e=>process(e.dataTransfer.files[0]);
}

document.getElementById('admin')?.addEventListener('click',()=>openStudio());
