// === Мобильное меню ===
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');
if (burger && nav) {
  burger.addEventListener('click', () => nav.classList.toggle('open'));
  nav.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => nav.classList.remove('open'))
  );
}

// === Калькулятор ===
const area = document.getElementById('area');
const areaOut = document.getElementById('areaOut');
const type = document.getElementById('type');
const lights = document.getElementById('lights');
const lightsCount = document.getElementById('lightsCount');
const cove = document.getElementById('cove');
const coveCount = document.getElementById('coveCount');
const cornice = document.getElementById('cornice');
const totalEl = document.getElementById('total');

const fmt = n => n.toLocaleString('ru-RU') + ' ₽';

function recalc() {
  const a = Number(area.value);
  const pricePerM2 = Number(type.value);
  const countLights = lights.checked ? Number(lightsCount.value || 0) : 0;

  let sum = a * pricePerM2;                 // полотно + монтаж
  sum += countLights * 650;                 // светильник с установкой
  if (cove.checked) sum += Number(coveCount.value || 0) * 1200; // LED-карниз за метр
  if (cornice.checked) sum += a * 350;      // фотопечать на всю площадь

  // минимальный заказ
  if (sum < 4500) sum = 4500;

  areaOut.textContent = a + ' м²';
  totalEl.textContent = fmt(Math.round(sum / 100) * 100);
}

[area, type, lights, lightsCount, cove, coveCount, cornice].forEach(el => {
  if (el) {
    el.addEventListener('input', recalc);
    el.addEventListener('change', recalc);
  }
});

if (totalEl) recalc();

// отключаем поля количества, если чекбокс не выбран
[['lights', lightsCount], ['cove', coveCount]].forEach(([cbId, numId]) => {
  const cb = document.getElementById(cbId);
  const num = document.getElementById(numId);
  if (!cb || !num) return;
  num.disabled = !cb.checked;
  cb.addEventListener('change', () => { num.disabled = !cb.checked; });
});

// === Заявка на замер ===
const leadForm = document.getElementById('leadForm');
const leadNote = document.getElementById('leadNote');
if (leadForm) {
  leadForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('lName').value.trim();
    const phone = document.getElementById('lPhone').value.trim();

    if (!name || phone.replace(/\D/g, '').length < 10) {
      leadNote.textContent = 'Укажите имя и корректный телефон.';
      leadNote.style.color = '#c0392b';
      return;
    }

    const btn = leadForm.querySelector('button');
    btn.textContent = 'Отправляем…';
    btn.disabled = true;

    setTimeout(() => {
      leadNote.innerHTML = `<strong>Спасибо, ${name}!</strong> Заявка на замер принята. ` +
        `Перезвоним в течение 15 минут в рабочее время (9:00–20:00).` +
        `<br><small>Демо-режим: данные никуда не отправлялись.</small>`;
      leadNote.style.color = '#0d1b26';
      btn.textContent = 'Записаться на замер →';
      btn.disabled = false;
      leadForm.reset();
    }, 800);
  });
}

// === Кнопка «Рассчитать» из карточек цен ===
document.querySelectorAll('.price-card .btn').forEach((b, i) => {
  b.addEventListener('click', () => {
    const prices = [390, 590, 790];
    if (type && prices[i]) type.value = String(prices[i]);
    if (area) area.value = area.value || 30;
    recalc();
  });
});
