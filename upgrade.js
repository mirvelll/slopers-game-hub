'use strict';

const appearanceDefaults={theme:'dark',accent:'#54f1c3',scale:'100',motion:'standard',motionMode:'standard',motionSpeed:'1',radius:'default',card:'default',effects:'on',compact:'off',sound:'off'};
function getAppearance(){
  const out={...appearanceDefaults};
  Object.keys(out).forEach(k=>{const v=store('slopers-setting-'+k);if(v!==null)out[k]=v});
  out.motionMode=store('slopers-setting-motion-mode')||out.motionMode;
  out.motionSpeed=store('slopers-setting-motion-speed')||out.motionSpeed;
  if(!['0.75','1','1.25'].includes(out.motionSpeed))out.motionSpeed='1';
  if(!/^#[a-f0-9]{6}$/i.test(out.accent))out.accent=appearanceDefaults.accent;
  if(!['90','95','100','105','110','115'].includes(out.scale))out.scale='100';
  return out;
}
function setAppearanceSetting(k,v){
  const apply=()=>{store('slopers-setting-'+k,v);applyAppearance();window.SlopersMotion?.apply()};
  if(k==='theme'&&document.startViewTransition&&window.SlopersMotion?.canAnimate())document.startViewTransition(apply);else apply();
}
function applyAppearance(){
  const s=getAppearance();
  document.documentElement.dataset.theme=s.theme;
  document.documentElement.style.setProperty('--accent',s.accent);
  document.documentElement.style.setProperty('--accent-rgb',hexToRgb(s.accent));
  document.documentElement.style.setProperty('--ui-scale',String(Number(s.scale)/100));
  const [r,g,b]=hexToRgb(s.accent).split(',').map(Number);
  const bright=.299*r+.587*g+.114*b>145;
  const css=document.documentElement.style;
  css.setProperty('--ink',bright?'#071b16':'#fff');
  css.removeProperty('--accent-text');
  if(!bright&&s.theme!=='light')css.setProperty('--accent-text','color-mix(in srgb,var(--accent),white 48%)');
  document.querySelector('meta[name=theme-color]').content=s.theme==='light'?'#f5f6f9':s.theme==='amoled'?'#000000':'#0c0e12';
  let mode=store('slopers-setting-motion-mode')||s.motionMode||s.motion;
  if(mode==='full'||mode==='standard')mode='standard';
  if(mode==='low')mode='minimal';
  document.body.dataset.motion=mode==='off'?'off':mode==='minimal'?'low':'full';
  document.body.dataset.motionMode=mode;
  document.body.dataset.radius=s.radius;
  document.body.dataset.card=s.card;
  document.body.dataset.effects=s.effects;
  document.body.classList.toggle('compact-mode',s.compact==='on');
}
function hexToRgb(hex){const n=parseInt(hex.slice(1),16);return `${n>>16},${(n>>8)&255},${n&255}`}
function openAppearance(){
  const d=document.getElementById('appearanceDialog'),s=getAppearance();
  d.innerHTML=`<div class="dialog-shell"><div class="dialog-head"><div><h2>Оформление SLOPERS</h2></div><button data-close aria-label="Закрыть">${icon("close")}</button></div>
  <div class="appearance-grid">
    <label>Тема<select data-setting="theme"><option value="dark" ${s.theme==='dark'?'selected':''}>Тёмная</option><option value="amoled" ${s.theme==='amoled'?'selected':''}>AMOLED</option><option value="light" ${s.theme==='light'?'selected':''}>Светлая</option></select></label>
    <label>Акцентный цвет<input data-setting="accent" type="color" value="${esc(s.accent)}"></label>
    <label>Масштаб <output data-output="scale">${s.scale}%</output><input data-setting="scale" type="range" min="90" max="115" step="5" value="${s.scale}"></label>
    <label>Режим анимаций<select data-setting="motion-mode"><option value="off" ${s.motionMode==='off'?'selected':''}>Отключены</option><option value="minimal" ${s.motionMode==='minimal'?'selected':''}>Минимальные</option><option value="standard" ${s.motionMode==='standard'?'selected':''}>Стандартные</option><option value="cinematic" ${s.motionMode==='cinematic'?'selected':''}>Кинематографические</option></select></label>
    <label>Скорость анимаций <output data-output="motion-speed">${s.motionSpeed==='0.75'?'Быстро':s.motionSpeed==='1.25'?'Медленно':'Стандартно'}</output><input data-setting="motion-speed" type="range" min="0.75" max="1.25" step="0.25" value="${s.motionSpeed}"></label>
    <label>Скругление<select data-setting="radius"><option value="default" ${s.radius==='default'?'selected':''}>Стандартное</option><option value="soft" ${s.radius==='soft'?'selected':''}>Мягкое</option><option value="sharp" ${s.radius==='sharp'?'selected':''}>Резкое</option></select></label>
    <label>Размер карточек<select data-setting="card"><option value="default" ${s.card==='default'?'selected':''}>Стандартный</option><option value="compact" ${s.card==='compact'?'selected':''}>Компактный</option><option value="large" ${s.card==='large'?'selected':''}>Крупный</option></select></label>
    <label>Компактный режим<select data-setting="compact"><option value="off" ${s.compact==='off'?'selected':''}>Обычный</option><option value="on" ${s.compact==='on'?'selected':''}>Компактный</option></select></label>
    <label>Визуальные эффекты<select data-setting="effects"><option value="on" ${s.effects==='on'?'selected':''}>Включены</option><option value="off" ${s.effects==='off'?'selected':''}>Минимальные</option></select></label>
    <label>Звуковой отклик<select data-setting="sound"><option value="off" ${s.sound==='off'?'selected':''}>Выключен</option><option value="on" ${s.sound==='on'?'selected':''}>Включён</option></select></label>
  </div><div class="appearance-actions"><button id="resetAppearance" class="secondary-button">Сбросить</button><button data-close class="primary-button">Готово</button></div></div>`;
  d.showModal();
  d.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>d.close());
  d.querySelectorAll('[data-setting]').forEach(el=>el.addEventListener(el.type==='range'||el.type==='color'?'input':'change',()=>{
    setAppearanceSetting(el.dataset.setting,el.value);
    if(el.dataset.setting==='scale')d.querySelector('[data-output=scale]').textContent=el.value+'%';
    if(el.dataset.setting==='motion-speed')d.querySelector('[data-output=motion-speed]').textContent=el.value==='0.75'?'Быстро':el.value==='1.25'?'Медленно':'Стандартно';
  }));
  d.querySelector('#resetAppearance').onclick=()=>{[...Object.keys(appearanceDefaults),'motion-speed','motion-mode'].forEach(k=>store('slopers-setting-'+k,null));applyAppearance();window.SlopersMotion?.apply();d.close();toast('Настройки сброшены','success')};
}
applyAppearance();
document.getElementById('appearanceOpen')?.addEventListener('click',()=>{setMenu(false);openAppearance()});
document.getElementById('topAppearance')?.addEventListener('click',openAppearance);
