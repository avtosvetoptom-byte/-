// Мобильное меню
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');
if (burger && nav) {
  burger.addEventListener('click', () => nav.classList.toggle('open'));
  nav.querySelectorAll('a').forEach(link =>
    link.addEventListener('click', () => nav.classList.remove('open'))
  );
}

// Минимальная дата записи — сегодня
const dateInput = document.getElementById('bDate');
if (dateInput) {
  const today = new Date().toISOString().split('T')[0];
  dateInput.min = today;
  dateInput.value = today;
}

// Демо-обработка формы записи
const form = document.getElementById('bookForm');
const note = document.getElementById('bookNote');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('bName').value.trim();
    const phone = document.getElementById('bPhone').value.trim();
    const service = document.getElementById('bService').value;
    const master = document.getElementById('bMaster').value;
    const date = document.getElementById('bDate').value;

    if (!name || phone.replace(/\D/g, '').length < 10) {
      note.textContent = 'Пожалуйста, укажите имя и корректный телефон.';
      note.style.color = '#c2185b';
      return;
    }

    const btn = form.querySelector('button');
    btn.textContent = 'Записываем…';
    btn.disabled = true;

    setTimeout(() => {
      note.innerHTML = `<strong>Готово, ${name}!</strong> Вы записаны: ${service}, мастер — ${master}, дата — ${date}. ` +
        `Мы подтвердим запись в WhatsApp в течение 15 минут.<br><small>Демо-режим: данные никуда не отправлялись.</small>`;
      note.style.color = '#1c1420';
      btn.textContent = 'Записаться ещё раз';
      btn.disabled = false;
      form.reset();
      if (dateInput) dateInput.value = date;
    }, 800);
  });
}
