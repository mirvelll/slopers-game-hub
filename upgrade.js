'use strict';

const appearanceDefaults={theme:'dark',accent:'#78a4cf',scale:'100',motion:'full',radius:'default',card:'default',effects:'on',compact:'off',sound:'off'};
function getAppearance(){
  const out={...appearanceDefaults};
  Object.keys(out).forEach(k=>{const v=localStorage.getItem('slopers-setting-'+k);if(v!==null)out[k]=v});
  return out;
}
function setAppearanceSetting(k,v){localStorage.setItem('slopers-setting-'+k,v);applyAppearance()}
function applyAppearance(){
  const s=getAppearance();
  document.documentElement.dataset.theme=s.theme;
  document.documentElement.style.setProperty('--accent',s.accent);
  document.documentElement.style.setProperty('--accent-rgb',hexToRgb(s.accent));
  document.documentElement.style.setProperty('--ui-scale',String(Number(s.scale)/100));
  document.body.dataset.motion=s.motion==='off'?'off':s.motion==='low'?'low':'full';
  document.body.dataset.radius=s.radius;
  document.body.dataset.card=s.card;
  document.body.dataset.effects=s.effects;
  document.body.classList.toggle('compact-mode',s.compact==='on');
}
function hexToRgb(hex){const n=parseInt(hex.slice(1),16);return `${n>>16},${(n>>8)&255},${n&255}`}
function openAppearance(){
  const d=document.getElementById('appearanceDialog'),s=getAppearance();
  d.innerHTML=`<div class="dialog-shell"><div class="dialog-head"><div><span class="eyebrow">Preferences</span><h2>Оформление SLOPERS</h2></div><button data-close>×</button></div>
  <div class="appearance-grid">
    <label>Тема<select data-setting="theme"><option value="dark" ${s.theme==='dark'?'selected':''}>Тёмная</option><option value="amoled" ${s.theme==='amoled'?'selected':''}>AMOLED</option><option value="light" ${s.theme==='light'?'selected':''}>Светлая</option></select></label>
    <label>Акцентный цвет<input data-setting="accent" type="color" value="${esc(s.accent)}"></label>
    <label>Масштаб <output data-output="scale">${s.scale}%</output><input data-setting="scale" type="range" min="90" max="115" step="5" value="${s.scale}"></label>
    <label>Интенсивность анимаций<select data-setting="motion"><option value="full" ${s.motion==='full'?'selected':''}>Полная</option><option value="low" ${s.motion==='low'?'selected':''}>Спокойная</option><option value="off" ${s.motion==='off'?'selected':''}>Без анимаций</option></select></label>
    <label>Скругление<select data-setting="radius"><option value="default" ${s.radius==='default'?'selected':''}>Стандартное</option><option value="soft" ${s.radius==='soft'?'selected':''}>Мягкое</option><option value="sharp" ${s.radius==='sharp'?'selected':''}>Резкое</option></select></label>
    <label>Размер карточек<select data-setting="card"><option value="default" ${s.card==='default'?'selected':''}>Стандартный</option><option value="compact" ${s.card==='compact'?'selected':''}>Компактный</option><option value="large" ${s.card==='large'?'selected':''}>Крупный</option></select></label>
    <label>Компактный режим<select data-setting="compact"><option value="off" ${s.compact==='off'?'selected':''}>Обычный</option><option value="on" ${s.compact==='on'?'selected':''}>Компактный</option></select></label>
    <label>Визуальные эффекты<select data-setting="effects"><option value="on" ${s.effects==='on'?'selected':''}>Включены</option><option value="off" ${s.effects==='off'?'selected':''}>Минимальные</option></select></label>
  </div><div class="appearance-actions"><button id="resetAppearance" class="secondary-button">Сбросить</button><button data-close class="primary-button">Готово</button></div></div>`;
  d.showModal();
  d.querySelector('[data-close]').onclick=()=>d.close();
  d.querySelectorAll('[data-setting]').forEach(el=>el.addEventListener(el.type==='range'||el.type==='color'?'input':'change',()=>{setAppearanceSetting(el.dataset.setting,el.value);if(el.dataset.setting==='scale')d.querySelector('[data-output=scale]').textContent=el.value+'%'}));
  d.querySelector('#resetAppearance').onclick=()=>{Object.keys(appearanceDefaults).forEach(k=>localStorage.removeItem('slopers-setting-'+k));applyAppearance();d.close();toast('Настройки сброшены','success')};
}
applyAppearance();
document.getElementById('appearanceOpen')?.addEventListener('click',openAppearance);
document.getElementById('topAppearance')?.addEventListener('click',openAppearance);
