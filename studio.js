'use strict';

let publishing=false, gh=null, studioDirty=store('slopers-dirty')==='1', studioTab='dashboard';
let publicationState='';
let pendingProject=studioStorePending();
function studioStorePending(){try{return store('slopers-pending-project')||null}catch{return null}}
function rememberProject(name){pendingProject=name;studioStore('slopers-pending-project',name)}
function revealProject(name){closeStudio();closeProject();resetLibrary();archiveOnly=!!publicProject(name)?.archived;showPage('library');const card=[...document.querySelectorAll('#libraryGrid .project-card')].find(el=>data[Number(el.dataset.projectIndex)]?.name===name);if(card){card.classList.add('just-published');card.scrollIntoView({block:'nearest'});setTimeout(()=>card.classList.remove('just-published'),4500)}}
function setPublicationState(value){publicationState=value;const el=document.getElementById('publicationState');if(el)el.textContent=value;}
const sessionKey='slopers-github-session';
function readCatalogBase(repo){try{return JSON.parse(store('slopers-base:'+repo)||'null')}catch{return null}}
function rememberSession(){try{if(gh&&Object.keys(gh.sha||{}).length)store('slopers-base:'+gh.repo,JSON.stringify(gh.sha));if(gh&&gh.remember)sessionStorage.setItem(sessionKey,JSON.stringify({repo:gh.repo,token:gh.token,sha:gh.sha}));else sessionStorage.removeItem(sessionKey)}catch{}}
function markDirty(value){studioDirty=value;if(value){studioStore('slopers-v1',JSON.stringify(data));studioStore('slopers-team',JSON.stringify(team));setPublicationState('Есть неопубликованные изменения');}studioStore('slopers-dirty',value?'1':null);if(value&&(studioStore('slopers-v1')!==JSON.stringify(data)||studioStore('slopers-team')!==JSON.stringify(team)))setTimeout(()=>toast('Браузер не смог сохранить изменения. Не закрывайте вкладку и опубликуйте их.','error'),50);saveBar()}
function adminStatus(){setTimeout(saveBar);const b=document.getElementById('admin');if(b)b.querySelector('span:last-child').textContent=gh?'Studio · '+gh.user.login:'Studio';const q=document.getElementById('quickNewProject');if(q)q.hidden=!gh;}
const studioDialog=()=>document.getElementById('studioDialog');
const nativeStudioClose=HTMLDialogElement.prototype.close;
function resetStudioDialog(d){d.getAnimations().forEach(a=>a.cancel());d.classList.remove('closing');d.style.removeProperty('opacity');d.style.removeProperty('transform')}
function closeStudio(){const d=studioDialog();d.querySelectorAll('.trailer').forEach(e=>e.remove());resetStudioDialog(d);if(d.open)nativeStudioClose.call(d)}
function quickNewProject(){if(!gh)return;openStudio('projects');studioDialog().querySelector('#studioNewProject').click()}

const studioStore=(k,v)=>{try{if(v===undefined)return store(k);if(v===null)localStorage.removeItem(k);else store(k,v)}catch{}};

function openStudio(tab='dashboard'){
  setMenu(false);
  studioTab=tab;
  const d=studioDialog();
  resetStudioDialog(d);
  d.innerHTML=`<div class="studio-workspace">
    <aside class="studio-sidebar">
      <div class="studio-brand">${logo}<div><strong>SLOPERS</strong><small>STUDIO</small></div></div>
      <button class="secondary-button" id="studioBack">На сайт</button><nav>${[['dashboard','Обзор','home'],['projects','Проекты','grid'],['releases','Сборки','download'],['team','Команда','users'],['media','Медиа','photo'],['categories','Категории','list'],['settings','Настройки','settings']].map(x=>`<button aria-label="${x[1]}" data-tab="${x[0]}" class="${studioTab===x[0]?'active':''}"><span>${icon(x[2],18)}</span>${x[1]}</button>`).join('')}</nav>
      <div class="studio-github"><span class="github-dot ${gh?'connected':''}"></span><div><small>GitHub</small><strong>${gh?esc(gh.repo):'Не подключено'}</strong></div></div>
    </aside>
    <main class="studio-main">
      <header class="studio-top"><div><span class="eyebrow">Studio</span><h1 id="studioTitle">Обзор</h1></div><div class="studio-top-actions"><span class="dirty-state ${studioDirty?'visible':''}">Локальные изменения не опубликованы</span><small id="publicationState" aria-live="polite">${esc(publicationState)}</small><button id="studioPublishNow" class="primary-button" ${gh?'':'disabled'}>Опубликовать изменения</button><button id="studioPreview" class="secondary-button">Предпросмотр</button><button id="studioClose" aria-label="Закрыть Studio" class="studio-close">${icon("close",18)}</button></div></header>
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
  d.querySelector('#studioClose').onclick=closeStudio;
  d.oncancel=e=>{e.preventDefault();closeStudio()};
  d.querySelector('#studioBack').onclick=closeStudio;
  d.querySelector('#studioPreview').onclick=studioPreview;d.querySelector('#studioPublishNow').onclick=publishStudioPreview;
  d.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>switchStudioTab(b.dataset.tab));
  switchStudioTab(studioTab,true);
  bindStudioForms();
  studioExtras(d);
}
function switchStudioTab(tab,initial=false){
  studioTab=tab;
  const d=studioDialog();
  d.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  d.querySelectorAll('[data-view]').forEach(v=>v.classList.toggle('active',v.dataset.view===tab));
  const names={dashboard:'Обзор',projects:'Проекты',releases:'Сборки',team:'Команда',media:'Медиафайлы',categories:'Категории',settings:'Настройки'};
  d.querySelector('#studioTitle').textContent=names[tab];
  d.querySelector('.studio-content').scrollTop=0;
  const current=d.querySelector('[data-tab].active');
  if(current && matchMedia('(max-width:600px)').matches)current.scrollIntoView({block:'nearest',inline:'nearest'});
  // The forms stay mounted while switching tabs.
}
function studioDashboard(){
  const projects=data.filter(p=>!p.draft&&!p.archived).length,drafts=data.filter(p=>p.draft).length,releases=data.reduce((n,p)=>n+(p.releases?.length||0),0);
  return `<div class="studio-metrics"><article><span>Проекты</span><strong>${projects}</strong><small>Опубликовано</small></article><article><span>Черновики</span><strong>${drafts}</strong><small>Локально</small></article><article><span>Сборки</span><strong>${releases}</strong><small>В каталоге</small></article><article><span>Команда</span><strong>${team.length}</strong><small>Профилей</small></article></div>
  <div class="studio-dashboard-grid"><section><div class="studio-section-head"><div><span class="eyebrow">События</span><h2>Последние изменения</h2></div></div><div class="studio-activity">${data.flatMap(p=>p.releases?.map(r=>({p,r}))||[]).sort((a,b)=>String(b.r.date||'').localeCompare(String(a.r.date||''))).slice(0,5).map(({p,r})=>`<div><span>${esc(p.name.slice(0,2).toUpperCase())}</span><div><strong>${esc(p.name)}</strong><small>${esc(r.version||'Версия')} · ${esc(r.date||'Без даты')}</small></div></div>`).join('')||'<p class="muted">Новых релизов пока нет.</p>'}</div></section>
  <section><div class="studio-section-head"><div><span class="eyebrow">GitHub</span><h2>Подключение</h2></div></div><div class="studio-connect-card"><span class="github-dot ${gh?'connected':''}"></span><div><strong>${gh?esc(gh.repo):'Репозиторий не подключён'}</strong><p>${gh?'Доступ и SHA каталогов проверены':'Подключите GitHub для публикации.'}</p></div><button id="openGitHubConnect" class="secondary-button">${gh?'Проверить заново':'Подключить'}</button></div></section></div>`;
}
function projectOptions(){return data.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join('')+`<option value="-1">+ Новый проект</option>`}
function studioProjects(){
  return `<div class="studio-section-head studio-project-head"><div><span class="eyebrow">Каталог</span><h2>Проекты</h2></div><div class="studio-quick-actions"><button id="studioNewProject" class="primary-button">+ Новый проект</button><input id="studioProjectSearch" type="search" placeholder="Поиск проекта" aria-label="Поиск проекта"><select id="studioProjectSelect">${projectOptions()}</select></div></div><form id="studioProjectForm" class="studio-form"></form>`;
}
function studioReleases(){
  return `<div class="studio-section-head"><div><span class="eyebrow">Версии</span><h2>Сборки и версии</h2></div><select id="studioReleaseProject">${data.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join('')||'<option value="-1">Нет проектов</option>'}</select></div><form id="studioReleaseForm" class="studio-form"></form>`;
}
function studioTeam(){
  return `<div class="studio-section-head"><div><span class="eyebrow">Команда</span><h2>Профили команды</h2></div><select id="studioTeamSelect">${team.map((t,i)=>`<option value="${i}">${esc(t.name)}</option>`).join('')+`<option value="-1">+ Новый профиль</option>`}</select></div><form id="studioTeamForm" class="studio-form"></form>`;
}
function studioMedia(){
  return `<div class="studio-section-head"><div><span class="eyebrow">Файлы</span><h2>Медиафайлы</h2></div></div><section class="studio-dropzone" id="studioDropzone" role="button" tabindex="0"><span>${icon("photo",28)}</span><strong>Перетащите изображение сюда</strong><p>PNG, JPEG, WebP или GIF до 1 МБ</p><input type="file" id="studioMediaInput" accept="image/png,image/jpeg,image/webp,image/gif"></section><div id="studioMediaPreview" class="studio-media-preview"></div>`;
}
function studioCategories(){
  const categories=["Концепция", "В разработке", "Pre-Alpha", "Alpha", "Beta", "Ранний доступ", "Релиз", "На паузе", "Архив", "Отменён", "Закрытые"];
  return `<div class="studio-section-head"><div><span class="eyebrow">Каталог</span><h2>Категории проектов</h2></div></div><div class="category-grid">${categories.map(c=>`<article><span></span><div><strong>${esc(c)}</strong><small>${data.filter(p=>p.category===c).length} проектов</small></div></article>`).join('')}</div><p class="muted">Категории синхронизированы с публичными фильтрами. Смена категории доступна в форме проекта.</p>`;
}
function studioSettings(){
  return `<div class="studio-section-head"><div><span class="eyebrow">Подключение</span><h2>Настройки Studio</h2></div></div>${gh?`<div class="studio-account"><img src="${esc(gh.user.avatar_url)}" alt=""><div><strong>${esc(gh.user.login)}</strong><p>GitHub: доступ к записи в репозиторий</p></div>${gh.user.login.toLowerCase()===gh.repo.split('/')[0].toLowerCase()?'<button type="button" id="studioCleanup" class="danger-button">Очистить каталог и команду</button>':''}<button id="studioLogout" class="secondary-button">Выйти</button></div>`:`<p>Локальный режим: изменения не публикуются.</p>`}<div class="studio-help"><details><summary>Как подключить GitHub и зачем это нужно?</summary><p>GitHub хранит каталог игр и файлы сайта. Подключение позволяет публиковать изменения для всех посетителей.</p><ol><li>Владелец добавляет ваш GitHub-аккаунт в Collaborators с правом записи.</li><li>Создайте <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">fine-grained токен</a> только для нужного репозитория с Contents: Read and write.</li><li>Введите репозиторий и свой токен ниже. Не передавайте токен другим людям.</li></ol><p>Для личного репозитория у приглашённых пользователей могут быть ограничения fine-grained токенов. Используйте организацию GitHub при необходимости.</p></details></div><form id="studioGitForm" class="studio-form"><div class="form-grid"><label>Репозиторий<input name="repo" value="${esc(gh?.repo||store('slopers-repo')||guessRepo())}" placeholder="owner/repository"></label><label>Fine-grained токен<input name="token" type="password" autocomplete="off" placeholder="Введите личный токен"></label></div><label class="studio-remember"><input type="checkbox" name="remember" ${gh?.remember?'checked':''}><span>Сохранять подключение при F5<small>Только в этой вкладке на доверенном устройстве</small></span></label><div class="studio-git-actions"><button class="primary-button">Подключить GitHub</button>${gh?'<button type="button" id="studioCheck" class="secondary-button">Проверить подключение</button>':''}</div></form><div class="studio-preview-card"><div><span class="eyebrow">Публикация</span><h3>Сравнение версий</h3><p>Проверяются версии файлов каталога. При конфликте можно сравнить обе версии и выбрать действие.</p></div></div>`;
}

