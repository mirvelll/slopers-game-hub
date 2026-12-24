'use strict';
let gh=null;
const note=m=>{const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=m;(document.querySelector('dialog[open]')||document.body).append(t);setTimeout(()=>t.remove(),4000)};
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
$('games').innerHTML='<div class="skel"></div>'.repeat(3);

const baseRender=render;
render=()=>{baseRender();$('games').querySelectorAll('[data-project]').forEach(b=>{const p=data[b.dataset.project],c=b.closest('.card');
 if(!adminMode&&(p.draft||(p.archived&&filter!=='Закрытые')))return c.remove();
 if(/^#[0-9a-f]{6}$/i.test(p.accent))c.style.setProperty('--a',p.accent);
 if(p.draft||p.archived)c.querySelector('.tag').textContent=p.draft?'Черновик':'Архив'})};

const link=(u,t)=>safe(u)?`<a href="${esc(safe(u))}" target="_blank" rel="noopener noreferrer">${t}</a>`:'';
function extras(p){const block=(t,v)=>v?`<h3>${t}</h3><p style="white-space:pre-line">${esc(v)}</p>`:'';
 return `<div class="shots">${String(p.shots||'').split('\n').map(u=>safe(u.trim())).filter(Boolean).map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer"><img loading="lazy" src="${esc(u)}" alt="Скриншот"></a>`).join('')}</div>
 ${block('Платформы',p.platforms)}${block('Системные требования',p.requirements)}${block('Roadmap',p.roadmap)}
 <div class="actions">${link(p.trailer,'▶ Трейлер')} ${link(p.bugs,'Сообщить о баге')}</div>
 ${p.releases.filter(r=>r.sha).map(r=>`<p class="hash">${esc(r.version)}: ${esc(r.sha)}</p>`).join('')}`}
function enrich(p){$('detail').insertAdjacentHTML('beforeend',extras(p)+'<button id="copy">Копировать ссылку</button>');
 $('copy').onclick=()=>navigator.clipboard.writeText(location.href.split('#')[0]+'#game='+encodeURIComponent(p.name)).then(()=>note('Ссылка скопирована'),()=>note('Не удалось скопировать'))}
$('games').addEventListener('click',e=>{const i=e.target.dataset.project;if(i!==undefined)enrich(data[i])});

renderTeam=()=>{$('team').innerHTML=team.map(t=>{const h=data.filter(p=>!p.draft&&!p.archived).flatMap(p=>p.releases.filter(r=>r.author===t.name).map(r=>({p,r}))).sort((a,b)=>b.r.date.localeCompare(a.r.date));
 return `<article class="profile">${safe(t.banner)?`<img class="banner" src="${esc(safe(t.banner))}" alt="">`:''}<div class="avatar">${safe(t.avatar)?`<img src="${esc(safe(t.avatar))}" alt="">`:esc(t.name.slice(0,2).toUpperCase())}</div><h3>${esc(t.name)}</h3><span class="tag">${esc(t.role)}</span><p class="muted">${esc(t.bio)}</p>${link(t.social,'Соцсети')}<p>Проектов: ${new Set(h.map(x=>x.p)).size} · Сборок: ${h.length}</p>${h.slice(0,3).map(x=>`<small>${esc(x.r.date)} ${esc(x.p.name)} ${esc(x.r.version)}</small><br>`).join('')}</article>`}).join('')};

const studio=document.createElement('dialog');studio.id='studio';document.body.append(studio);
const P=[['name','Название'],['description','Описание',1],['cover','Обложка'],['trailer','Трейлер (HTTPS)'],['bugs','Баг-репорты (HTTPS)'],['platforms','Платформы'],['shots','Скриншоты: одна HTTPS-ссылка на строку',1],['requirements','Системные требования',1],['roadmap','Roadmap',1]];
const T=[['name','Имя'],['role','Роль'],['bio','О себе',1],['avatar','Аватар'],['banner','Баннер'],['social','Соцсеть (HTTPS)']];
const fields=(list,o)=>list.map(([k,l,m])=>`<label>${l}${m?`<textarea name="${k}">${esc(o[k]||'')}</textarea>`:`<input name="${k}" value="${esc(o[k]||'')}" ${k==='name'?'required':''} ${['cover','avatar','banner','trailer','bugs','social'].includes(k)?'type="url"':''}>`}${['cover','avatar','banner','shots'].includes(k)?`<span class="upload-row"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-image-for="${k}" aria-label="Загрузить ${l.toLowerCase()}"><small>Загрузить изображение в подключённый GitHub-репозиторий (до 1 МБ)</small></span>`:''}</label>`).join('');
const opts=(a,n)=>a.map((x,i)=>`<option value="${i}">${esc(x.name)}</option>`).join('')+`<option value="-1">${n}</option>`;

let studioTab='projects',releaseProjectIndex=0;
function openStudio(tab=studioTab){if(typeof tab!=='string')tab=studioTab;studioTab=tab;adminMode=true;document.body.classList.add('admin-mode');
 studio.innerHTML=`<div class="studio-shell"><header class="studio-header"><div><span class="studio-eyebrow">SLOPERS / WORKSPACE</span><h2>Studio</h2><p>Управление каталогом, командой и публикацией</p></div><button id="x" class="studio-close" aria-label="Закрыть Studio">✕</button></header>
 <p class="studio-connection ${gh?'is-connected':''}"><span class="status-dot"></span>${gh?'Подключено к '+esc(gh.repo):'Локальный режим · изменения пока видны только в этом браузере'}</p>
 <div class="studio-metrics"><article><small>Проекты</small><strong>${data.filter(p=>!p.draft&&!p.archived).length}</strong><span>опубликованные</span></article><article><small>Черновики</small><strong>${data.filter(p=>p.draft).length}</strong><span>локальные</span></article><article><small>Версии</small><strong>${data.reduce((n,p)=>n+p.releases.length,0)}</strong><span>в каталоге</span></article></div>
 <nav class="studio-tabs" aria-label="Разделы Studio">${[['projects','Проекты'],['releases','Версии'],['team','Команда'],['publish','Публикация']].map(([id,title])=>`<button type="button" data-studio-tab="${id}" class="${studioTab===id?'active':''}">${title}</button>`).join('')}</nav>
 <section class="studio-section ${studioTab==='projects'?'active':''}" data-studio-section="projects"><div class="studio-section-head"><div><h3>Каталог проектов</h3><p>Карточки, категории, изображения и публичность</p></div><select id="ps" aria-label="Выбрать проект">${opts(data,'＋ Новый проект')}</select></div><form id="pf" class="studio-form"></form></section>
 <section class="studio-section ${studioTab==='releases'?'active':''}" data-studio-section="releases"><div class="studio-section-head"><div><h3>Версии и сборки</h3><p>Добавляйте, редактируйте и удаляйте записи релизов</p></div><select id="rps" aria-label="Проект версии">${data.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join('')||'<option value="-1">Нет проектов</option>'}</select></div><form id="rf" class="studio-form"></form></section>
 <section class="studio-section ${studioTab==='team'?'active':''}" data-studio-section="team"><div class="studio-section-head"><div><h3>Профили разработчиков</h3><p>Биография, ссылки и изображения команды</p></div><select id="ts" aria-label="Выбрать разработчика">${opts(team,'＋ Новый разработчик')}</select></div><form id="tf" class="studio-form"></form></section>
 <section class="studio-section ${studioTab==='publish'?'active':''}" data-studio-section="publish"><div class="studio-section-head"><div><h3>GitHub и публикация</h3><p>Токен используется только в памяти этой вкладки и не сохраняется</p></div></div>
 <form id="conn" class="studio-connect"><label>Репозиторий<input name="repo" placeholder="владелец/репозиторий" value="${esc(gh?.repo||store('slopers-repo')||guess())}" required></label><label>Fine-grained токен<input name="token" type="password" placeholder="Contents: Read and write" autocomplete="off" required></label><button class="primary">Проверить и подключить</button></form>
 <div class="studio-actions"><button id="ver">＋ Добавить сборку</button><button id="rel">Импорт из GitHub Releases</button><button id="pub" class="primary">Опубликовать изменения</button><button id="draft">Загрузить локальную копию</button><button id="bak">Скачать games.json</button></div><div id="rels" class="studio-release-list"></div>
 <p class="studio-security">Публикация использует проверку прав GitHub и проверяет, не изменились ли games.json/team.json с момента подключения. Черновики не попадут в общий каталог.</p></section></div>`;
 studio.querySelectorAll('[data-studio-tab]').forEach(b=>b.onclick=()=>{studioTab=b.dataset.studioTab;studio.querySelectorAll('[data-studio-tab]').forEach(x=>x.classList.toggle('active',x===b));studio.querySelectorAll('[data-studio-section]').forEach(x=>x.classList.toggle('active',x.dataset.studioSection===studioTab))});
 const pick=()=>{const i=+$('ps').value,p=data[i]||{};$('pf').innerHTML=fields(P,p)+`<div class="studio-field-grid"><label>Категория<select name="category">${['В разработке','Релиз','Закрытые'].map(c=>`<option ${p.category===c?'selected':''}>${c}</option>`).join('')}</select></label><label>Цвет акцента<input type="color" name="accent" value="${esc(/^#[0-9a-f]{6}$/i.test(p.accent||'')?p.accent:'#7953dd')}"></label></div><div class="studio-checks"><label><input type="checkbox" name="featured" ${p.featured?'checked':''}>На главной витрине</label><label><input type="checkbox" name="draft" ${p.draft?'checked':''}>Черновик</label><label><input type="checkbox" name="archived" ${p.archived?'checked':''}>В архиве</label></div><div class="actions"><button class="primary">Сохранить проект</button><button type="button" id="pre">Предпросмотр</button>${i>=0?'<button type="button" id="del" class="danger">Удалить проект</button>':''}</div>`;
  const read=()=>{const f=Object.fromEntries(new FormData($('pf')));return{releases:[],emoji:'🎮',...p,...f,name:String(f.name||'').trim(),featured:!!f.featured,draft:!!f.draft,archived:!!f.archived,...(f.archived?{category:'Закрытые'}:{})}};
  $('pre').onclick=()=>{const q=read();$('detail').innerHTML=`<button onclick="detail.close()">✕</button><h2>${esc(q.name)}</h2><p>${esc(q.description)}</p>`+extras(q);$('detail').showModal()};
  $('del')?.addEventListener('click',()=>{if(confirm('Удалить проект вместе со списком его версий?')){data.splice(i,1);save();render();openStudio('projects')}});
  $('pf').onsubmit=e=>{e.preventDefault();const q=read();if(!q.name||data.some((x,j)=>j!==i&&x.name.toLowerCase()===q.name.toLowerCase()))return note('Нужно уникальное название');if(i<0)data.push(q);else data[i]=q;save();render();openStudio('projects');note('Проект сохранён локально')};
  bindImageUploads($('pf'))};
 const dev=()=>{const i=+$('ts').value,t=team[i]||{};$('tf').innerHTML=fields(T,t)+`<div class="actions"><button class="primary">Сохранить профиль</button>${i>=0?'<button type="button" id="delTeam" class="danger">Удалить профиль</button>':''}</div>`;
  $('delTeam')?.addEventListener('click',()=>{if(confirm('Удалить профиль разработчика?')){team.splice(i,1);store('slopers-team',JSON.stringify(team));renderTeam();openStudio('team')}});
  $('tf').onsubmit=e=>{e.preventDefault();const t=Object.fromEntries(new FormData(e.target));t.name=String(t.name||'').trim();if(!t.name)return note('Укажите имя разработчика');if(team.some((x,j)=>j!==i&&x.name.toLowerCase()===t.name.toLowerCase()))return note('Имя разработчика должно быть уникальным');if(i<0)team.push(t);else team[i]={...team[i],...t};store('slopers-team',JSON.stringify(team));renderTeam();openStudio('team');note('Профиль сохранён локально')};
  bindImageUploads($('tf'))};
 const releaseProject=()=>{const p=data[+$('rps').value];if(!p){$('rf').innerHTML='<p class="muted">Сначала создайте проект.</p>';return}const idx=$('rs')?Number($('rs').value):-1,r=p.releases[idx]||{};$('rf').innerHTML=`<label>Запись<select id="rs"><option value="-1">＋ Новая версия</option>${p.releases.map((x,j)=>`<option value="${j}">${esc(x.version||'Без названия')} · ${esc(x.date||'')}</option>`).join('')}</select></label><div class="studio-field-grid"><label>Версия<input name="version" value="${esc(r.version||'')}" required placeholder="Pre Alpha 0.1.4"></label><label>Дата<input name="date" type="date" value="${esc(r.date||new Date().toISOString().slice(0,10))}" required></label><label>Автор<select name="author">${[...new Set([...team.map(x=>x.name),r.author||'Команда SLOPERS'])].map(n=>`<option ${r.author===n?'selected':''}>${esc(n)}</option>`).join('')}</select></label><label>Ссылка на сборку (HTTPS)<input name="url" type="url" value="${esc(r.url||'')}" placeholder="https://…"></label></div><label>Что нового<textarea name="notes" rows="5" required>${esc(r.notes||'')}</textarea></label><div class="actions"><button class="primary">${idx<0?'Добавить версию':'Сохранить версию'}</button>${idx>=0?'<button type="button" id="delRelease" class="danger">Удалить версию</button>':''}</div>`;
  $('rs').onchange=()=>releaseProject();$('rf').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),version=f.version.trim();if(p.releases.some((x,j)=>j!==idx&&x.version.toLowerCase()===version.toLowerCase()))return note('Такая версия уже есть у проекта');const q={...r,...f,version,notes:f.notes.trim()};if(idx<0)p.releases.unshift(q);else p.releases[idx]=q;save();render();openStudio('releases');note('Версия сохранена локально')};
  $('delRelease')?.addEventListener('click',()=>{if(confirm('Удалить эту версию?')){p.releases.splice(idx,1);save();render();openStudio('releases')}});
 };
 $('ps').onchange=pick;$('ts').onchange=dev;if(releaseProjectIndex>=data.length)releaseProjectIndex=0;$('rps').value=String(releaseProjectIndex);$('rps').onchange=()=>{releaseProjectIndex=Number($('rps').value);releaseProject()};pick();dev();releaseProject();
 $('x').onclick=()=>studio.close();$('conn').onsubmit=connect;$('pub').onclick=publish;$('rel').onclick=releases;$('bak').onclick=()=>$('export').click();
 $('ver').onclick=()=>{studio.close();authors();$('editor').showModal()};
 $('draft').onclick=()=>{if(!confirm('Заменить каталог копией из этого браузера? Она может быть старее общей.'))return;try{data=validate(JSON.parse(store('slopers-v1')));render();openStudio('projects');note('Локальные правки загружены')}catch{note('Локальных правок нет')}};
 if(!studio.open)studio.showModal();render()}

async function bindImageUploads(form){form.querySelectorAll('[data-image-for]').forEach(input=>input.onchange=async()=>{const file=input.files[0];if(!file)return;if(!gh){input.value='';return note('Для загрузки изображения сначала подключите GitHub в разделе «Публикация»')}if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>1024*1024){input.value='';return note('Допустимы PNG, JPEG, WebP или GIF размером до 1 МБ')}input.disabled=true;try{const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));const base64=btoa(binary),ext={ 'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif'}[file.type],path=`assets/studio/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`,apiPath=gh.repo+'/contents/'+path.split('/').map(encodeURIComponent).join('/');await api(apiPath,{method:'PUT',body:JSON.stringify({message:'Studio: загрузка изображения',content:base64,branch:gh.branch})});const url=`https://raw.githubusercontent.com/${gh.repo}/${encodeURIComponent(gh.branch)}/${path.split('/').map(encodeURIComponent).join('/')}`,field=form.elements.namedItem(input.dataset.imageFor);if(input.dataset.imageFor==='shots')field.value=[field.value.trim(),url].filter(Boolean).join('\n');else field.value=url;note('Изображение загружено в GitHub; сохраните карточку, чтобы добавить его в каталог')}catch(err){note(err.message)}finally{input.disabled=false;input.value=''}})}
const authors=()=>{$('form').elements.author.innerHTML=[...team.map(t=>t.name),'Команда SLOPERS'].map(n=>`<option>${esc(n)}</option>`).join('')};
const guess=()=>location.hostname.endsWith('.github.io')?location.hostname.split('.')[0]+'/'+(location.pathname.split('/')[1]||location.hostname):'';

