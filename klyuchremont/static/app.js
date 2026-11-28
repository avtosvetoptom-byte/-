'use strict';
const $=s=>document.querySelector(s), rates={cosmetic:4500,capital:9000,designer:15000}, names={cosmetic:'Косметический',capital:'Капитальный',designer:'Дизайнерский'};
const area=$('#area'),range=$('#range'),pack=$('#package'),design=$('#design');
const fmt=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
function values(){return {area:Math.max(10,Math.min(300,Math.round(Number(area.value)||54))),package:pack.value,design:design.checked};}
function amount(){const v=values();return v.area*(rates[v.package]+(v.design?1500:0));}
function update(){const v=values();range.value=v.area;$('#sum').textContent='от '+fmt(amount());$('#breakdown').textContent=`${v.area} м² · ${names[v.package]}${v.design?' + дизайн-проект':''}`;try{localStorage.setItem('kr-estimate',JSON.stringify(v));}catch{}}
try{const v=JSON.parse(localStorage.getItem('kr-estimate'));if(v&&rates[v.package]){area.value=Math.max(10,Math.min(300,Number(v.area)||54));pack.value=v.package;design.checked=v.design===true;}}catch{}
[area,pack,design].forEach(el=>el.addEventListener('input',update));area.addEventListener('change',()=>{area.value=values().area;update();});range.addEventListener('input',()=>{area.value=range.value;update();});update();
document.querySelectorAll('.choose').forEach(b=>b.addEventListener('click',()=>{pack.value=b.dataset.package;update();$('#calculator').scrollIntoView();}));
$('#download').addEventListener('click',()=>{const v=values();const blob=new Blob([`КлючРемонт — предварительный расчёт\nДата: ${new Date().toLocaleDateString('ru-RU')}\nПлощадь: ${v.area} м²\nПакет: ${names[v.package]}\nДизайн-проект: ${v.design?'да':'нет'}\nСтоимость: от ${fmt(amount())}\nБез материалов, мебели, техники и согласований. Не оферта. Итоговая смета после осмотра.`],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='КлючРемонт-расчёт.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$('#print').addEventListener('click',()=>window.print());
$('#menu').addEventListener('click',()=>{const open=$('#nav').classList.toggle('open');$('#menu').setAttribute('aria-expanded',String(open));});
document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{$('#nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');}));
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});document.querySelectorAll('[data-category]').forEach(a=>{a.hidden=b.dataset.filter!=='all'&&a.dataset.category!==b.dataset.filter;});}));
document.querySelectorAll('.project-open').forEach(b=>b.addEventListener('click',()=>{$('#gallery-title').textContent=b.dataset.title;$('#gallery-img').src=b.dataset.img;$('#gallery-img').alt=b.dataset.title;$('#gallery').showModal();}));$('#close-gallery').addEventListener('click',()=>$('#gallery').close());
// Источник заявки: utm_source/utm_medium или домен перехода — без лишних данных.
const sourceField=document.querySelector('#lead-source');
if(sourceField){
  const params=new URLSearchParams(location.search);
  const utm=params.get('utm_source')||params.get('utm_medium');
  let ref='';
  try{ if(document.referrer){const u=new URL(document.referrer);if(u.host!==location.host)ref=u.host;} }catch{}
  sourceField.value=(utm||ref||'direct').slice(0,40);
}
const form=$('#lead-form');form.addEventListener('submit',async e=>{e.preventDefault();const b=form.querySelector('button');if(b.disabled)return;const d=Object.fromEntries(new FormData(form));d.consent=form.elements.consent.checked;Object.assign(d,values());b.disabled=true;$('#status').textContent='Сохраняем запрос…';try{const r=await fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});const result=await r.json();if(!r.ok)throw new Error(result.error||'Не удалось сохранить запрос');$('#status').textContent=`Запрос № ${result.id} сохранён. Это не подтверждение выезда. Спасибо!`;form.reset();}catch(error){$('#status').textContent=error.message==='Failed to fetch'?'Нет связи с сервером. Данные не отправлены. Повторите позже.':error.message;}finally{b.disabled=false;}});
// Optional motion: never override the visitor's reduced-motion preference.
const heroMotion = document.querySelector('#hero-motion');
const motionToggle = document.querySelector('#motion-toggle');
if (heroMotion && motionToggle) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  function syncMotion() {
    heroMotion.classList.toggle('motion-paused', paused || reducedMotion.matches || document.hidden);
    motionToggle.hidden = reducedMotion.matches;
    motionToggle.setAttribute('aria-pressed', String(paused));
    motionToggle.textContent = paused ? 'Продолжить анимацию' : 'Приостановить анимацию';
  }
  motionToggle.addEventListener('click', () => { paused = !paused; syncMotion(); });
  reducedMotion.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  syncMotion();
}