function normalizedName(v){return String(v||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru')}
function findProjectNameConflict(projects,name,current){const key=normalizedName(name);return projects.find(x=>x!==current&&normalizedName(x.name)===key)}
function escField(v){return esc(v??'')}
function studioProjectForm(){
  const selected=document.getElementById('studioProjectSelect')?.value;
  const i=selected==null||selected===''?-1:Number(selected),original=i>=0?data[i]:null,p=original||{};
  document.getElementById('studioProjectForm').innerHTML=`<div class="form-grid">
    <label>Название<input name="name" value="${escField(p.name)}" required></label><label>Акцент<input name="accent" type="color" value="${/^#[0-9a-f]{6}$/i.test(p.accent||'')?p.accent:'#78a4cf'}"></label>
    <label>Статус проекта<select name="category">${["Концепция", "В разработке", "Pre-Alpha", "Alpha", "Beta", "Ранний доступ", "Релиз", "На паузе", "Архив", "Отменён", "Закрытые"].map(c=>`<option ${p.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label>Платформы<input name="platforms" value="${escField(p.platforms)}" placeholder="Windows, Linux…"></label>
    <label class="wide">Краткое описание для списка<input name="summary" maxlength="150" value="${escField(p.summary)}" placeholder="Если оставить пустым, возьмём начало описания"></label><label class="wide">Описание <small>Поддерживаются заголовки, списки и жирный текст Markdown.</small><textarea name="description" rows="8">${escField(p.description)}</textarea></label>
    <label class="wide">Связанные проекты (точные названия, по одному на строку)<textarea name="related" rows="2">${escField(p.related)}</textarea></label><div class="wide studio-file-grid">${studioImageField('cover','Обложка',p.cover)}${studioImageField('banner','Баннер',p.banner)}</div>
    <div class="wide">${studioFilePicker('projectBuild','Файлы проекта',false,true)}<label>Версия прикреплённых сборок<input id="projectBuildVersion" placeholder="1.0.0" value="1.0.0"></label><small>Все выбранные файлы войдут в одну версию. Можно также добавить ссылку в разделе «Сборки».</small></div>
    ${i<0?'<details class="wide"><summary>Дополнительные настройки проекта</summary><div class="form-grid">':''}    <label>Трейлер<input name="trailer" type="url" value="${escField(p.trailer)}" placeholder="https://…"></label><label>Баг-репорты<input name="bugs" type="url" value="${escField(p.bugs)}" placeholder="https://…"></label>
    <div class="wide">${studioFilePicker('projectShots','Загрузить скриншоты и GIF',true,true)}</div><label class="wide">Скриншоты<textarea name="shots" rows="3" placeholder="Одна HTTPS-ссылка на строку">${escField(p.shots)}</textarea></label>
    <label class="wide">Системные требования<textarea name="requirements" rows="3">${escField(p.requirements)}</textarea></label>
    <label class="wide">Roadmap<textarea name="roadmap" rows="3">${escField(p.roadmap)}</textarea></label>${i<0?'</div></details>':''}
  </div><div class="studio-form-checks"><label><input type="checkbox" name="featured" ${p.featured?'checked':''}>Рекомендуемый проект</label><label><input type="checkbox" name="draft" ${p.draft?'checked':''}>Черновик</label><label><input type="checkbox" name="archived" ${p.archived?'checked':''}>Архив</label></div>
  <div class="studio-form-actions"><button class="primary-button">Сохранить только у меня</button><button class="primary-button" type="submit" value="publish" ${gh?'':'disabled'}>Опубликовать для всех</button>${i>=0?'<button type="button" id="studioDuplicateProject" class="secondary-button">Дублировать</button><button type="button" id="studioDeleteProject" class="danger-button">Удалить проект</button>':''}</div>`;
  const form=document.getElementById('studioProjectForm');
  form.classList.toggle('is-new',i<0);form.classList.remove('unsaved');
  if(i<0){
    const box=form.querySelector('details .form-grid');
    const banner=form.querySelector('.studio-file-grid [data-preview="banner"]')?.closest('.studio-file-grid > *');
    box.prepend(...[form.elements.accent.closest('label'),form.elements.related.closest('label'),banner].filter(Boolean));
    form.querySelector('details summary').textContent='Ещё: баннер, скриншоты, ссылки, цвет';
    const hint=document.createElement('p');hint.className='form-hint';hint.textContent='Для начала хватит названия. Остальное можно добавить позже.';form.prepend(hint);
    const demo=document.createElement('button');demo.type='button';demo.className='secondary-button';demo.textContent='Заполнить примером для проверки';hint.after(demo);
    demo.onclick=()=>{const e=form.elements;let name='Тестовый проект',n=2;while(data.some(x=>x.name===name))name='Тестовый проект '+n++;e.name.value=name;e.platforms.value='Windows';e.description.value='Это пример для проверки формы. Его можно удалить.';e.draft.checked=true;e.name.dispatchEvent(new Event('input',{bubbles:true}));toast('Пример заполнен как черновик. Нажмите «Сохранить только у меня».')};
    setTimeout(()=>form.elements.name.focus(),50);
  }
  const attachments=[];
  for(const field of ['cover','banner'])bindStudioPicker(form,field,true,false,items=>{form.elements[field].value=items[0].url;form.querySelector('[data-preview="'+field+'"]').src=items[0].url;form.querySelector('[data-preview="'+field+'"]').hidden=false;form.dispatchEvent(new Event('input',{bubbles:true}))});
  bindStudioPicker(form,'projectShots',true,true,items=>{addToFolder(form,items.map(x=>x.url));form.dispatchEvent(new Event('input',{bubbles:true}))});
  livePreview(form,p);
  folderControls(form);
  bindStudioPicker(form,'projectBuild',false,true,items=>{attachments.push(...items);renderAttachments()});
  function renderAttachments(){const list=form.querySelector('#projectBuildAttachments');list.replaceChildren();attachments.forEach((item,j)=>{const row=document.createElement('div');row.className='studio-file-row';const name=document.createElement('span');name.textContent=item.name+' · '+item.size;const remove=document.createElement('button');remove.type='button';remove.className='secondary-button';remove.textContent='Убрать';remove.onclick=()=>{attachments.splice(j,1);renderAttachments()};const kind=document.createElement('select');kind.setAttribute('aria-label','Тип файла');for(const k of ['Основной','Клиент','Сервер','Исходники','Дополнительный']){const o=new Option(k,k);kind.add(o)}kind.value=item.kind||'Основной';kind.onchange=()=>item.kind=kind.value;row.append(name,kind,remove);list.append(row)})}
  form.onsubmit=e=>{form.classList.remove('unsaved');
    e.preventDefault();if(publishing)return toast('Дождитесь завершения публикации');const publish=e.submitter?.value==='publish';if(form.dataset.uploading)return toast('Дождитесь загрузки файлов','error');const f=Object.fromEntries(new FormData(form));const name=form.querySelector('input[name="name"]').value.trim().replace(/\s+/g,' ');const currentIndex=original?data.indexOf(original):-1;if(original&&currentIndex<0)return toast('Каталог изменился. Откройте проект заново','error');const q={releases:[],...p,...f,name,featured:!!f.featured,draft:publish?false:!!f.draft,archived:!!f.archived};
    if(!q.name)return toast('Укажите название проекта','error');const conflict=findProjectNameConflict(data,q.name,original);if(conflict)return toast('Название уже занято проектом «'+conflict.name+'»','error');
    if(attachments.length){const version=form.querySelector('#projectBuildVersion').value.trim();if(!version)return toast('Укажите версию сборки','error');const added=[{version,date:new Date().toISOString().slice(0,10),author:gh?.user?.login||'Команда SLOPERS',size:attachments[0].size,url:attachments[0].url,files:attachments.slice(),notes:''}];if(added.some(a=>q.releases.some(r=>normalizedName(r.version)===normalizedName(a.version))))return toast('Такая версия уже есть','error');q.releases=[...added,...q.releases]}
    if(currentIndex<0)data.push(q);else {data[currentIndex]=q;if(original.name!==q.name){for(const other of data){if(other===q)continue;other.related=String(other.related||'').split('\n').map(v=>normalizedName(v)===normalizedName(original.name)?q.name:v).join('\n')}favs=favs.map(v=>v===original.name?q.name:v);save('favs',favs);
    recent=recent.map(v=>v===original.name?q.name:v);save('recent',recent);
    downloads=downloads.map(v=>v.project===original.name?{...v,project:q.name}:v);save('downloads',downloads);
    if(Object.hasOwn(seen,original.name)){seen[q.name]=seen[original.name];delete seen[original.name];save('seen',seen)}}}rememberProject(q.name);markDirty(true);renderAll();openStudio('projects');document.getElementById('studioProjectSelect').value=String(data.indexOf(q));studioProjectForm();toast('Проект сохранён локально','success');if(publish){publishCatalog(q.name);}else if(!q.draft){revealProject(q.name);toast('Сохранено локально. Для всех посетителей нужна публикация GitHub.');}
  };
  document.getElementById('studioDuplicateProject')?.addEventListener('click',()=>{if(!confirm('Создать черновик-копию без сборок?'))return;let name=p.name+' — копия',n=2;while(data.some(x=>x.name.toLowerCase()===name.toLowerCase()))name=p.name+' — копия '+n++;data.push({...JSON.parse(JSON.stringify(p)),name,draft:true,featured:false,archived:false,releases:[]});markDirty(true);renderAll();openStudio('projects');document.getElementById('studioProjectSelect').value=String(data.length-1);studioProjectForm();toast('Черновик создан','success')});
  document.getElementById('studioDeleteProject')?.addEventListener('click',()=>{if(confirm('Удалить проект и все его локальные сборки?')){data.splice(i,1);markDirty(true);renderAll();openStudio('projects');toast('Проект удалён','success')}});
}
function quickBuild(pi, mode='update'){
  if(!gh||!data[pi])return toast('Подключите GitHub','error');
  closeProject();openStudio('releases');
  document.getElementById('studioReleaseProject').value=String(pi);
  document.getElementById('studioReleaseForm').replaceChildren();studioReleaseForm();
  const form=document.getElementById('studioReleaseForm');
  const last=getLatest(data[pi]);
  if(mode==='files'&&last){form.querySelector('#studioReleaseSelect').value=String(data[pi].releases.indexOf(last));studioReleaseForm();}
  else {const match=String(last?.version||'').match(/^(\d+)\.(\d+)\.(\d+)$/);form.elements.version.value=match?`${match[1]}.${match[2]}.${Number(match[3])+1}`:last?'':'0.1.0';if(match){let n=Number(match[3])+1;while(data[pi].releases.some(r=>r.version===`${match[1]}.${match[2]}.${n}`))n++;form.elements.version.value=`${match[1]}.${match[2]}.${n}`}form.elements.channel.value=last?.channel||'Beta';}
  form.querySelector('.studio-file-drop')?.focus();
}
function studioReleaseForm(){
  const pi=Number(document.getElementById('studioReleaseProject')?.value||0),p=data[pi];if(!p){document.getElementById('studioReleaseForm').textContent='Сначала создайте проект.';return;}
  const ri=Number(document.getElementById('studioReleaseSelect')?.value||-1),r=p.releases?.[ri]||{};
  document.getElementById('studioReleaseForm').innerHTML=`<label>Запись<select id="studioReleaseSelect"><option value="-1">+ Новая сборка</option>${(p.releases||[]).map((x,j)=>`<option value="${j}" ${j===ri?'selected':''}>${esc(x.version||'Без номера')} · ${esc(x.date||'Без даты')}</option>`).join('')}</select></label>
  <div class="form-grid"><label>Версия<input name="version" value="${escField(r.version)}" required placeholder="0.7.0"></label><label>Тип сборки<select name="channel">${['Experimental','Nightly','Alpha','Beta','Release Candidate','Stable','Hotfix'].map(c=>`<option ${r.channel===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label>Дата<input name="date" type="date" value="${escField(r.date||new Date().toISOString().slice(0,10))}"></label><label>Автор<select name="author">${[...new Set([r.author,gh?.user?.login,...team.map(t=>t.name),'Команда SLOPERS'].filter(Boolean))].map(n=>`<option ${r.author===n?'selected':''}>${esc(n)}</option>`).join('')}</select></label><label>Размер сборки<input name="size" value="${escField(r.size)}" placeholder="Например: 245 МБ"></label><label class="wide">Ссылка на сборку<input name="url" type="url" value="${escField(r.url)}" placeholder="https://github.com/.../releases/download/...zip"></label><div class="wide">${studioFilePicker('releaseBuild','Файлы сборки',false,true)}<small>Большие файлы автоматически направляются в GitHub Releases.</small></div><label class="wide"><span><input type="checkbox" name="secondary" value="1" ${r.secondary?'checked':''}> Не заменять основную сборку</span></label><label class="wide">Список изменений<textarea name="notes" rows="5">${escField(r.notes)}</textarea></label></div>
  <div class="studio-form-actions"><button class="secondary-button">Сохранить локально</button><button class="primary-button" value="publish" ${gh?'':'disabled'}>Опубликовать для всех</button>${ri>=0?'<button type="button" id="studioDeleteRelease" class="danger-button">Удалить сборку</button>':''}</div>`;
  const form=document.getElementById('studioReleaseForm');
  document.getElementById('studioReleaseSelect').onchange=studioReleaseForm;
  const files=Array.isArray(r.files)?r.files.map(x=>({...x})):r.url?[{name:'Сборка',url:r.url,size:r.size}]:[];
  function drawFiles(){const list=form.querySelector('#releaseBuildAttachments');list.replaceChildren();files.forEach((item,j)=>{const row=document.createElement('div');row.className='studio-file-row';const name=document.createElement('input');name.value=item.name||'Файл';name.setAttribute('aria-label','Название файла');name.oninput=()=>item.name=name.value;const remove=document.createElement('button');remove.type='button';remove.textContent='Убрать';remove.className='secondary-button';remove.onclick=()=>{files.splice(j,1);form.elements.url.value=files[0]?.url||'';drawFiles()};const kind=document.createElement('select');kind.setAttribute('aria-label','Тип файла');for(const k of ['Основной','Клиент','Сервер','Исходники','Дополнительный']){const o=new Option(k,k);kind.add(o)}kind.value=item.kind||'Основной';kind.onchange=()=>item.kind=kind.value;row.append(name,kind,remove);list.append(row)})}
  if([r,...files].some(item=>mislinked(p,item.url))){
    const message=document.createElement('div');
    message.className='studio-warning';
    message.textContent='Этот JAR принадлежит Chaos Link. Уберите его из вложений и укажите правильный файл Absolute Chaos. До замены ссылка скрыта на сайте.';
    form.querySelector('.form-grid').before(message);
  }
  drawFiles();bindStudioPicker(form,'releaseBuild',false,true,items=>{for(const item of items)if(!files.some(f=>f.url===item.url))files.push(item);if(!files.length)return;form.elements.url.value=files[0].url;form.elements.size.value=files[0].size;drawFiles()});
  form.onsubmit=e=>{form.classList.remove('unsaved');
    e.preventDefault();if(publishing)return toast('Дождитесь завершения публикации');const publish=e.submitter?.value==='publish';if(form.dataset.uploading)return toast('Дождитесь загрузки','error');if(data[pi]!==p)return toast('Каталог изменился. Откройте сборку заново','error');const f=Object.fromEntries(new FormData(form));if(!f.version.trim())return toast('Укажите номер версии','error');
    if(p.releases?.some((x,j)=>j!==ri&&String(x.version).toLowerCase()===f.version.trim().toLowerCase()))return toast('Такая версия уже есть','error');
    rememberProject(p.name);f.secondary=f.secondary==='1';f.files=files.slice();if(f.url&&!f.files.some(x=>x.url===f.url))f.files.unshift({name:'Сборка',url:f.url,size:f.size});if(!f.files.length)return toast('Добавьте файл или ссылку','error');if(f.files.some(item=>!safe(item.url)))return toast('Нужна HTTPS-ссылка на файл','error');if(f.files.some(item=>mislinked(p,item.url)))return toast('Уберите из списка файл Chaos Link','error');p.releases=p.releases||[];if(ri<0)p.releases.unshift({...f,version:f.version.trim(),notes:f.notes.trim()});else p.releases[ri]={...p.releases[ri],...f,version:f.version.trim(),notes:f.notes.trim()};
    markDirty(true);renderAll();openStudio('releases');document.getElementById('studioReleaseProject').value=String(pi);studioReleaseForm();document.getElementById('studioReleaseSelect').value=String(ri<0?0:ri);studioReleaseForm();toast('Сборка сохранена локально','success');if(publish){p.draft=false;markDirty(true);publishCatalog(p.name);}else if(!p.draft){revealProject(p.name);toast('Сборка сохранена локально, не опубликована.');}
  };
  document.getElementById('studioDeleteRelease')?.addEventListener('click',()=>{if(confirm('Удалить эту сборку из проекта?')){p.releases.splice(ri,1);markDirty(true);renderAll();openStudio('releases')}});
}
function isStudioOwner(){return !!gh&&gh.user.login.toLowerCase()===gh.repo.split('/')[0].toLowerCase()}
function canEditTeam(t){return !!gh&&(isStudioOwner()||String(t.githubId)===String(gh.user.id))}
function studioTeamForm(){
  const i=Number(document.getElementById('studioTeamSelect')?.value||0),t=team[i]||{};
  document.getElementById('studioTeamForm').innerHTML=`<div class="form-grid"><label>Имя<input name="name" value="${escField(t.name)}" required></label><label>Роль<input name="role" value="${escField(t.role)}"></label><label>Акцент<input name="accent" type="color" value="${/^#[0-9a-f]{6}$/i.test(t.accent||'')?t.accent:'#78a4cf'}"></label><label>Социальная ссылка<input name="social" type="url" value="${escField(t.social)}"></label><label class="wide">О себе<textarea name="bio" rows="4">${escField(t.bio)}</textarea></label><div class="wide studio-file-grid">${studioImageField('avatar','Аватар',t.avatar)}${studioImageField('banner','Баннер',t.banner)}</div><label>Раздел команды<input name="group" value="${escField(t.group)}" placeholder="Разработка, дизайн, тестирование"></label></div><div class="studio-form-actions"><button class="primary-button">${i<0?'Создать профиль':'Сохранить профиль'}</button><button class="primary-button" type="submit" value="publish">Опубликовать для всех</button>${i>=0?'<button type="button" id="studioDeleteTeam" class="danger-button">Удалить профиль</button>':''}</div>`;
  const form=document.getElementById('studioTeamForm');
  if(i>=0&&!canEditTeam(t)){form.querySelectorAll('input,textarea,button').forEach(el=>el.disabled=true);form.insertAdjacentHTML('afterbegin','<p>Этот профиль может изменить его владелец или владелец репозитория.</p>');}
  if(gh&&(i<0||canEditTeam(t)))for(const field of ['avatar','banner'])bindStudioPicker(form,field,true,false,items=>{form.elements[field].value=items[0].url;const img=form.querySelector('[data-preview="'+field+'"]');img.src=items[0].url;img.hidden=false});
  form.onsubmit=e=>{form.classList.remove('unsaved');e.preventDefault();if(publishing)return toast('Дождитесь завершения публикации');if(form.dataset.uploading)return toast('Дождитесь загрузки','error');const publish=e.submitter?.value==='publish';if(i>=0&&team[i]!==t)return toast('Команда изменилась. Откройте профиль заново','error');if(!gh|| (i>=0&&!canEditTeam(t)) || (i<0&&team.some(x=>String(x.githubId)===String(gh.user.id))))return toast('Можно редактировать только собственный GitHub-профиль','error');const f=Object.fromEntries(new FormData(form));if(i<0||!isStudioOwner()||String(t.githubId)===String(gh.user.id)){f.githubId=gh.user.id;f.githubLogin=gh.user.login;}else if(!t.githubId&&String(t.githubLogin||t.name).toLowerCase()===gh.user.login.toLowerCase()){f.githubId=gh.user.id;f.githubLogin=gh.user.login;}f.name=f.name.trim();if(!f.name)return toast('Укажите имя','error');if(team.some((x,j)=>j!==i&&x.name.toLowerCase()===f.name.toLowerCase()))return toast('Имя профиля должно быть уникальным','error');if(i<0)team.push(f);else team[i]={...team[i],...f};store('slopers-team',JSON.stringify(team));markDirty(true);renderAll();openStudio('team');document.getElementById('studioTeamSelect').value=String(i<0?team.length-1:i);studioTeamForm();toast('Профиль сохранён локально','success');if(publish)publishCatalog(null,'team')};
  document.getElementById('studioDeleteTeam')?.addEventListener('click',()=>{if(canEditTeam(t)&&confirm('Удалить свой профиль разработчика?')){team.splice(i,1);store('slopers-team',JSON.stringify(team));markDirty(true);renderAll();openStudio('team')}});
}
function bindStudioForms(){
  const d=studioDialog();
  if(d.querySelector('#studioProjectSelect')){d.querySelector('#studioProjectSelect').onchange=studioProjectForm;studioProjectForm()}
  if(d.querySelector('#studioReleaseProject')){d.querySelector('#studioReleaseProject').onchange=()=>{document.getElementById('studioReleaseForm').replaceChildren();studioReleaseForm()};studioReleaseForm()}
  if(d.querySelector('#studioTeamSelect')){d.querySelector('#studioTeamSelect').onchange=studioTeamForm;studioTeamForm()}
  d.querySelector('#studioGitForm').onsubmit=connectStudioGit;
  d.querySelector('#studioProjectSearch').oninput=e=>{const q=e.target.value.trim().toLowerCase(),sel=d.querySelector('#studioProjectSelect');for(const o of sel.options)o.hidden=o.value!=='-1'&&!o.textContent.toLowerCase().includes(q);};
  d.querySelector('#studioNewProject').onclick=()=>{d.querySelector('#studioProjectSelect').value='-1';studioProjectForm();d.querySelector('#studioProjectForm input[name=name]').focus()};
  const check=d.querySelector('#studioCheck');if(check)check.onclick=async()=>{try{const info=await githubApi(gh.repo);if(!info.permissions?.push)throw Error('Нет прав записи');toast('GitHub отвечает, аккаунт имеет право записи','success')}catch(e){toast(e.message,'error')}};
  d.querySelector('#studioCleanup')?.addEventListener('click',()=>{
    if(!gh||gh.user.login.toLowerCase()!==gh.repo.split('/')[0].toLowerCase())return;
    const keep=data.filter(p=>normalizedName(p.name)==='absolute chaos');
    if(keep.length!==1)return toast('Нужен ровно один проект ABSOLUTE CHAOS; очистка отменена','error');
    if(!confirm('Оставить только ABSOLUTE CHAOS и ваш профиль? Изменения сначала сохранятся локально.'))return;
    const backup=new Blob([JSON.stringify({games:data,team},null,2)],{type:'application/json'});const url=URL.createObjectURL(backup);const a=document.createElement('a');a.href=url;a.download='slopers-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    data=keep;team=[{name:gh.user.login,githubId:gh.user.id,githubLogin:gh.user.login,avatar:gh.user.avatar_url,role:'Разработчик',bio:''}];
    studioStore('slopers-v1',JSON.stringify(data));studioStore('slopers-team',JSON.stringify(team));markDirty(true);renderAll();openStudio('team');toast('Каталог очищен локально. Проверьте и опубликуйте изменения','success');
  });
  const logout=d.querySelector('#studioLogout');if(logout)logout.onclick=()=>{gh=null;rememberSession();adminStatus();openStudio('settings');toast('Вы вышли из GitHub','success')};
  d.querySelector('#studioPublish')?.addEventListener('click',publishStudioPreview);
  d.querySelector('#openGitHubConnect')?.addEventListener('click',()=>switchStudioTab('settings'));
  bindStudioMedia();
}

async function studioPreview(){
  const d=studioDialog();
  const preview=document.createElement('dialog');preview.className='studio-preview-dialog';preview.innerHTML=`<div class="studio-preview-shell"><div class="dialog-head"><div><span class="eyebrow">Предпросмотр</span><h2>Публикация каталога</h2></div><button data-close>×</button></div><div class="preview-cards">${data.filter(p=>!p.draft).slice(0,6).map(p=>`<article><strong>${esc(p.name)}</strong><span>${esc(p.category||'Проект')}</span></article>`).join('')}</div><p>${studioDirty?'Есть несохранённые локальные изменения.':'Локальных изменений нет.'}</p><div class="studio-form-actions"><button id="confirmStudioPreview" class="primary-button" ${gh?"":"disabled"}>Опубликовать изменения</button><button data-close class="secondary-button">Закрыть</button></div></div>`;
  d.append(preview);preview.showModal();preview.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>preview.close());preview.querySelector('#confirmStudioPreview').onclick=()=>{preview.close();publishStudioPreview()};
}

function guessRepo(){const h=location.hostname;return h.endsWith('.github.io')?h.replace('.github.io','')+'/'+(location.pathname.split('/').filter(Boolean)[0]||h.replace('.github.io','')):''}
async function githubApi(path,opt={},token=gh?.token){
  const r=await fetch('https://api.github.com/repos/'+path,{...opt,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,...(opt.body?{'Content-Type':'application/json'}:{})}});
  if(!r.ok)throw Object.assign(Error({401:'Неверный fine-grained токен',403:'Недостаточно прав GitHub или превышен лимит',404:'Репозиторий или файл недоступен',409:'Каталог изменился, подключитесь заново'}[r.status]||`Ошибка GitHub ${r.status}`),{status:r.status});
  return r.json();
}
async function connectStudioGit(e){
  e.preventDefault();const f=new FormData(e.target),repo=String(f.get('repo')).trim(),token=String(f.get('token')).trim();
  if(!/^[\w.-]+\/[\w.-]+$/.test(repo)||!token)return toast('Укажите owner/repository и fine-grained токен','error');
  try{const identity=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},cache:'no-store'});if(!identity.ok)throw Error('Не удалось подтвердить GitHub-аккаунт');const user=await identity.json();const info=await githubApi(repo,{},token);if(!info.permissions?.push)throw Error('У аккаунта нет прав записи');const remoteGames=await remoteJson(repo,'games.json',token),remoteTeam=await remoteJson(repo,'team.json',token);if(!studioDirty){studioStore('slopers-v1',null);studioStore('slopers-team',null);if(remoteGames.json)data=validateCatalog(remoteGames.json);if(remoteTeam.json)team=validateTeam(remoteTeam.json);}const prior=gh?.repo===repo?gh.sha:readCatalogBase(repo);gh={repo,token,user,remember:f.has('remember'),branch:info.default_branch,sha:studioDirty?(prior||{}):{'games.json':remoteGames.sha,'team.json':remoteTeam.sha}};studioStore('slopers-repo',repo);rememberSession();adminStatus();renderAll();openStudio('settings');toast('GitHub подключён','success')}catch(err){toast(err.message,'error')}
}
async function remoteJson(repo,path,token){
  try{const f=await githubApi(repo+'/contents/'+path,{},token);const json=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));return{sha:f.sha,json}}catch(e){if(e.status===404)return{};throw e}
}
function publishStudioPreview(){
  if(!gh)return toast('Сначала подключите GitHub','error');
  
  publishCatalog(pendingProject);
}
function catalogCanonical(v){if(Array.isArray(v))return v.map(catalogCanonical);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,catalogCanonical(v[k])]));return v}
function catalogEqual(a,b){return JSON.stringify(catalogCanonical(a))===JSON.stringify(catalogCanonical(b))}
async function publishCatalog(projectName=null,destination=null){
  if(publishing)return toast('Публикация уже выполняется');if(!gh)return toast('Подключите GitHub','error');publishing=true;const session=gh;
  const snapshot=JSON.stringify([data,team]);
  const payload={'games.json':JSON.parse(JSON.stringify(data.filter(p=>!p.draft))),'team.json':JSON.parse(JSON.stringify(team))};
  const api=(path,opt={})=>githubApi(session.repo+path,opt,session.token);
  const post=(path,body)=>api(path,{method:'POST',body:JSON.stringify(body)});
  setPublicationState('Публикация на GitHub…');
  try{
    const head=(await api('/git/ref/heads/'+session.branch.split('/').map(encodeURIComponent).join('/'))).object.sha;
    const writes={};
    for(const file of Object.keys(payload)){
      const remote=await remoteJson(session.repo,file+'?ref='+head,session.token);
      if(catalogEqual(remote.json,payload[file]))continue;
      writes[file]=payload[file];
      if(remote.sha!==session.sha[file] || !Object.prototype.hasOwnProperty.call(session.sha,file)){
        const approved=await resolveCatalogConflict(file,remote.json,payload[file]);
        if(!approved)throw Error('Публикация отменена. Черновик сохранён.');
      }
    }
    if(gh!==session)throw Error('Сессия изменилась');
    if(Object.keys(writes).length){
    const base=(await api('/git/commits/'+head)).tree.sha;
    const tree=await post('/git/trees',{base_tree:base,tree:Object.entries(writes).map(([path,obj])=>({path,mode:'100644',type:'blob',content:JSON.stringify(obj,null,2)}))});
    const commit=await post('/git/commits',{message:'SLOPERS Studio · обновление каталога',tree:tree.sha,parents:[head]});
    if(gh!==session)throw Error('Сессия изменилась');
    await api('/git/refs/heads/'+session.branch.split('/').map(encodeURIComponent).join('/'),{method:'PATCH',body:JSON.stringify({sha:commit.sha,force:false})});
    }
    const verified={};
    for(const file of Object.keys(payload)){
      let remote;
      // GitHub не всегда сразу отдаёт новый файл: перепроверяем несколько раз
      for(let n=0;n<5;n++){remote=await remoteJson(session.repo,file+'?ref='+encodeURIComponent(session.branch),session.token);if(catalogEqual(remote.json,payload[file]))break;if(n<4)await new Promise(r=>setTimeout(r,1500*(n+1)));}
      if(!catalogEqual(remote.json,payload[file]))throw Error('Изменения отправлены, но GitHub ещё не показывает '+file+'. Подождите минуту и нажмите «Опубликовать» ещё раз');
      verified[file]=remote.sha;
    }
    if(gh!==session)throw Error('Сессия изменилась после публикации');
    session.sha=verified;rememberSession();
    const changed=JSON.stringify([data,team])!==snapshot;
    markDirty(changed||data.some(p=>p.draft));
    if(!studioDirty){studioStore('slopers-v1',null);studioStore('slopers-team',null);store('slopers-confirmed',JSON.stringify({repo:session.repo,games:payload['games.json'],team:payload['team.json'],at:Date.now()}));}renderAll();
    setPublicationState('GitHub подтвердил · '+new Date().toLocaleTimeString()+(changed?' · есть новые правки':data.some(p=>p.draft)?' · остались черновики':''));
    if(studioDialog().open){const d=studioDialog();d.querySelector('.dirty-state')?.classList.toggle('visible',studioDirty);}
    if(!changed){rememberProject(null);if(destination==='team'){closeStudio();closeProject();showPage('team');toast('Профиль опубликован · GitHub подтвердил.','success');}else if(projectName&&data.some(p=>p.name===projectName&&!p.draft)){revealProject(projectName);toast('Опубликовано: '+projectName+' · GitHub подтвердил.','success');}else {closeStudio();closeProject();showPage('library');toast('Каталог подтверждён GitHub.','success');}}else toast('GitHub подтвердил отправленную версию. Остались новые правки.','success');
  }catch(e){setPublicationState('Ошибка публикации: '+e.message);toast(e.message,'error')}finally{publishing=false}
}

