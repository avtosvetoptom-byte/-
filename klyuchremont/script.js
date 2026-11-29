// КлючРемонт — interactions
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('year').textContent = new Date().getFullYear();

  // Mobile menu
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  burger.addEventListener('click', () => nav.classList.toggle('open'));
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

  // Reveal on scroll
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // Calculator
  const area = document.getElementById('area');
  const format = document.getElementById('format');
  const design = document.getElementById('design');
  const calcValue = document.getElementById('calcValue');
  const calcSub = document.getElementById('calcSub');
  const fmt = n => 'от ' + n.toLocaleString('ru-RU') + ' ₽';

  function calc() {
    const a = Math.max(1, parseInt(area.value) || 0);
    const rate = parseInt(format.value);
    const name = format.options[format.selectedIndex].dataset.name;
    let total = a * rate;
    let extra = '';
    if (design.checked) { total += a * 1500; extra = ' + дизайн-проект'; }
    calcValue.textContent = fmt(total);
    calcSub.textContent = `${a} м² · ${name}${extra}`;
    try {
      localStorage.setItem('kr_calc', JSON.stringify({ area: a, name, total }));
    } catch (e) {}
    return { a, name, total, extra };
  }
  [area, format, design].forEach(el => el.addEventListener('input', calc));
  calc();

  // Package buttons -> set calculator
  document.querySelectorAll('[data-package]').forEach(btn => {
    btn.addEventListener('click', () => {
      const map = { cosmetic: '4500', capital: '9000', design: '15000' };
      format.value = map[btn.dataset.package];
      calc();
      document.getElementById('calculator').scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Download TXT
  document.getElementById('downloadTxt').addEventListener('click', () => {
    const { a, name, total, extra } = calc();
    const text = `КлючРемонт — предварительный расчёт\nПлощадь: ${a} м²\nФормат: ${name}${extra}\nПредварительная стоимость работ: от ${total.toLocaleString('ru-RU')} ₽\n\nНе оферта. Без материалов и непредвиденных работ.\nИтоговая цена и сроки — после осмотра и согласования сметы.\nТелефон: +7 (919) 818-19-85`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'klyuchremont-calc.txt';
    link.click();
    URL.revokeObjectURL(url);
  });

  // Print
  document.getElementById('printCalc').addEventListener('click', () => window.print());

  // Request form (demo: front-end only, shows success)
  const form = document.getElementById('requestForm');
  form.addEventListener('submit', e => {
    e.preventDefault();
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('kr_calc')); } catch (err) {}
    const data = new FormData(form);
    const payload = {
      name: data.get('name'),
      phone: data.get('phone'),
      time: data.get('time'),
      comment: data.get('comment'),
      calc: saved,
      at: new Date().toISOString()
    };
    try {
      const all = JSON.parse(localStorage.getItem('kr_leads') || '[]');
      all.push(payload);
      localStorage.setItem('kr_leads', JSON.stringify(all));
    } catch (err) {}
    document.getElementById('formSuccess').hidden = false;
    form.reset();
  });
});
