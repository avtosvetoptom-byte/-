'use strict';
const choices = [...document.querySelectorAll('#estimate input[type="checkbox"]')];
const total = document.querySelector('#total');
const currency = new Intl.NumberFormat('ru-RU');
function updateTotal() {
  const sum = choices.reduce((value, input) => value + (input.checked ? Number(input.value) : 0), 0);
  total.textContent = sum ? `от ${currency.format(sum)} ₽` : 'Выберите работы';
}
choices.forEach(input => input.addEventListener('change', updateTotal));
document.querySelectorAll('[data-service]').forEach(link => {
  link.addEventListener('click', () => {
    choices.forEach(input => { input.checked = input.dataset.key === link.dataset.service; });
    updateTotal();
  });
});
const form = document.querySelector('#booking-form');
const phone = form.elements.phone;
const date = form.elements.date;
function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
date.min = localToday();
phone.addEventListener('input', () => phone.setCustomValidity(''));
date.addEventListener('input', () => date.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  phone.setCustomValidity('');
  date.setCustomValidity('');
  const digits = phone.value.replace(/\D/g, '');
  if (!/^(?:[78]\d{10}|\d{10})$/.test(digits)) {
    phone.setCustomValidity('Введите телефон: 10 цифр или 11 цифр, начиная с 7 или 8.');
  }
  date.min = localToday();
  if (date.value < date.min) date.setCustomValidity('Выберите сегодняшний день или дату в будущем.');
  if (!form.reportValidity()) return;
  document.querySelector('#form-status').textContent = 'Демо-запись проверена. В рабочем сайте здесь будет отправка администратору. Сейчас данные не отправлены, время не забронировано.';
});
updateTotal();