function bindStudioMedia(){
  const zone=document.getElementById('studioDropzone'),input=document.getElementById('studioMediaInput');
  if(!zone)return;let uploading=false;
  const process=async file=>{
    if(!file||uploading)return;if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>1024*1024)return toast('Допустимы PNG, JPEG, WebP или GIF до 1 МБ','error');
    if(!gh)return toast('Для загрузки в репозиторий сначала подключите GitHub','error');
    uploading=true;zone.classList.add('loading');
    try{const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));const ext={ 'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif'}[file.type];const path=`assets/studio/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;await githubApi(gh.repo+'/contents/'+path,{method:'PUT',body:JSON.stringify({message:'Studio: загрузка медиафайла',content:btoa(binary),branch:gh.branch})});const url=`https://raw.githubusercontent.com/${gh.repo}/${encodeURIComponent(gh.branch)}/${path.split('/').map(encodeURIComponent).join('/')}`;if(!zone.isConnected)return;document.getElementById('studioMediaPreview').innerHTML=`<article><img src="${esc(url)}" alt=""><div><strong>${esc(file.name)}</strong><input readonly value="${esc(url)}"></div></article>`;toast('Изображение загружено','success')}catch(e){toast(e.message,'error')}finally{uploading=false;zone.classList.remove('loading');input.value=''}
  };
  input.onchange=()=>process(input.files[0]);zone.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.click()}};zone.onclick=e=>{if(e.target!==input)input.click()};['dragenter','dragover'].forEach(ev=>zone.addEventListener(ev,e=>{e.preventDefault();zone.classList.add('drag')}));['dragleave','drop'].forEach(ev=>zone.addEventListener(ev,e=>{e.preventDefault();zone.classList.remove('drag')}));zone.ondrop=e=>process(e.dataTransfer.files[0]);
}

