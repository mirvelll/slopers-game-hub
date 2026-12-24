'use strict';
// Витрина, переходы, галерея и цвет акцента
const still=()=>document.body.dataset.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches;
const morph=f=>document.startViewTransition&&!still()?document.startViewTransition(f):f();
const hero=document.querySelector('.hero');let spot;
function showcase(){const list=data.filter(p=>!p.draft&&!p.archived).sort((a,b)=>(!!b.featured-!!a.featured)||(b.releases[0]?.date||'').localeCompare(a.releases[0]?.date||'')).slice(0,5);
 if(!list.length)return;const p=list.find(x=>x.name===spot)||list[0],r=p.releases[0];spot=p.name;
 hero.style.setProperty('--a',/^#[0-9a-f]{6}$/i.test(p.accent)?p.accent:'var(--accent)');
 hero.innerHTML=`${safe(p.cover)?`<img class="heroArt" src="${esc(safe(p.cover))}" alt="">`:`<span class="heroMark" aria-hidden="true">${esc(p.emoji||'🎮')}</span>`}<div class="heroText"><h1>${esc(p.name)}</h1><p>${esc(p.description||r?.notes||'Проект команды SLOPERS')}</p><p class="muted">${r?esc(r.version+', '+r.date):'Сборок пока нет'}</p><div class="actions"><button class="primary" data-open>Подробнее</button>${r&&safe(r.url)?download(r):''}</div></div><div class="heroTabs">${list.map(x=>`<button data-spot="${data.indexOf(x)}" aria-pressed="${x===p}">${esc(x.name)}</button>`).join('')}</div>`}
hero.onclick=e=>{const t=e.target.closest('[data-spot]');if(t){spot=data[t.dataset.spot].name;return morph(showcase)}if(e.target.closest('[data-open]'))openProject(data.find(x=>x.name===spot))};
const shown=render;render=()=>{shown();showcase()};
const navClick=$('nav').onclick;$('nav').onclick=e=>morph(()=>navClick(e));

const gallery=document.createElement('dialog');gallery.id='gallery';document.body.append(gallery);let shots=[],at=0;
const frame=()=>{gallery.innerHTML=`<img src="${esc(shots[at])}" alt="Скриншот ${at+1} из ${shots.length}"><div class="line"><button data-step="-1" aria-label="Предыдущий">←</button><span>${at+1} / ${shots.length}</span><button data-step="1" aria-label="Следующий">→</button><button data-close>Закрыть</button></div>`};
const step=n=>{at=(at+n+shots.length)%shots.length;frame()};
$('detail').addEventListener('click',e=>{const a=e.target.closest('.shots a');if(!a)return;e.preventDefault();const all=[...a.parentNode.children];shots=all.map(x=>x.href);at=all.indexOf(a);frame();gallery.showModal()});
gallery.onclick=e=>{const b=e.target.closest('button');if(!b)return;if('close' in b.dataset)gallery.close();else step(+b.dataset.step)};
gallery.onkeydown=e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};

const hue=document.createElement('label');hue.innerHTML='Цвет сайта <input type="color">';document.querySelector('.prefs').append(hue);
const paint=v=>document.documentElement.style.setProperty('--accent',v);
const picker=hue.firstElementChild;picker.value=store('slopers-accent')||'#8b63e6';paint(picker.value);picker.oninput=()=>{paint(picker.value);store('slopers-accent',picker.value)};
render();