async function api(path,opt={},token=gh?.token){const r=await fetch('https://api.github.com/repos/'+path,{...opt,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token}});
 if(!r.ok)throw Object.assign(Error({401:'Неверный токен',403:'Нет прав или превышен лимит',404:'Не найдено или нет доступа',409:'Каталог изменён другим разработчиком, подключитесь заново'}[r.status]||'Ошибка GitHub '+r.status),{status:r.status});return r.json()}
const b64=s=>btoa(Array.from(new TextEncoder().encode(s),c=>String.fromCharCode(c)).join(''));
const unb64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function remote(repo,file,token){try{const f=await api(repo+'/contents/'+file,{},token);return{sha:f.sha,json:JSON.parse(unb64(f.content))}}catch(e){if(e.status===404)return{};throw e}}
async function connect(e){e.preventDefault();const f=new FormData(e.target),repo=f.get('repo').trim(),token=f.get('token').trim();
 try{if(!/^[\w.-]+\/[\w.-]+$/.test(repo))throw Error('Формат: владелец/репозиторий');
  const info=await api(repo,{},token);if(!info.permissions?.push)throw Error('У аккаунта нет права записи');
  const g=await remote(repo,'games.json',token),t=await remote(repo,'team.json',token);
  if(g.json){let saved=[];try{saved=validate(JSON.parse(store('slopers-v1')))}catch{}const d=[...data,...saved].filter((p,i,a)=>p.draft&&a.findIndex(x=>x.name===p.name)===i&&!g.json.some(q=>q.name===p.name));data=validate(g.json).concat(d)}
  if(t.json)team=t.json;
  gh={repo,token,branch:info.default_branch,sha:{'games.json':g.sha,'team.json':t.sha}};store('slopers-repo',repo);openStudio();note('Доступ подтверждён')}catch(err){note(err.message)}}