document.getElementById('admin')?.addEventListener('click',()=>{try{openStudio()}catch(e){studioDialog().close();toast('Не удалось открыть Studio: '+e.message,'error')}});
async function restoreStudioSession(){
  await publicReady;
  let saved;try{saved=JSON.parse(sessionStorage.getItem(sessionKey)||'null')}catch{return}if(!saved)return;
  try{const r=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+saved.token,Accept:'application/vnd.github+json'},cache:'no-store'});if(!r.ok)throw Error('Сессия недоступна');const user=await r.json(),info=await githubApi(saved.repo,{},saved.token);if(!info.permissions?.push)throw Error('Нет прав записи');const a=await remoteJson(saved.repo,'games.json',saved.token),b=await remoteJson(saved.repo,'team.json',saved.token);gh={repo:saved.repo,token:saved.token,user,remember:true,branch:info.default_branch,sha:studioDirty?(saved.sha||readCatalogBase(saved.repo)||{}):{'games.json':a.sha,'team.json':b.sha}};rememberSession();adminStatus();if(!studioDirty){if(a.json)data=validateCatalog(a.json);if(b.json)team=validateTeam(b.json);renderAll()}if(studioDialog().open)openStudio(studioTab)}catch(e){gh=null;adminStatus();toast('Не удалось восстановить GitHub: '+e.message,'error')}
}
document.addEventListener('DOMContentLoaded',restoreStudioSession,{once:true});
document.addEventListener('click',e=>{const d=e.target;if(d instanceof HTMLDialogElement&&d.open){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)(d.id==='studioDialog'?closeStudio():d.id==='projectDialog'?closeProject():d.close())}});
document.addEventListener('close',e=>{if(e.target.matches?.('.studio-preview-dialog,.lightbox'))e.target.remove()},true);

