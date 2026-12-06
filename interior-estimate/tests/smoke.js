'use strict';

// Lightweight browser-flow smoke test; no npm dependencies or real network.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const appSource = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const stylesSource = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
const listeners = {};
const storage = { projects: new Map(), settings: new Map() };

function request(run) {
  const req = {};
  queueMicrotask(() => {
    try { req.result = run(); req.onsuccess?.(); }
    catch (error) { req.error = error; req.onerror?.(); }
  });
  return req;
}

const fakeDb = {
  objectStoreNames: { contains: () => true },
  createObjectStore() {},
  transaction(name) {
    return { objectStore() {
      const map = storage[name];
      return {
        getAll: () => request(() => Array.from(map.values())),
        get: key => request(() => map.get(key)),
        put: value => request(() => {
          const key = name === 'settings' ? value.key : value.id;
          map.set(key, value);
          return key;
        }),
        delete: key => request(() => map.delete(key))
      };
    } };
  }
};

const indexedDB = {
  open() {
    const req = {};
    setTimeout(() => {
      req.result = fakeDb;
      req.onupgradeneeded?.();
      req.onsuccess?.();
    }, 0);
    return req;
  }
};

const elements = {};
function element(id) {
  return elements[id] || (elements[id] = {
    id, textContent: '', value: '', style: {}, attributes: {}, listeners: {},
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener(type, fn) { this.listeners[type] = fn; },
    setAttribute(name, value) { this.attributes[name] = value; this[name] = value; },
    click() {}, select() {}, remove() {}
  });
}
const main = element('main');
const nav = ['projects', 'room', 'estimate', 'clientQuote', 'send', 'more'].map(page => ({
  dataset: { page }, classList: { toggle() {} }
}));
const blobUrls = new Map();
const downloads = [];
let urlNumber = 0;
const URLMock = {
  createObjectURL(blob) {
    const url = `blob:smoke/${++urlNumber}`;
    blobUrls.set(url, blob);
    return url;
  },
  revokeObjectURL() {}
};

const document = {
  documentElement: { dataset: {} },
  getElementById: element,
  addEventListener(type, fn) { listeners[type] = fn; },
  querySelectorAll() { return nav; },
  createElement(tag) {
    if (tag === 'a') return {
      style: {},
      click() { downloads.push({ name: this.download, blob: blobUrls.get(this.href) }); },
      remove() {}
    };
    return { style: {}, click() {}, remove() {}, select() {} };
  },
  body: { appendChild() {} },
  execCommand() { return false; }
};
const clipboard = { text: '', async writeText(text) { this.text = text; } };
let printCalls = 0;
const localPreferences = new Map();
const localStorage = { getItem(key) { return localPreferences.get(key) ?? null; }, setItem(key, value) { localPreferences.set(key, String(value)); } };
const context = {
  console, document,
  window: { addEventListener() {}, scrollTo() {}, print() { printCalls++; } },
  navigator: { clipboard }, location: { protocol: 'http:' }, localStorage,
  indexedDB, URL: URLMock, Blob, TextEncoder, Uint8Array, DataView,
  Intl, Date, Math, JSON, Array, Number, String, parseFloat, Promise,
  Map, Set, RegExp, Error, atob, btoa, setTimeout, clearTimeout,
  confirm: () => true, alert() {}, crypto: require('node:crypto').webcrypto
};
context.globalThis = context;
vm.runInNewContext(appSource, context, { filename: 'app.js' });

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function click({ page, action, id } = {}) {
  const pageButton = page ? { dataset: { page } } : null;
  const actionButton = action ? { dataset: { action, id } } : null;
  await listeners.click({ target: { closest(selector) {
    return selector === '[data-page]' ? pageButton : selector === '[data-action]' ? actionButton : null;
  } } });
}
function zipLocalEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries = [];
  let offset = 0;
  while (offset + 30 <= bytes.length && view.getUint32(offset, true) === 0x04034b50) {
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const fileSize = view.getUint32(offset + 18, true);
    const name = new TextDecoder().decode(bytes.subarray(offset + 30, offset + 30 + nameLength));
    const dataOffset = offset + 30 + nameLength + extraLength;
    entries.push({ name, data: bytes.slice(dataOffset, dataOffset + fileSize) });
    offset = dataOffset + fileSize;
  }
  return entries;
}