async function publish(){if(!gh)return note('Сначала подключите GitHub');if(!confirm('Опубликовать каталог и профили? Черновики останутся только в этом браузере.'))return;$('pub').disabled=true;
 const R=gh.repo,post=(path,body,method='POST')=>api(R+path,{method,body:JSON.stringify(body)});
 try{const head=(await api(R+'/git/ref/heads/'+gh.branch)).object.sha;
  for(const f of ['games.json','team.json'])if((await remote(R,f+'?ref='+head,gh.token)).sha!==gh.sha[f])throw Error('Каталог изменён другим разработчиком. Подключитесь заново и повторите правки');
  const base=(await api(R+'/git/commits/'+head)).tree.sha;
  const tree=await post('/git/trees',{base_tree:base,tree:[['games.json',data.filter(p=>!p.draft)],['team.json',team]].map(([path,o])=>({path,mode:'100644',type:'blob',content:JSON.stringify(o,null,2)}))});
  const commit=await post('/git/commits',{message:'Studio: обновление каталога',tree:tree.sha,parents:[head]});
  await post('/git/refs/heads/'+gh.branch,{sha:commit.sha,force:false},'PATCH');
  for(const f in gh.sha)gh.sha[f]=tree.tree.find(x=>x.path===f)?.sha;
  note('Опубликовано одним коммитом. Pages обновится через несколько минут')}catch(e){note(e.status===422?'Ветка изменилась или защищена. Подключитесь заново':e.message)}$('pub').disabled=false}