document.getElementById('quickNewProject')?.addEventListener('click',quickNewProject);

function studioFilePicker(id,title,image,multiple){return `<div class="studio-file-picker" data-picker="${id}"><strong>${title}</strong><div class="studio-file-drop" tabindex="0" role="button" aria-label="${title}: выбрать файлы"><span class="studio-file-symbol">${icon(image?'photo':'upload',24)}</span><strong>Выберите или перетащите ${multiple?'файлы':'файл'}</strong><small>${image?'PNG, JPG, WebP, GIF · до 5 МБ':'ZIP, JAR, EXE, RAR, 7Z, MSI, APK, CRX, XPI · до 2 ГиБ (через Releases)'}</small></div><input type="file" hidden accept="${image?'image/png,image/jpeg,image/webp,image/gif':'.zip,.jar,.exe,.rar,.7z,.msi,.apk,.crx,.xpi'}" ${multiple?'multiple':''}><small class="studio-public-note">Выбор файла запускает загрузку. Файл может стать публичным до публикации каталога.</small><div class="studio-file-status" aria-live="polite"></div><div id="${id}Attachments"></div></div>`}
function studioImageField(id,title,value){return `<div>${studioFilePicker(id,title,true,false)}<img class="studio-image-preview" data-preview="${id}" ${value?'src="'+esc(imageURL(value))+'"':'hidden'} alt=""><label>Или ссылка<input name="${id}" type="url" value="${escField(value)}" placeholder="https://…"></label></div>`}
function bindStudioPicker(form,id,image,multiple,onDone){const root=form.querySelector('[data-picker="'+id+'"]');if(!root)return;const input=root.querySelector('input'),zone=root.querySelector('.studio-file-drop'),status=root.querySelector('.studio-file-status');let busy=false;
 const run=async files=>{if(busy||form.dataset.uploading||!files.length)return;if(!gh)return toast('Сначала подключите GitHub','error');const selected=Array.from(files);if(!multiple&&selected.length!==1)return toast('Выберите один файл','error');if(selected.length>10)return toast('Не более 10 файлов за раз','error');const video=id==='projectVideo';const valid=f=>f.size>0&&f.size<=(image?5:video?20:2048)*1048576-1&&(video?/\.mp4$/i.test(f.name):image?/^image\/(png|jpeg|webp|gif)$/.test(f.type):/\.(zip|jar|exe|rar|7z|msi|apk|crx|xpi)$/i.test(f.name));if(!selected.every(valid))return toast('Неподдерживаемый тип или размер файла','error');const session=gh;busy=true;form.dataset.uploading='1';zone.setAttribute('aria-disabled','true');let count=0;try{for(const file of selected){if(gh!==session||!form.isConnected)throw Error('Сессия или форма изменилась');status.textContent='Загрузка '+(count+1)+' из '+selected.length+' · '+file.name;if(!image&&!video&&file.size>20*1048576){const url=await studioLargeUpload(session,file,status);if(gh!==session||!form.isConnected)throw Error('Файл загружен, но форма закрыта');onDone([{name:file.name,url,size:(file.size/1048576).toFixed(2)+' МБ'}]);count++;continue}const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));if(gh!==session||!form.isConnected)throw Error('Сессия или форма изменилась');const path=(image?'assets/studio/':video?'assets/video/':'builds/')+Date.now()+'-'+Math.random().toString(36).slice(2,9)+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const result=await githubApi(session.repo+'/contents/'+path,{method:'PUT',body:JSON.stringify({message:'Studio: upload '+(image?'image':'build'),content:btoa(binary),branch:session.branch})},session.token);if(gh!==session||!form.isConnected)throw Error('Файл загружен, но форма закрыта');onDone([{name:file.name,url:result.content.download_url,size:(file.size/1048576).toFixed(2)+' МБ'}]);count++}status.textContent='Загружено: '+count+' из '+selected.length;toast('Файлы загружены. Сохраните проект.','success')}catch(e){status.textContent='Загружено: '+count+'; '+e.message;toast(e.message,'error')}finally{busy=false;delete form.dataset.uploading;zone.removeAttribute('aria-disabled');input.value=''}};
 zone.onclick=()=>{if(!busy)input.click()};zone.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!busy)input.click()}};input.onchange=()=>run(input.files);zone.ondragover=e=>{e.preventDefault();zone.classList.add('dragging')};zone.ondragleave=()=>zone.classList.remove('dragging');zone.ondrop=e=>{e.preventDefault();zone.classList.remove('dragging');run(e.dataTransfer.files)};
}

