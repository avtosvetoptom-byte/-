(function () {
  const cfg = window.SITE_CONFIG;
  const formatRub = (n) => new Intl.NumberFormat('ru-RU').format(Math.round(n)) + ' ₽';

  /* ==================== 1. BIND CONFIG ==================== */
  document.querySelectorAll('[data-bind]').forEach((el) => {
    const key = el.getAttribute('data-bind');
    if (cfg[key]) el.textContent = cfg[key];
  });

  document.querySelectorAll('[data-bind-href]').forEach((el) => {
    const key = el.getAttribute('data-bind-href');
    if (key === 'phone') el.setAttribute('href', 'tel:' + cfg.phoneRaw);
    if (key === 'email') el.setAttribute('href', 'mailto:' + cfg.email);
    if (key === 'whatsapp') el.setAttribute('href', cfg.whatsappUrl);
    if (key === 'telegram') el.setAttribute('href', cfg.telegramUrl);
  });

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ==================== 2. STICKY HEADER & MOBILE MENU ==================== */
  const header = document.getElementById('header');
  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 36);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const mobileMenu = document.getElementById('mobileMenu');
  const openMobile = () => {
    mobileMenu.classList.add('open');
    mobileMenu.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  const closeMobile = () => {
    mobileMenu.classList.remove('open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  document.getElementById('burgerBtn').addEventListener('click', openMobile);
  document.getElementById('closeMobileMenu').addEventListener('click', closeMobile);
  mobileMenu.addEventListener('click', (e) => {
    if (e.target === mobileMenu) closeMobile();
  });
  mobileMenu.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('click', closeMobile);
  });

  /* ==================== 3. PROJECTS CATALOG ==================== */
  const projectsGrid = document.getElementById('projectsGrid');
  let activeFilter = 'all';

  function renderProjects() {
    const list = activeFilter === 'all'
      ? cfg.projects
      : cfg.projects.filter((p) => p.categories.includes(activeFilter));

    projectsGrid.innerHTML = list.map((p) => `
      <article class="project-card">
        <div class="project-thumb">
          <img src="${p.image}" alt="Проект дома ${p.name}" loading="lazy" />
          <span class="project-badge">${p.badge}</span>
          <span class="project-area-pill">${p.area} м²</span>
        </div>
        <div class="project-body">
          <div class="project-meta-top">
            <h3 class="project-title">${p.name}</h3>
            <span class="project-material">${p.materialLabel}</span>
          </div>
          <p class="project-tagline">${p.tagline}</p>
          <div class="project-specs">
            <div class="project-spec">
              <span>Габариты</span>
              <strong>${p.dimensions}</strong>
            </div>
            <div class="project-spec">
              <span>Спальни / с/у</span>
              <strong>${p.bedrooms} сп. · ${p.bathrooms} с/у</strong>
            </div>
            <div class="project-spec">
              <span>Срок стройки</span>
              <strong>${p.buildTime}</strong>
            </div>
          </div>
          <div class="project-footer">
            <div class="project-price">
              <span>В комплектации White Box</span>
              <strong>от ${formatRub(p.price)}</strong>
            </div>
            <button class="btn btn-outline-dark btn-sm" data-project-id="${p.id}">Подробнее о проекте</button>
          </div>
        </div>
      </article>
    `).join('');

    projectsGrid.querySelectorAll('[data-project-id]').forEach((btn) => {
      btn.addEventListener('click', () => openProjectModal(btn.dataset.projectId));
    });
  }

  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      renderProjects();
    });
  });

  renderProjects();

  /* ==================== 4. PROJECT MODAL ==================== */
  const projectModal = document.getElementById('projectModal');
  const projectModalContent = document.getElementById('projectModalContent');

  function openProjectModal(id) {
    const p = cfg.projects.find((item) => item.id === id);
    if (!p) return;

    projectModalContent.innerHTML = `
      <img class="modal-project-hero" src="${p.image}" alt="${p.name}" />
      <div class="modal-project-body">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:10px;">
          <div>
            <span class="section-label" style="margin-bottom:4px;">${p.materialLabel} · ${p.floorsLabel}</span>
            <h3 id="projectModalTitle" style="margin:0;font-size:1.8rem;font-weight:800;">Проект «${p.name}» — ${p.area} м²</h3>
          </div>
          <div style="text-align:right;">
            <span style="display:block;font-size:0.78rem;color:var(--ink-muted);">Стоимость строительства</span>
            <strong style="font-size:1.55rem;color:var(--accent);">от ${formatRub(p.price)}</strong>
          </div>
        </div>

        <p style="margin:0;color:var(--ink-muted);line-height:1.6;">${p.description}</p>

        <div class="modal-project-grid">
          <div>
            <strong>Что входит в комплектацию:</strong>
            <ul class="modal-list">${p.specs.map((s) => `<li>${s}</li>`).join('')}</ul>
          </div>
          <div>
            <strong>Состав помещений (${p.dimensions}):</strong>
            <ul class="modal-list">${p.rooms.map((r) => `<li>${r}</li>`).join('')}</ul>
          </div>
        </div>

        <form class="lead-form" data-source="Проект ${p.name} (${p.area} м²)" style="background:var(--bg);padding:22px;border-radius:18px;border:1px solid var(--border);">
          <strong style="display:block;margin-bottom:12px;">Получить планировку и полную смету проекта «${p.name}»</strong>
          <div class="modal-inline-form">
            <input type="text" name="name" class="input" placeholder="Ваше имя" required />
            <input type="tel" name="phone" class="input js-phone" placeholder="+7 (___) ___-__-__" required />
            <button type="submit" class="btn btn-primary">Получить смету</button>
          </div>
        </form>
      </div>
    `;

    bindPhoneMasks(projectModalContent);
    bindForms(projectModalContent);
    openModal(projectModal);
  }

  /* ==================== 5. INTERACTIVE CALCULATOR ==================== */
  const calcState = {
    area: 140,
    material: 'gasblock',
    floors: '1',
    pkg: 'whitebox',
    extras: new Set(['heating'])
  };

  const areaSlider = document.getElementById('areaSlider');
  const areaValue = document.getElementById('areaValue');
  const materialWrap = document.getElementById('materialOptions');
  const floorWrap = document.getElementById('floorOptions');
  const packageWrap = document.getElementById('packageOptions');
  const extrasWrap = document.getElementById('extraOptions');

  function renderCalcControls() {
    materialWrap.innerHTML = Object.entries(cfg.calculator.materials).map(([key, m]) => `
      <button type="button" class="choice-btn ${calcState.material === key ? 'active' : ''}" data-material="${key}">
        <strong>${m.label}</strong>
        <span>${m.note}</span>
      </button>
    `).join('');

    floorWrap.innerHTML = Object.entries(cfg.calculator.floorsMultiplier).map(([key, f]) => `
      <button type="button" class="choice-btn ${calcState.floors === key ? 'active' : ''}" data-floor="${key}">
        <strong>${f.label}</strong>
      </button>
    `).join('');

    packageWrap.innerHTML = Object.entries(cfg.calculator.packages).map(([key, p]) => `
      <button type="button" class="choice-btn ${calcState.pkg === key ? 'active' : ''}" data-pkg="${key}">
        <strong>${p.label}</strong>
        <span>${p.desc}</span>
      </button>
    `).join('');

    extrasWrap.innerHTML = Object.entries(cfg.calculator.extras).map(([key, ex]) => `
      <label class="extra-check">
        <input type="checkbox" value="${key}" ${calcState.extras.has(key) ? 'checked' : ''} />
        <span class="extra-check-text">
          <strong>${ex.label}</strong>
          <span>+ ${formatRub(ex.price)}</span>
        </span>
      </label>
    `).join('');

    materialWrap.querySelectorAll('[data-material]').forEach((btn) => {
      btn.addEventListener('click', () => {
        calcState.material = btn.dataset.material;
        renderCalcControls();
        updateCalculator();
      });
    });

    floorWrap.querySelectorAll('[data-floor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        calcState.floors = btn.dataset.floor;
        renderCalcControls();
        updateCalculator();
      });
    });

    packageWrap.querySelectorAll('[data-pkg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        calcState.pkg = btn.dataset.pkg;
        renderCalcControls();
        updateCalculator();
      });
    });

    extrasWrap.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', () => {
        if (chk.checked) calcState.extras.add(chk.value);
        else calcState.extras.delete(chk.value);
        updateCalculator();
      });
    });
  }

  function updateCalculator() {
    const mat = cfg.calculator.materials[calcState.material];
    const fl = cfg.calculator.floorsMultiplier[calcState.floors];
    const pkg = cfg.calculator.packages[calcState.pkg];

    const baseCost = calcState.area * mat.pricePerSqm * fl.mult * pkg.mult;
    let extrasTotal = 0;
    calcState.extras.forEach((key) => {
      extrasTotal += cfg.calculator.extras[key].price;
    });

    const total = Math.round((baseCost + extrasTotal) / 10000) * 10000;
    const perSqm = Math.round(total / calcState.area);

    // Срок строительства
    const areaFactor = calcState.area > 180 ? 1.2 : calcState.area < 110 ? 0.85 : 1;
    const pkgFactor = calcState.pkg === 'turnkey' ? 1.25 : calcState.pkg === 'warm' ? 0.7 : 1;
    const months = Math.max(3, Math.round(mat.monthsBase * areaFactor * pkgFactor * 2) / 2);

    // Аннуитетный платёж по семейной ипотеке 6% (первый взнос 20%, 20 лет)
    const loan = total * (1 - cfg.calculator.downPaymentRatio);
    const monthlyRate = cfg.calculator.mortgageRate / 12;
    const payments = cfg.calculator.mortgageYears * 12;
    const annuity = loan * (monthlyRate * Math.pow(1 + monthlyRate, payments)) / (Math.pow(1 + monthlyRate, payments) - 1);

    areaValue.textContent = calcState.area;
    document.getElementById('calcTotal').textContent = formatRub(total);
    document.getElementById('calcPerSqm').textContent = `≈ ${formatRub(perSqm)} за м² с учётом выбранных опций`;
    document.getElementById('calcDuration').textContent = `~${months} мес.`;
    document.getElementById('calcMortgage').textContent = `от ${formatRub(annuity)}/мес`;

    document.getElementById('calcConfigSummary').innerHTML = `
      <li><span>Площадь и этажность</span><strong>${calcState.area} м² · ${fl.label}</strong></li>
      <li><span>Материал стен</span><strong>${mat.label}</strong></li>
      <li><span>Комплектация</span><strong>${pkg.label}</strong></li>
      <li><span>Доп. опции</span><strong>${calcState.extras.size ? calcState.extras.size + ' выбрано' : 'Нет'}</strong></li>
    `;
  }

  areaSlider.addEventListener('input', (e) => {
    calcState.area = Number(e.target.value);
    updateCalculator();
  });

  renderCalcControls();
  updateCalculator();

  /* ==================== 6. FAQ ACCORDION ==================== */
  document.querySelectorAll('.faq-item').forEach((item) => {
    const btn = item.querySelector('.faq-question');
    const ans = item.querySelector('.faq-answer');
    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach((other) => {
        other.classList.remove('open');
        other.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
        other.querySelector('.faq-answer').style.maxHeight = null;
      });
      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        ans.style.maxHeight = ans.scrollHeight + 'px';
      }
    });
  });

  /* ==================== 7. MODALS ==================== */
  const callbackModal = document.getElementById('callbackModal');
  const callbackForm = document.getElementById('callbackForm');

  function openModal(el) {
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.open').forEach((m) => {
      m.classList.remove('open');
      m.setAttribute('aria-hidden', 'true');
    });
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-open-callback]').forEach((btn) => {
    btn.addEventListener('click', () => {
      callbackForm.dataset.source = btn.dataset.openCallback || 'Обратный звонок';
      openModal(callbackModal);
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-close-modal]')) {
        closeAllModals();
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllModals();
      closeMobile();
    }
  });

  /* ==================== 8. PHONE MASK & FORMS ==================== */
  function formatRuPhone(value) {
    const digits = value.replace(/\D/g, '');
    if (!digits) return '';
    let clean = digits;
    if (clean[0] === '8' || clean[0] === '7') clean = clean.slice(1);
    clean = clean.slice(0, 10);
    let res = '+7';
    if (clean.length > 0) res += ' (' + clean.slice(0, 3);
    if (clean.length >= 4) res += ') ' + clean.slice(3, 6);
    if (clean.length >= 7) res += '-' + clean.slice(6, 8);
    if (clean.length >= 9) res += '-' + clean.slice(8, 10);
    return res;
  }

  function bindPhoneMasks(root = document) {
    root.querySelectorAll('.js-phone').forEach((input) => {
      if (input.dataset.maskBound) return;
      input.dataset.maskBound = '1';
      input.addEventListener('input', (e) => {
        e.target.value = formatRuPhone(e.target.value);
      });
    });
  }

  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toastText');
  let toastTimer = null;

  function showToast(message) {
    toastText.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 4500);
  }

  async function sendToTelegramIfConfigured(payload) {
    if (!cfg.telegramBotToken || !cfg.telegramChatId) return;
    const text = [
      `🏠 Новая заявка с сайта ${cfg.brandName}`,
      `Источник: ${payload.source}`,
      `Имя: ${payload.name}`,
      `Телефон: ${payload.phone}`,
      payload.calcSummary ? `\nРасчёт: ${payload.calcSummary}` : ''
    ].filter(Boolean).join('\n');

    try {
      await fetch(`https://api.telegram.org/bot${cfg.telegramBotToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: cfg.telegramChatId, text })
      });
    } catch (_) {
      // В демо-режиме молча игнорируем сетевые ошибки
    }
  }

  function bindForms(root = document) {
    root.querySelectorAll('.lead-form').forEach((form) => {
      if (form.dataset.formBound) return;
      form.dataset.formBound = '1';
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = form.querySelector('[name="name"]').value.trim();
        const phone = form.querySelector('[name="phone"]').value.trim();
        const digits = phone.replace(/\D/g, '');
        if (digits.length < 11) {
          showToast('Пожалуйста, введите корректный номер телефона.');
          return;
        }

        const source = form.dataset.source || 'Форма на сайте';
        const calcSummary = source.includes('Калькулятор')
          ? `${calcState.area} м², ${cfg.calculator.materials[calcState.material].label}, ${document.getElementById('calcTotal').textContent}`
          : '';

        await sendToTelegramIfConfigured({ name, phone, source, calcSummary });

        form.reset();
        closeAllModals();
        showToast(`Спасибо, ${name}! Заявка принята — отправим расчёт в течение 15 минут.`);
      });
    });
  }

  bindPhoneMasks();
  bindForms();

  /* ==================== 9. SCROLL REVEAL ==================== */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
})();
