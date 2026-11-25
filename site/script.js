// ===== Шапка: тень при скролле =====
const header = document.getElementById('header');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 10);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ===== Мобильное меню =====
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');
burger.addEventListener('click', () => nav.classList.toggle('open'));
nav.addEventListener('click', (e) => {
  if (e.target.tagName === 'A') nav.classList.remove('open');
});

// ===== Слайдеры «до / после» =====
document.querySelectorAll('[data-slider]').forEach((slider) => {
  const range = slider.querySelector('.ba__range');
  const setPos = () => slider.style.setProperty('--pos', range.value + '%');
  range.addEventListener('input', setPos);
  setPos();
});

// ===== Появление блоков при скролле =====
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

// ===== Форма заявки (демо-обработка) =====
const form = document.getElementById('form');
const success = document.getElementById('formSuccess');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  let valid = true;

  form.querySelectorAll('[required]').forEach((field) => {
    const empty = !field.value.trim();
    field.classList.toggle('error', empty);
    if (empty) valid = false;
  });

  const phone = form.querySelector('[name="phone"]');
  if (phone.value.trim() && phone.value.replace(/\D/g, '').length < 10) {
    phone.classList.add('error');
    valid = false;
  }

  if (!valid) return;

  form.hidden = true;
  success.hidden = false;
});

form.addEventListener('input', (e) => e.target.classList.remove('error'));