async function studioLargeUpload(session,file,status){
 const tag='slopers-build-'+Date.now()+'-'+crypto.randomUUID();
 const release=await githubApi(session.repo+'/releases',{method:'POST',body:JSON.stringify({tag_name:tag,target_commitish:session.branch,name:file.name,body:'Файл сборки SLOPERS Studio',draft:true,prerelease:true})},session.token);
 const base=session.repo+'/releases/'+release.id;
 const check=()=>{if(gh!==session)throw Error('Сессия изменилась')};
 try{
 const url=new URL(release.upload_url.split('{')[0]);if(url.origin!=='https://uploads.github.com')throw Error('Неверный адрес загрузки');
 const name=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');url.searchParams.set('name',name);
 const upload=()=>new Promise((resolve,reject)=>{const x=new XMLHttpRequest();x.open('POST',url.href);x.setRequestHeader('Authorization','Bearer '+session.token);x.setRequestHeader('Content-Type','application/octet-stream');x.timeout=30*60*1000;x.upload.onprogress=e=>{if(e.lengthComputable)status.textContent='Загрузка '+file.name+' · '+Math.round(e.loaded/e.total*100)+'%'};x.onerror=()=>reject(Object.assign(Error('Сеть/CORS: браузер не получил ответ uploads.github.com'),{retry:true}));x.ontimeout=()=>reject(Object.assign(Error('Истекло время загрузки'),{retry:true}));x.onabort=()=>reject(Error('Загрузка отменена'));x.onload=()=>{if(x.status!==201)return reject(Object.assign(Error('GitHub upload: HTTP '+x.status),{retry:x.status>=500||x.status===422||x.status===429}));try{resolve(JSON.parse(x.responseText))}catch(e){reject(Object.assign(Error('Не удалось прочитать ответ GitHub'),{retry:true}))}};x.send(file)});
 let asset;
 for(let attempt=0;attempt<3;attempt++){
 check();try{asset=await upload();break}catch(e){if(!e.retry)throw e;
 // A failed response does not prove that the upload failed. Inspect the same draft first.
 const assets=await githubApi(base+'/assets?per_page=100',{},session.token);check();
 asset=assets.find(a=>a.name===name&&a.state==='uploaded'&&a.size===file.size);if(asset)break;
 if(attempt===2)throw e;
 for(const a of assets.filter(a=>a.name===name&&a.state==='starter')){check();const r=await fetch('https://api.github.com/repos/'+session.repo+'/releases/assets/'+a.id,{method:'DELETE',headers:{Authorization:'Bearer '+session.token,Accept:'application/vnd.github+json'}});if(!r.ok&&r.status!==404)throw Error('Не удалось очистить незавершённый файл: HTTP '+r.status)}
 status.textContent='Повтор загрузки '+(attempt+2)+' из 3';await new Promise(r=>setTimeout(r,1500*(attempt+1)));
 }}
 if(!asset?.browser_download_url||asset.size!==file.size)throw Error('GitHub не подтвердил размер файла');
 check();try{await githubApi(base,{method:'PATCH',body:JSON.stringify({draft:false,prerelease:true,make_latest:'false'})},session.token)}catch(e){const current=await githubApi(base,{},session.token);if(current.draft!==false)throw e}return asset.browser_download_url;
 }catch(e){throw Error(e.message+'; релиз '+tag+' сохранён для проверки: GitHub → Releases. Не создавайте повторный релиз вручную, пока не проверите этот.')}
}

