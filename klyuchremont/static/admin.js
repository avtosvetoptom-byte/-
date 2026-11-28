/* КлючРемонт · админка заявок.
   Токен живёт только в памяти вкладки, в sessionStorage не пишется.
   Дополнительно: сводка по статусам, поиск, фильтр, экспорт CSV. */
'use strict';

const state = { token: '', leads: [] };

const el = (sel) => document.querySelector(sel);
const rows = el('#rows');
const status = el('#admin-status');

const money = (n) => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
const PACKAGE = { cosmetic: 'Косметический', capital: 'Капитальный', designer: 'Дизайнерский' };
const STATUS = [['new', 'Новая'], ['contacted', 'Связались'], ['done', 'Завершена']];

function setStatus(text, ok) {
  status.textContent = text;
  status.dataset.state = ok ? 'ok' : '';
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Authorization': 'Bearer ' + state.token,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  if (response.status === 401) throw new Error('Нет доступа. Проверьте токен и настройку сервера.');
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Запрос не выполнен');
  return data;
}

async function load() {
  setStatus('Загрузка…');
  rows.replaceChildren();
  try {
    const data = await api('/api/leads');
    state.leads = data.leads;
    render();
    setStatus('Загружено: ' + data.leads.length + ' (до 500 последних)', true);
  } catch (error) {
    setStatus(error.message);
  }
}

function visibleLeads() {
  const query = (el('#search').value || '').trim().toLowerCase();
  const filter = el('#filter').value;
  return state.leads.filter((lead) => {
    if (filter !== 'all' && lead.status !== filter) return false;
    if (!query) return true;
    return [lead.name, lead.phone, lead.message, lead.id, PACKAGE[lead.package]]
      .join(' ').toLowerCase().includes(query);
  });
}

function renderSummary() {
  const box = el('#summary');
  box.replaceChildren();
  if (!state.leads.length) return;
  const total = state.leads.reduce((sum, lead) => sum + (Number(lead.estimate) || 0), 0);
  const facts = [
    ['Всего заявок', String(state.leads.length)],
    ['Новых', String(state.leads.filter((l) => l.status === 'new').length)],
    ['Сумма ориентиров', money(total)],
  ];
  for (const [label, value] of facts) {
    const card = document.createElement('div');
    card.className = 'summary-card';
    const small = document.createElement('span');
    small.textContent = label;
    const strong = document.createElement('strong');
    strong.textContent = value;
    card.append(small, strong);
    box.append(card);
  }
}

function render() {
  renderSummary();
  rows.replaceChildren();
  const leads = visibleLeads();
  if (!leads.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.className = 'empty';
    td.textContent = state.leads.length ? 'Ничего не найдено по фильтру.' : 'Заявок пока нет.';
    tr.append(td);
    rows.append(tr);
    return;
  }
  for (const lead of leads) {
    const tr = document.createElement('tr');

    const when = document.createElement('td');
    when.className = 'muted';
    when.textContent = lead.created + ' UTC';
    const ident = document.createElement('code');
    ident.textContent = lead.id;
    when.append(document.createElement('br'), ident);

    const client = document.createElement('td');
    const name = document.createElement('strong');
    name.textContent = lead.name;
    const phoneLink = document.createElement('a');
    phoneLink.href = 'tel:+' + lead.phone.replace(/\D/g, '');
    phoneLink.textContent = lead.phone;
    client.append(name, document.createElement('br'), phoneLink);

    const task = document.createElement('td');
    task.textContent = (PACKAGE[lead.package] || lead.package) + ', ' + lead.area + ' м²'
      + (lead.design ? ' + дизайн' : '') + (lead.message ? '. ' + lead.message : '');
    if (lead.source) {
      const tag = document.createElement('span');
      tag.className = 'source-tag';
      tag.textContent = 'источник: ' + lead.source;
      task.append(document.createElement('br'), tag);
    }

    const estimate = document.createElement('td');
    estimate.className = 'nowrap';
    estimate.textContent = money(lead.estimate);

    const statusCell = document.createElement('td');
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Статус заявки ' + lead.id);
    for (const [value, label] of STATUS) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      select.append(option);
    }
    select.value = lead.status;
    select.addEventListener('change', async () => {
      select.disabled = true;
      try {
        await api('/api/status', {
          method: 'POST',
          body: JSON.stringify({ id: lead.id, status: select.value }),
        });
        lead.status = select.value;
        renderSummary();
        setStatus('Статус заявки ' + lead.id + ' сохранён', true);
      } catch (error) {
        select.value = lead.status;
        setStatus(error.message);
      } finally {
        select.disabled = false;
      }
    });
    statusCell.append(select);

    tr.append(when, client, task, estimate, statusCell);
    rows.append(tr);
  }
}

function exportCsv() {
  const leads = visibleLeads();
  if (!leads.length) { setStatus('Нечего экспортировать'); return; }
  const escape = (value) => '"' + String(value ?? '').replace(/"/g, '""') + '"';
  const head = ['Дата UTC', 'Номер', 'Имя', 'Телефон', 'Пакет', 'Площадь', 'Дизайн', 'Ориентир', 'Сообщение', 'Источник', 'Статус'];
  const lines = [head.map(escape).join(';')];
  for (const lead of leads) {
    lines.push([
      lead.created, lead.id, lead.name, lead.phone, PACKAGE[lead.package] || lead.package,
      lead.area, lead.design ? 'да' : 'нет', lead.estimate, lead.message, lead.source,
      (STATUS.find(([value]) => value === lead.status) || [])[1] || lead.status,
    ].map(escape).join(';'));
  }
  // BOM + ; — так Excel открывает русский CSV без «кракозябр».
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'klyuchremont-zayavki-' + new Date().toISOString().slice(0, 10) + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus('Экспортировано строк: ' + leads.length, true);
}

el('#login').addEventListener('submit', (event) => {
  event.preventDefault();
  state.token = el('#token').value;
  el('#token').value = '';
  load();
});

el('#logout').addEventListener('click', () => {
  state.token = '';
  state.leads = [];
  rows.replaceChildren();
  el('#summary').replaceChildren();
  setStatus('Вы вышли');
});

el('#search').addEventListener('input', render);
el('#filter').addEventListener('change', render);
el('#export').addEventListener('click', exportCsv);