async function releases(){if(!gh)return note('Сначала подключите GitHub');
 try{const list=(await api(gh.repo+'/releases?per_page=20')).filter(r=>!r.draft).flatMap(r=>r.assets.map(a=>({r,a})));
  $('rels').innerHTML=list.map((x,i)=>`<button data-i="${i}">${esc(x.r.tag_name)}: ${esc(x.a.name)}</button>`).join('')||'Релизов с файлами нет. '+link('https://github.com/'+gh.repo+'/releases/new','Создать релиз');
  $('rels').onclick=e=>{const x=list[e.target.dataset.i];if(!x)return;studio.close();authors();const f=$('form').elements;f.version.value=x.r.tag_name;f.url.value=x.a.browser_download_url;f.notes.value=x.r.body||x.r.name||x.r.tag_name;pendingSha={url:x.a.browser_download_url,sha:x.a.digest};$('editor').showModal()}}catch(e){note(e.message)}}
let pendingSha;
$('form').addEventListener('submit',()=>{if(pendingSha?.sha)data.forEach(p=>p.releases.forEach(r=>{if(r.url===pendingSha.url)r.sha=pendingSha.sha}));save()});

$('admin').onclick=$('teamedit').onclick=openStudio;
const out=$('logout').onclick;$('logout').onclick=()=>{gh=null;studio.close();studio.innerHTML='';$('detail').close();$('detail').innerHTML='';$('rels')?.remove();out();$('admin').textContent='⚙ Studio';render()};
$('admin').textContent='⚙ Studio';
init();loadTeam();