function resolveCatalogConflict(file,remote,local){return new Promise(resolve=>{
 const d=document.createElement('dialog');d.className='studio-preview-dialog conflict-dialog';
 d.innerHTML=`<div class="dialog-shell"><h2>Изменения в ${esc(file)}</h2><p>GitHub и локальный каталог различаются или исходная версия неизвестна. Проверьте обе версии. Кнопка «Опубликовать локальную версию» подтверждает замену этого файла. Резервная копия необязательна.</p><div class="conflict-grid"><label>GitHub<textarea readonly></textarea></label><label>Локально<textarea readonly></textarea></label></div><div class="studio-form-actions"><button data-backup class="secondary-button">Скачать обе версии</button><button data-cancel class="secondary-button">Отмена</button><button data-apply class="primary-button">Опубликовать локальную версию</button></div></div>`;
 const removed=Array.isArray(remote)&&Array.isArray(local)?remote.filter(x=>!local.some(y=>y.name===x.name)).map(x=>x.name):[];if(removed.length){const note=document.createElement('p');note.textContent='Будут удалены из каталога: '+removed.join(', ');d.querySelector('.conflict-grid').before(note);}
 const fields=d.querySelectorAll('textarea');fields[0].value=JSON.stringify(remote,null,2);fields[1].value=JSON.stringify(local,null,2);
 let accepted=false;d.addEventListener('close',()=>{d.remove();resolve(accepted)},{once:true});
 d.querySelector('[data-cancel]').onclick=()=>d.close();d.querySelector('[data-apply]').onclick=()=>{accepted=true;d.close()};
 d.querySelector('[data-backup]').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({file,remote,local},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='slopers-conflict-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 document.body.append(d);d.showModal();
})}

// Постоянная плашка: что ещё не видно посетителям
function saveBar(){
  let bar=document.getElementById('saveBar');
  if(!bar){bar=document.createElement('div');bar.id='saveBar';bar.setAttribute('role','status');bar.append(document.createElement('span'),document.createElement('button'));bar.lastChild.className='primary-button';document.body.append(bar);}
  bar.hidden=!studioDirty;
  bar.firstChild.textContent='Есть изменения или черновики, которые видны только в этом браузере';
  bar.lastChild.textContent=gh?'Опубликовать':'Подключить GitHub';
  bar.lastChild.onclick=()=>gh?publishStudioPreview():openStudio('settings');
}
saveBar();
for(const type of ['input','change'])document.addEventListener(type,e=>e.target.closest?.('#studioProjectForm,#studioReleaseForm,#studioTeamForm')?.classList.add('unsaved'),true);

// Живой предпросмотр: справа показывает, как проект будет выглядеть на сайте
function livePreview(form,original){
  let wrap=form.parentElement;
  if(!wrap.classList.contains('preview-wrap')){
    wrap=document.createElement('div');wrap.className='preview-wrap';
    const toggle=document.createElement('button');toggle.type='button';toggle.className='secondary-button preview-toggle';
    const aside=document.createElement('aside');aside.className='live-preview';aside.setAttribute('aria-label','Предпросмотр проекта');
    aside.innerHTML='<div><h3>Так проект будет выглядеть</h3><div class="preview-card" inert></div><div class="preview-video"></div><h3>Описание на странице</h3><div class="preview-text project-description"></div></div>';
    form.before(toggle,wrap);wrap.append(form,aside);
    const set=open=>{wrap.classList.toggle('open',open);aside.inert=!open;toggle.textContent=open?'Скрыть предпросмотр':'Показать предпросмотр';toggle.setAttribute('aria-expanded',open)};
    set(false);toggle.onclick=()=>set(!wrap.classList.contains('open'));
    if(matchMedia('(min-width:1100px)').matches)setTimeout(()=>set(true),120);
  }
  const trailer=form.elements.trailer.closest('label');trailer.classList.add('wide');trailer.firstChild.textContent='Трейлер или видео (YouTube, Rutube, MP4)';form.querySelector('.studio-file-grid').before(trailer);
  trailer.insertAdjacentHTML('afterend',studioFilePicker('projectVideo','Или загрузите видео MP4',false,false));
  const vp=form.querySelector('[data-picker="projectVideo"]');vp.classList.add('wide');
  vp.querySelector('input').accept='video/mp4';vp.querySelector('.studio-file-drop small').textContent='MP4 · до 20 МБ';
  bindStudioPicker(form,'projectVideo',false,false,items=>{form.elements.trailer.value=items[0].url;form.elements.trailer.dispatchEvent(new Event('input',{bubbles:true}))});
  if(form.classList.contains('is-new')){
    const step=(el,text)=>{const h=document.createElement('h4');h.className='form-step wide';h.textContent=text;el.before(h)};
    const title=form.elements.name.closest('label');title.classList.add('wide');
    step(title,'1. О проекте');step(trailer,'2. Видео и обложка');
    step(form.querySelector('[data-picker="projectBuild"]').parentElement,'3. Файлы игры (можно позже)');
    form.elements.name.placeholder='Например, Absolute Chaos';
    form.elements.description.placeholder='Что это за игра и чем она интересна? Пары предложений достаточно.';
    form.elements.description.rows=5;
  }
  const platforms=form.elements.platforms,chips=document.createElement('span');chips.className='chips';
  for(const name of ['Windows','Android','Web','Minecraft Java','Roblox']){
    const b=document.createElement('button');b.type='button';b.textContent='+ '+name;
    b.onclick=e=>{e.preventDefault();const list=platforms.value.split(',').map(v=>v.trim()).filter(Boolean);if(!list.includes(name))list.push(name);platforms.value=list.join(', ');platforms.dispatchEvent(new Event('input',{bubbles:true}))};
    chips.append(b);
  }
  platforms.closest('label').after(chips);chips.classList.add('wide');
  const draw=()=>{
    const v=n=>form.elements[n]?.value||'';
    const p={...original,name:v('name').trim()||'Название проекта',accent:v('accent'),category:v('category'),platforms:v('platforms'),summary:v('summary'),description:v('description'),cover:v('cover'),banner:v('banner'),releases:original.releases||[]};
    wrap.querySelector('.preview-card').innerHTML=projectCard(p,0);
    const box=wrap.querySelector('.preview-video'),url=v('trailer').trim();if(box.dataset.url!==url){box.dataset.url=url;box.innerHTML=videoEmbed(url)||(url?'<p>Эту ссылку не получится показать как видео.</p>':'');}
    wrap.querySelector('.preview-text').innerHTML=projectDescription(p.description);
  };
  form.oninput=form.onchange=draw;draw();
}

function folderControls(form){
  const picker=form.querySelector('[data-picker="projectShots"]').parentElement,list=form.elements.shots.closest('label');
  const box=document.createElement('div');box.className='wide';
  box.innerHTML='<label>Папка для новых картинок и GIF<input class="folder-name" value="Скриншоты" maxlength="40"></label><span class="chips"></span>';
  for(const name of ['Скриншоты','GIF','Арты','Персонажи']){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>box.querySelector('input').value=name;box.querySelector('.chips').append(b);}
  list.firstChild.textContent='Галерея: строка «# Название» начинает папку, ниже ссылки';
  if(form.classList.contains('is-new'))form.querySelector('.studio-file-grid').after(box,picker,list);else picker.before(box);
}
function addToFolder(form,urls){
  const name=form.querySelector('.folder-name').value.trim()||'Скриншоты';
  const lines=form.elements.shots.value.split('\n').filter(l=>l.trim());
  let start=lines.findIndex(l=>l.trim().startsWith('#')&&l.trim().slice(1).trim()===name);
  if(start<0){if(name==='Скриншоты'){lines.unshift(...urls);form.elements.shots.value=lines.join('\n');return;}lines.push('# '+name,...urls);}
  else{let end=start+1;while(end<lines.length&&!lines[end].trim().startsWith('#'))end++;lines.splice(end,0,...urls);}
  form.elements.shots.value=lines.join('\n');
}