(async () => {
  await wait(15);
  assert.equal(document.documentElement.dataset.theme, 'light', 'light theme is applied by default');
  assert.match(stylesSource, /--bg:#f5f6f2;.*--accent:#396d55;--accent-dark:#274d3c/, 'the original sage-and-cream palette is restored');
  assert.equal(element('themeColorMeta').content, '#f7f7f3', 'browser chrome uses the original warm theme color');
  element('themeToggle').listeners.click();
  assert.equal(document.documentElement.dataset.theme, 'dark', 'theme button switches to dark');
  assert.equal(element('themeColorMeta').content, '#111813', 'dark browser chrome matches the sage dark theme');
  assert.equal(localStorage.getItem('komnata-theme'), 'dark', 'theme choice persists locally');
  assert.equal(element('themeToggle').attributes['aria-pressed'], 'true');
  element('themeToggle').listeners.click();
  assert.equal(document.documentElement.dataset.theme, 'light', 'theme button switches back to light');
  assert.equal(element('themeColorMeta').content, '#f7f7f3', 'light browser chrome returns to the warm palette');
  assert.match(main.innerHTML, /Пока нет проектов/, 'empty projects state renders');

  await click({ action: 'new' });
  assert.match(main.innerHTML, /Исходные данные/, 'new project opens the room form');
  assert.match(main.innerHTML, /трюмо/, 'bedroom brief defaults are present');
  assert.match(main.innerHTML, /Откосы дверей и окна/, 'slope work can be selected');
  assert.match(main.innerHTML, /Перенести существующую розетку/, 'built-in minor electrical work is available');
  assert.match(main.innerHTML, /Локально подкрасить участок стены/, 'built-in local paint work is available');
  assert.match(main.innerHTML, /Транспортные расходы \/ доставка материалов/, 'material transport is available');
  assert.match(main.innerHTML, /Подъём материалов вручную на этаж/, 'material lifting is available');
  assert.match(main.innerHTML, /Вынос и вывоз мусора/, 'waste carry-out and hauling are separate');
  assert.match(main.innerHTML, /Свои работы по строкам/, 'custom work lines are available');
  assert.match(main.innerHTML, /Материалы к закупке/, 'the room form includes a live purchasing list');
  assert.match(main.innerHTML, /Слой штукатурки, мм/, 'plaster thickness is editable for the material estimate');
  assert.match(main.innerHTML, /Запас на закупку материалов/, 'purchase reserve is independent and editable');
  assert.match(main.innerHTML, /Тип монтажа кварцвинила/, 'glue-down and click vinyl are distinguished');

  listeners.input({ target: { dataset: { pfield: 'width' }, type: 'number', value: '5' } });
  await wait(550);
  const project = [...storage.projects.values()][0];
  assert.equal(project.width, 5, 'room form autosaves locally');
  let liveMaterials = element('liveMaterials').innerHTML;
  assert.match(liveMaterials, /Ламинат 33 класса/, 'default laminate finish creates a concrete line item');
  assert.match(liveMaterials, /Подложка под ламинат/, 'laminate includes an underlay line');
  assert.match(liveMaterials, /Цементно-песчаная смесь М200/, 'selected floor leveling creates dry-mix demand');
  assert.match(liveMaterials, /Расход: 20 м²/, 'material quantities update after changing room dimensions');
  assert.match(liveMaterials, /12 уп\. × 1,99 м² = 23,88 м²/, 'floor covering is rounded up to full packages plus reserve');
  assert.ok(element('liveMaterialTotal').textContent.includes('₽'), 'the live material subtotal is refreshed');
  listeners.input({ target: { dataset: { pfield: 'materialReservePct' }, type: 'number', value: '0' } });
  assert.match(element('liveMaterials').innerHTML, /К закупке: 11 уп\. × 1,99 м² = 21,89 м²/, 'zero material reserve reduces package count without changing the money reserve');
  listeners.input({ target: { dataset: { pfield: 'materialReservePct' }, type: 'number', value: '10' } });
  listeners.input({ target: { dataset: { pfield: 'doorCount' }, type: 'number', value: '2' } });
  assert.match(element('liveMetrics').innerHTML, /Стены без проёмов<\/span><b>45,24 м²/, 'changing opening count recalculates net wall area live');
  listeners.input({ target: { dataset: { pfield: 'doorCount' }, type: 'number', value: '1' } });

  await listeners.change({ target: { dataset: { pfield: 'wallFinish' }, type: 'select-one', value: 'wallpaper' } });
  liveMaterials = element('liveMaterials').innerHTML;
  assert.match(liveMaterials, /Флизелиновые обои/, 'wallpaper selection replaces paint coverage with wallpaper rolls');
  assert.match(liveMaterials, /Клей для флизелиновых обоев/, 'wallpaper selection also estimates adhesive');
  await listeners.change({ target: { dataset: { pfield: 'floorFinish' }, type: 'select-one', value: 'tile' } });
  liveMaterials = element('liveMaterials').innerHTML;
  assert.match(liveMaterials, /Напольная плитка Kerama Marazzi/, 'tile selection adds floor tile boxes');
  assert.match(liveMaterials, /Плиточный клей PLITONIT/, 'tile selection adds adhesive bags');
  assert.match(liveMaterials, /Цементная затирка для плитки/, 'tile selection adds grout packs');
  await listeners.change({ target: { dataset: { pfield: 'floorFinish' }, type: 'select-one', value: 'vinyl' } });
  assert.match(element('liveMaterials').innerHTML, /Клей-фиксатор для клеевого кварцвинила/, 'glue-down vinyl adds its adhesive');
  await listeners.change({ target: { dataset: { pfield: 'vinylMethod' }, type: 'select-one', value: 'click' } });
  assert.doesNotMatch(element('liveMaterials').innerHTML, /Клей-фиксатор для клеевого кварцвинила/, 'click vinyl omits adhesive');
  await listeners.change({ target: { dataset: { pfield: 'wallFinish' }, type: 'select-one', value: 'paint' } });
  await listeners.change({ target: { dataset: { pfield: 'floorFinish' }, type: 'select-one', value: 'laminate' } });
  await listeners.change({ target: { dataset: { pfield: 'vinylMethod' }, type: 'select-one', value: 'glue' } });
  listeners.input({ target: { dataset: { pfield: 'floorLevelThicknessMm' }, type: 'number', value: '0' } });
  assert.doesNotMatch(element('liveMaterials').innerHTML, /Цементно-песчаная смесь М200/, 'zero floor-leveling thickness removes the mixture line');
  listeners.input({ target: { dataset: { pfield: 'floorLevelThicknessMm' }, type: 'number', value: '30' } });
  await listeners.change({ target: { dataset: { task: 'floorLevel' }, checked: false } });
  assert.doesNotMatch(element('liveMaterials').innerHTML, /Цементно-песчаная смесь М200/, 'disabling floor leveling removes its materials');
  await listeners.change({ target: { dataset: { task: 'floorLevel' }, checked: true } });
  assert.match(element('liveMaterials').innerHTML, /Цементно-песчаная смесь М200/, 're-enabling floor leveling restores its materials');
  await wait(550);
  listeners.input({ target: { dataset: { pfield: 'outletMoveCount' }, type: 'number', value: '1' } });
  listeners.input({ target: { dataset: { pfield: 'materialDeliveryTrips' }, type: 'number', value: '1' } });
  listeners.input({ target: { dataset: { pfield: 'materialLiftBags' }, type: 'number', value: '2' } });
  listeners.input({ target: { dataset: { pfield: 'wasteHaulTrips' }, type: 'number', value: '1' } });
  await wait(550);
  assert.equal(storage.projects.get(project.id).outletMoveCount, 1, 'minor-work quantity autosaves');
  assert.equal(storage.projects.get(project.id).materialDeliveryTrips, 1, 'material delivery trips autosave');
  assert.equal(storage.projects.get(project.id).materialLiftBags, 2, 'material lifting quantity autosaves');
  assert.equal(storage.projects.get(project.id).wasteHaulTrips, 1, 'waste removal trips autosave separately');
  await click({ action: 'add-custom-work' });
  const customId = main.innerHTML.match(/data-custom-field="title" data-custom-id="([^"]+)"/)?.[1];
  assert.ok(customId, 'adding a custom work creates an editable row');
  listeners.input({ target: { dataset: { customField: 'title', customId }, type: 'text', value: 'Подмазать и подкрасить около розетки' } });
  listeners.input({ target: { dataset: { customField: 'qty', customId }, type: 'number', value: '0.5' } });
  listeners.input({ target: { dataset: { customField: 'rate', customId }, type: 'number', value: '700' } });
  await listeners.change({ target: { dataset: { customField: 'category', customId }, type: 'select-one', value: 'Стены и локальный ремонт' } });
  await wait(550);
  const savedCustom = storage.projects.get(project.id).customWorks[0];
  assert.equal(savedCustom.title, 'Подмазать и подкрасить около розетки', 'custom line title autosaves');
  assert.equal(savedCustom.qty, 0.5, 'custom line quantity autosaves');
  assert.equal(savedCustom.rate, 700, 'custom line rate autosaves');
  assert.equal(savedCustom.category, 'Стены и локальный ремонт', 'custom line section autosaves');

  const clientFields = {
    clientName: 'Ирина Петрова',
    clientPhone: '+7 999 123-45-67',
    clientEmail: 'irina@example.ru',
    address: 'г. Самара, ул. Молодогвардейская, д. 125, кв. 18'
  };
  for (const [key, value] of Object.entries(clientFields)) {
    listeners.input({ target: { dataset: { pfield: key }, type: 'text', value } });
  }
  await wait(550);
  for (const [key, value] of Object.entries(clientFields)) {
    assert.equal(storage.projects.get(project.id)[key], value, `client ${key} autosaves with the project`);
  }
  await click({ page: 'projects' });
  assert.match(main.innerHTML, /Ирина Петрова/, 'project card shows its client');
  assert.match(main.innerHTML, /Молодогвардейская/, 'project card shows its address');
  await click({ page: 'clientQuote' });
  assert.match(main.innerHTML, /Смета на ремонт помещения/, 'client-facing estimate renders');
  assert.match(main.innerHTML, /Ирина Петрова/, 'client quote includes the customer name');
  assert.match(main.innerHTML, /Молодогвардейская/, 'client quote includes the exact address');
  assert.match(main.innerHTML, /irina@example\.ru/, 'client quote includes customer contact details');
  assert.match(main.innerHTML, /Перенести существующую розетку/, 'client quote includes selected minor work');
  assert.match(main.innerHTML, /Транспортные расходы \/ доставка материалов/, 'client quote includes material delivery costs');
  assert.match(main.innerHTML, /Подъём материалов вручную на этаж/, 'client quote includes material lifting');
  assert.match(main.innerHTML, /Вынос строительного мусора из помещения/, 'client quote itemizes manual waste carry-out');
  assert.match(main.innerHTML, /Вывоз строительного мусора с объекта/, 'client quote itemizes vehicle waste removal');
  assert.match(main.innerHTML, /Доставка и подъём материалов/, 'client quote groups delivery and lifting');
  assert.match(main.innerHTML, /Подмазать и подкрасить около розетки/, 'client quote includes a custom micro-task');
  assert.match(main.innerHTML, /Электрика и освещение/, 'client quote groups electrical items');
  assert.match(main.innerHTML, /Стены и локальный ремонт/, 'client quote groups wall repairs');
  assert.match(main.innerHTML, /Подытог раздела/, 'client quote shows per-section subtotals');
  assert.match(main.innerHTML, /Итого · ориентир/, 'client quote presents the total');
  await click({ action: 'share-client-estimate' });
  assert.match(clipboard.text, /ПРЕДВАРИТЕЛЬНАЯ СМЕТА НА РЕМОНТ/, 'client estimate can be shared as text');
  assert.match(clipboard.text, /Ирина Петрова/);
  assert.match(clipboard.text, /Молодогвардейская/);
  assert.match(clipboard.text, /ЭЛЕКТРИКА И ОСВЕЩЕНИЕ/);
  assert.match(clipboard.text, /Подытог раздела «Стены и локальный ремонт»/);
  assert.match(clipboard.text, /купить .* уп\./, 'shareable client estimate includes package rounding');
  assert.match(clipboard.text, /расход .* запас/);
  await click({ action: 'print-quote' });
  assert.equal(printCalls, 1, 'print action opens the browser print dialog');
  await click({ page: 'room' });

  const photo1 = new Blob(['first-photo'], { type: 'image/jpeg' });
  photo1.name = 'photo-one.jpg';
  const photo2 = new Blob(['second-photo'], { type: 'image/png' });
  photo2.name = 'photo-two.png';
  await listeners.change({ target: { id: 'photoInput', files: [photo1, photo2], value: 'selected' } });
  assert.match(main.innerHTML, /photo-one.jpg/, 'local photos are rendered');

  await click({ page: 'send' });
  assert.match(main.innerHTML, /Фотографии для ZIP/, 'send page exposes photo selection');
  assert.match(main.innerHTML, /Данные клиента в ZIP/, 'send page exposes a separate privacy choice');
  assert.match(main.innerHTML, /выключено по умолчанию/, 'client data export is off by default');
  assert.match(main.innerHTML, /data-pcheck="includeClientDetailsForDesign"\s*>/, 'privacy checkbox starts unchecked');
  const label = { querySelector: () => ({ textContent: '' }) };
  await listeners.change({ target: {
    dataset: { photoExport: '0' }, checked: false,
    closest: () => label
  } });
  await wait(550);
  assert.equal(storage.projects.get(project.id).photos[0].includeInExport, false, 'photo choice autosaves');
  assert.match(element('briefText').value, /1 из 2/, 'brief preview reflects selected photo count');

  await click({ action: 'download-zip' });
  const zip = downloads.at(-1)?.blob;
  assert.ok(zip && zip.type === 'application/zip', 'ZIP is produced locally');
  const entries = zipLocalEntries(new Uint8Array(await zip.arrayBuffer()));
  const names = entries.map(entry => entry.name);
  assert.ok(names.includes('brief.txt'));
  assert.ok(names.includes('project.json'));
  assert.ok(names.includes('photos/01-photo-two.png'));
  assert.ok(!names.some(name => name.includes('photo-one')), 'unchecked photo is omitted from ZIP');
  const exported = JSON.parse(new TextDecoder().decode(entries.find(entry => entry.name === 'project.json').data));
  assert.equal(exported.project.photos.length, 1, 'only checked photos are listed in exported JSON');
  assert.equal(exported.project.customWorks[0].title, 'Подмазать и подкрасить около розетки', 'custom work rows persist in the design ZIP');
  assert.ok(exported.estimate.work.some(item => item.label === 'Перенести существующую розетку' && item.category === 'Электрика и освещение'), 'ZIP estimate includes the categorized minor work');
  assert.ok(exported.estimate.work.some(item => item.category === 'Доставка и подъём материалов'), 'ZIP estimate includes a logistics category');
  assert.ok(exported.estimate.work.some(item => item.label.includes('Вывоз строительного мусора с объекта')), 'ZIP estimate keeps waste hauling distinct from carry-out');
  const plasterPurchase = exported.estimate.materials.find(item => item.key === 'material:plaster');
  const laminatePurchase = exported.estimate.materials.find(item => item.key === 'material:laminate');
  assert.ok(plasterPurchase && plasterPurchase.packages === 18, 'ZIP includes plaster consumption rounded to 18 full 30 kg bags');
  assert.equal(plasterPurchase.packSize, 30, 'ZIP preserves the selected bag size');
  assert.ok(plasterPurchase.total > 0, 'ZIP includes an approximate cost for each purchased material');
  assert.ok(laminatePurchase && laminatePurchase.packages === 12, 'ZIP includes laminate packages rounded after purchase reserve');
  assert.ok(laminatePurchase.purchaseQty >= laminatePurchase.baseQty * 1.1, 'purchase quantity covers the material reserve');
  assert.equal(exported.project.photos[0].path, 'photos/01-photo-two.png');
  const brief = new TextDecoder().decode(entries.find(entry => entry.name === 'brief.txt').data);
  assert.match(brief, /Фото в пакете: 1 из 2/);
  for (const key of Object.keys(clientFields)) {
    assert.equal(Object.hasOwn(exported.project, key), false, `${key} is omitted from the default design ZIP`);
  }
  assert.doesNotMatch(JSON.stringify(exported), /Ирина Петрова|\+7 999 123-45-67|irina@example\.ru|Молодогвардейская/, 'private customer details are absent from default ZIP JSON');
  assert.doesNotMatch(brief, /Ирина Петрова|\+7 999 123-45-67|irina@example\.ru|Молодогвардейская/, 'private customer details are absent from default ZIP brief');

  await listeners.change({ target: { dataset: { pcheck: 'includeClientDetailsForDesign' }, checked: true } });
  await wait(550);
  assert.equal(storage.projects.get(project.id).includeClientDetailsForDesign, true, 'privacy choice autosaves with the project');
  await click({ action: 'download-zip' });
  const consentedZip = downloads.at(-1)?.blob;
  const consentedEntries = zipLocalEntries(new Uint8Array(await consentedZip.arrayBuffer()));
  const consentedProject = JSON.parse(new TextDecoder().decode(consentedEntries.find(entry => entry.name === 'project.json').data));
  for (const [key, value] of Object.entries(clientFields)) {
    assert.equal(consentedProject.project[key], value, `${key} is included only after explicit consent`);
  }
  assert.equal(consentedProject.project.includeClientDetailsForDesign, true, 'explicit privacy choice is recorded in the export');
  await listeners.change({ target: { dataset: { pcheck: 'includeClientDetailsForDesign' }, checked: false } });
  await wait(550);
  assert.equal(storage.projects.get(project.id).includeClientDetailsForDesign, false, 'privacy choice can be turned off again');
  if (process.env.SMOKE_ZIP_PATH) fs.writeFileSync(process.env.SMOKE_ZIP_PATH, Buffer.from(await zip.arrayBuffer()));

  await click({ page: 'estimate' });
  assert.match(main.innerHTML, /Предварительная смета/, 'estimate screen renders');
  assert.match(main.innerHTML, /Отделка оконных и дверных откосов/, 'slope cost appears in estimate');
  assert.match(main.innerHTML, /Гипсовая штукатурка/, 'final estimate lists specific construction materials');
  assert.match(main.innerHTML, /К закупке:/, 'final estimate shows reserved, package-rounded purchase quantities');
  assert.match(main.innerHTML, /автоматически не обновляются/i, 'estimate warns that prices are not live');
  assert.doesNotMatch(main.innerHTML, /Черновые материалы · ориентир/, 'legacy per-square-metre material aggregates are no longer used');

  await click({ page: 'rates' });
  assert.match(main.innerHTML, /Материалы и фасовки/, 'catalog exposes editable market material packages');
  assert.match(main.innerHTML, /Нормы расхода/, 'catalog exposes editable consumption assumptions');
  assert.match(main.innerHTML, /Грунтовка глубокого проникновения CT17/, 'specific material package is editable');
  assert.match(main.innerHTML, /плиточный клей/i, 'tile adhesive consumption can be reviewed');
  assert.match(main.innerHTML, /Перенести существующую розетку/, 'minor-work rate is editable in the catalog');
  assert.match(main.innerHTML, /Вывоз строительного мусора автомобилем/, 'waste hauling rate is editable in the catalog');
  listeners.input({ target: { dataset: { rate: 'wallPlaster' }, value: '600' } });
  listeners.input({ target: { dataset: { rate: 'laminatePackPrice' }, value: '1500' } });
  listeners.input({ target: { dataset: { rate: 'laminatePackSize' }, value: '2' } });
  listeners.input({ target: { dataset: { rate: 'outletMove' }, value: '2100' } });
  listeners.input({ target: { dataset: { rate: 'materialDeliveryTrip' }, value: '3000' } });
  listeners.input({ target: { dataset: { rate: 'wasteHaulTrip' }, value: '5000' } });
  await wait(500);
  assert.equal(storage.settings.get('rates').value.wallPlaster, 600, 'edited rates autosave locally');
  assert.equal(storage.settings.get('rates').value.laminatePackPrice, 1500, 'material package price autosaves locally');
  assert.equal(storage.settings.get('rates').value.laminatePackSize, 2, 'material package size autosaves locally');
  assert.equal(storage.settings.get('rates').value.outletMove, 2100, 'minor-work rates autosave locally');
  assert.equal(storage.settings.get('rates').value.materialDeliveryTrip, 3000, 'material transport rate autosaves locally');
  assert.equal(storage.settings.get('rates').value.wasteHaulTrip, 5000, 'waste hauling rate autosaves locally');
  await click({ page: 'estimate' });
  assert.match(main.innerHTML, /600 ₽/, 'estimate uses edited rate');
  assert.match(main.innerHTML, /2 100 ₽/, 'minor-work estimate uses its edited rate');
  assert.match(main.innerHTML, /3 000 ₽/, 'estimate uses edited delivery rate');
  assert.match(main.innerHTML, /5 000 ₽/, 'estimate uses edited waste hauling rate');
  assert.match(main.innerHTML, /11 уп\. × 2 м² = 22 м²/, 'changed pack size recalculates the number of laminate boxes');
  assert.match(main.innerHTML, /1 500 ₽ \/ упаковка/, 'changed pack price is used in the estimate');

  await click({ page: 'send' });
  await click({ action: 'copy-brief' });
  assert.match(clipboard.text, /ЗАПРОС НА ДИЗАЙН-ПРОЕКТ КОМНАТЫ/, 'text brief can be copied');

  console.log('Smoke test passed: themes, live material quantities, package rounding and price edits, client-card autosave, minor/custom work, logistics and waste items, category subtotals, client quote/share/print, private ZIP defaults, explicit consent, local photos, estimate and rates.');
  console.log(`ZIP contents verified: ${names.join(', ')}`);
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
