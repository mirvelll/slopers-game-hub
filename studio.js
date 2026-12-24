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

const studio=document.createElement('dialog');document.body.append(studio);
const P=[['name','Название'],['description','Описание'],['cover','Обложка (HTTPS)'],['trailer','Трейлер (HTTPS)'],['bugs','Баг-репорты (HTTPS)'],['platforms','Платформы'],['shots','Скриншоты: по ссылке на строку',1],['requirements','Системные требования',1],['roadmap','Roadmap',1]];
const T=[['name','Имя'],['role','Роль'],['bio','О себе'],['avatar','Аватар (HTTPS)'],['banner','Баннер (HTTPS)'],['social','Соцсеть (HTTPS)']];
const fields=(list,o)=>list.map(([k,l,m])=>`<label>${l}${m?`<textarea name="${k}">${esc(o[k])}</textarea>`:`<input name="${k}" value="${esc(o[k])}" ${k==='name'?'required':''}>`}</label>`).join('');
const opts=(a,n)=>a.map((x,i)=>`<option value="${i}">${esc(x.name)}</option>`).join('')+`<option value="-1">${n}</option>`;

function openStudio(){adminMode=true;document.body.classList.add('admin-mode');
 studio.innerHTML=`<div class="line"><h2>SLOPERS Studio</h2><button id="x">✕</button></div>
 <p class="notice">${gh?'Подключено к '+esc(gh.repo):'Локальный режим: общий каталог не изменяется. Для публикации нужен GitHub-токен с правом записи.'}</p>
 <form id="conn"><input name="repo" placeholder="владелец/репозиторий" value="${esc(gh?.repo||store('slopers-repo')||guess())}" required><input name="token" type="password" placeholder="Fine-grained токен (не сохраняется)" autocomplete="off" required><button>Подключить</button></form>
 <div class="tools3"><button id="ver">＋ Версия</button><button id="rel">Взять из GitHub Releases</button><button id="pub" class="primary">Опубликовать на сайт</button><button id="draft">Вернуть локальные правки</button><button id="bak">Бэкап games.json</button></div><div id="rels"></div>
 <label>Проект<select id="ps">${opts(data,'＋ Новый проект')}</select></label><form id="pf"></form>
 <label>Разработчик<select id="ts">${opts(team,'＋ Новый разработчик')}</select></label><form id="tf"></form>`;
 const pick=()=>{const p=data[$('ps').value]||{};$('pf').innerHTML=fields(P,p)+`<label>Категория<select name="category">${['В разработке','Релиз','Закрытые'].map(c=>`<option ${p.category===c?'selected':''}>${c}</option>`).join('')}</select></label><label>Акцент<input type="color" name="accent" value="${esc(p.accent||'#7953dd')}"></label><label><input type="checkbox" name="featured" ${p.featured?'checked':''}>Первым на витрине</label><label><input type="checkbox" name="draft" ${p.draft?'checked':''}>Черновик</label><label><input type="checkbox" name="archived" ${p.archived?'checked':''}>В архиве</label><div class="actions"><button class="primary">Сохранить проект</button><button type="button" id="pre">Предпросмотр</button><button type="button" id="del">Удалить</button></div>`;
  const read=()=>{const f=Object.fromEntries(new FormData($('pf')));return{releases:[],emoji:'🎮',...p,...f,name:f.name.trim(),featured:!!f.featured,draft:!!f.draft,archived:!!f.archived,...(f.archived?{category:'Закрытые'}:{})}};
  $('pre').onclick=()=>{const q=read();$('detail').innerHTML=`<button onclick="detail.close()">✕</button><h2>${esc(q.name)}</h2><p>${esc(q.description)}</p>`+extras(q);$('detail').showModal()};
  $('del').onclick=()=>{const i=+$('ps').value;if(i>=0&&confirm('Удалить проект?')){data.splice(i,1);save();render();openStudio()}};
  $('pf').onsubmit=e=>{e.preventDefault();const q=read(),i=+$('ps').value;if(!q.name||data.some((x,j)=>j!==i&&x.name.toLowerCase()===q.name.toLowerCase()))return note('Нужно уникальное название');if(i<0)data.push(q);else data[i]=q;save();render();openStudio();note('Проект сохранён локально')}};
 const dev=()=>{const i=+$('ts').value;$('tf').innerHTML=fields(T,team[i]||{})+'<button>Сохранить профиль</button>';
  $('tf').onsubmit=e=>{e.preventDefault();const t=Object.fromEntries(new FormData(e.target));if(i<0)team.push(t);else team[i]=t;store('slopers-team',JSON.stringify(team));renderTeam();openStudio();note('Профиль сохранён локально')}};
 $('ps').onchange=pick;$('ts').onchange=dev;pick();dev();
 $('x').onclick=()=>studio.close();
 $('conn').onsubmit=connect;$('pub').onclick=publish;$('rel').onclick=releases;$('bak').onclick=()=>$('export').click();
 $('ver').onclick=()=>{studio.close();authors();$('editor').showModal()};
 $('draft').onclick=()=>{if(!confirm('Заменить каталог копией из этого браузера? Она может быть старее общей.'))return;try{data=validate(JSON.parse(store('slopers-v1')));render();openStudio();note('Локальные правки загружены')}catch{note('Локальных правок нет')}};
 if(!studio.open)studio.showModal();render()}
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
const motion=document.createElement('select');motion.setAttribute('aria-label','Анимации');motion.innerHTML='<option value="full">Анимации: все</option><option value="low">Анимации: меньше</option><option value="off">Анимации: выкл</option>';
document.querySelector('aside').append(motion);motion.value=store('slopers-motion')||'full';document.body.dataset.motion=motion.value;
motion.onchange=()=>{document.body.dataset.motion=motion.value;store('slopers-motion',motion.value)};
init();loadTeam();
