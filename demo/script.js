const burger = document.getElementById('burger');
const nav = document.getElementById('nav');
burger.addEventListener('click', () => nav.classList.toggle('open'));
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

const area = document.getElementById('area');
const type = document.getElementById('type');
const design = document.getElementById('design');
const total = document.getElementById('total');
const duration = document.getElementById('duration');

function fmt(n){ return n.toLocaleString('ru-RU') + ' ₽'; }
function calc(){
  const a = Math.max(10, Math.min(300, Number(area.value)||54));
  let price = Number(type.value);
  if(design.checked) price += 1500;
  total.textContent = fmt(a * price);
  if(price <= 13500) duration.textContent = 'Срок: 14–25 дней';
  else if(price <= 20000) duration.textContent = 'Срок: 30–60 дней';
  else duration.textContent = 'Срок: 45–75 дней';
}
[area,type,design].forEach(el => el.addEventListener('input', calc));
calc();

document.getElementById('leadForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const need = document.getElementById('need').value;
  if(!name || !phone){ alert('Заполните имя и телефон'); return; }
  document.getElementById('formNote').textContent = `Спасибо, ${name}! Заявка «${need}» принята. Перезвоним на ${phone} в течение 15 минут (демо-форма, данные никуда не отправляются).`;
  e.target.reset();
});
