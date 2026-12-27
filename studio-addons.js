'use strict';

// Checksums of the bundled JARs were identical. Leave the catalog entry editable.
function wrongBuildIndex(p){
  return p.releases.findIndex(r=>[r,...(r.files||[])].some(f=>mislinked(p,f.url)));
}
function reviewBuild(p){
  if(!p)return;
  switchStudioTab('releases');
  $('studioReleaseProject').value=data.indexOf(p);
  $('studioReleaseForm').replaceChildren();studioReleaseForm();
  $('studioReleaseSelect').value=wrongBuildIndex(p);studioReleaseForm();
}
function studioExtras(dialog){
  const problem=data.find(p=>wrongBuildIndex(p)!==-1);
  const dashboard=dialog.querySelector('[data-view="dashboard"]');
  if(problem){
    const version=problem.releases[wrongBuildIndex(problem)].version;
    const note=document.createElement('div');
    note.className='studio-warning';
    note.textContent=problem.name+' '+version+' содержит файл Chaos Link. Этот файл скрыт от посетителей.';
    const review=document.createElement('button');review.className='text-button';review.textContent='Проверить сборку';
    review.onclick=()=>reviewBuild(problem);
    note.append(review);
    dashboard.querySelector('.studio-metrics').after(note);
  }
  const settings=dialog.querySelector('[data-view="settings"]');
  settings.insertAdjacentHTML('beforeend',`<section class="studio-form backup-panel">
    <h2>Резервная копия</h2>
    <p>В JSON войдут проекты, черновики, версии, ссылки на файлы и профили команды. Медиафайлы, сами сборки и токен GitHub в копию не входят.</p>
    <div class="backup-actions">
      <button class="secondary-button" id="backupCatalog">${icon('download',18)} Скачать копию</button>
      <button class="secondary-button" id="restoreCatalog">${icon('upload',18)} Восстановить из JSON</button>
      <input type="file" accept="application/json,.json" id="backupInput" hidden>
    </div></section>`);
  const quick=document.createElement('button');quick.className='secondary-button backup-quick';
  quick.innerHTML=icon('download',18)+' Скачать резервную копию';quick.onclick=exportCatalog;dashboard.append(quick);
  $('backupCatalog').onclick=exportCatalog;
  $('restoreCatalog').onclick=()=>$('backupInput').click();
  $('backupInput').onchange=async function(){
    const file=this.files[0];this.value='';
    if(!file)return;
    try{
      if(file.size>8*1024*1024)throw Error('Выберите копию не больше 8 МБ');
      const catalog=parseBackup(await file.text());
      if(!dialog.open||!this.isConnected)return;
      if(gh&&!catalogEqual(team,catalog.team)&&!isStudioOwner())throw Error('Восстановить изменённые профили может только владелец репозитория.');
      if(!confirm(`Заменить локальные данные? Проектов в копии — ${catalog.games.length}, профилей — ${catalog.team.length}. Изменения в незаполненных до конца формах будут потеряны. Публикации на GitHub не будет.`))return;
      restoreLocal(catalog);
      openStudio('dashboard');
      toast('Копия восстановлена в этом браузере','success');
    }catch(e){
      toast(e instanceof SyntaxError?'Не удалось прочитать JSON. Выберите резервную копию SLOPERS.':e.message,'error');
    }
  };
}
function exportCatalog(){
  const content=JSON.stringify({schema:'slopers-1',createdAt:new Date().toISOString(),games:data,team},null,2);
  const link=document.createElement('a');
  link.download='slopers-backup-'+new Date().toISOString().slice(0,10)+'.json';
  const url=URL.createObjectURL(new Blob([content],{type:'application/json'}));
  link.href=url;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function parseBackup(contents){
  const copy=JSON.parse(contents);
  if(!copy||typeof copy!=='object'||!Array.isArray(copy.games)||!Array.isArray(copy.team))throw Error('Загрузите копию с полями games и team.');
  const games=validateCatalog(copy.games), members=validateTeam(copy.team);
  for(const list of [games,members]){
    const names=list.map(x=>normalizedName(x.name));
    if(names.includes('')||new Set(names).size!==names.length)throw Error('Проверьте имена и повторы в копии.');
    for(const item of list){
      for(const [key,value] of Object.entries(item)){
        if(key!=='releases'&&value!==null&&typeof value==='object')throw Error('Проверьте поля проекта или участника.');
      }
    }
  }
  for(const p of games){
    if(['archived','draft','featured'].some(k=>p[k]!=null&&typeof p[k]!=='boolean'))throw Error('Неверный статус проекта.');
    for(const r of p.releases){
      if(!['number','string'].includes(typeof r.version)||!String(r.version).trim())throw Error('Проверьте версии сборок в копии.');
      for(const f of [r,...(r.files||[])])if(f.url&&!safe(f.url))throw Error('В сборке есть неверная ссылка.');
    }
  }
  return {games,team:members};
}
function restoreLocal(copy){
  if(publishing)throw Error('Дождитесь окончания публикации');
  const entries=[['slopers-v1',JSON.stringify(copy.games)],['slopers-team',JSON.stringify(copy.team)],['slopers-dirty','1']];
  const before=entries.map(([key])=>[key,store(key)]);
  if(!entries.every(([key,value])=>store(key,value))){
    for(const [key,value] of before)store(key,value);
    throw Error('В браузере недостаточно места для восстановления.');
  }
  data=copy.games;team=copy.team;rememberProject(null);markDirty(true);renderAll();
}
