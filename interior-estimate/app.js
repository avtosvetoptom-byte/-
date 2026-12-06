(()=>{
'use strict';
const DB_NAME='komnata-projects-v2',DB_VERSION=1,MAX_PHOTOS=8,MAX_IMAGE_EDGE=2200;
const WORK_GROUPS=[
  'Подготовка и демонтаж',
  'Доставка и подъём материалов',
  'Стены и локальный ремонт',
  'Потолок',
  'Пол, плинтус и покрытие',
  'Электрика и освещение',
  'Двери, окна и откосы',
  'Монтаж и мелкие работы',
  'Уборка и вывоз',
  'Прочие работы'
];
const CUSTOM_WORK_UNITS=['шт.','м','пог. м','м²','час','компл.','рейс','мешок','этаж'];
const MICRO_WORKS=[
  {field:'furnitureMoveCount',label:'Переставить или вынести предмет мебели',unit:'шт.',rateKey:'furnitureMove',category:'Подготовка и демонтаж'},
  {field:'floorProtectionArea',label:'Укрыть пол защитным материалом',unit:'м²',rateKey:'floorProtection',category:'Подготовка и демонтаж'},
  {field:'materialDeliveryTrips',label:'Транспортные расходы / доставка материалов на объект',unit:'рейс',rateKey:'materialDeliveryTrip',category:'Доставка и подъём материалов'},
  {field:'materialLiftBags',label:'Подъём материалов вручную на этаж (мешок до 30 кг)',unit:'мешок',rateKey:'materialLiftBag',category:'Доставка и подъём материалов'},
  {field:'wallRepairArea',label:'Заделать локальную выбоину или скол стены',unit:'м²',rateKey:'wallRepair',category:'Стены и локальный ремонт'},
  {field:'crackRepairMeters',label:'Заделать трещину или стык на стене',unit:'пог. м',rateKey:'crackRepair',category:'Стены и локальный ремонт'},
  {field:'wallPuttySpotArea',label:'Локально прошпаклевать участок стены',unit:'м²',rateKey:'wallPuttySpot',category:'Стены и локальный ремонт'},
  {field:'wallPrimerSpotArea',label:'Загрунтовать отдельный участок стены',unit:'м²',rateKey:'wallPrimerSpot',category:'Стены и локальный ремонт'},
  {field:'wallPaintSpotArea',label:'Локально подкрасить участок стены',unit:'м²',rateKey:'wallPaintSpot',category:'Стены и локальный ремонт'},
  {field:'wallpaperPatchArea',label:'Подклеить или заменить фрагмент обоев',unit:'м²',rateKey:'wallpaperPatch',category:'Стены и локальный ремонт'},
  {field:'ceilingRepairArea',label:'Заделать локальный дефект потолка',unit:'м²',rateKey:'ceilingRepairSpot',category:'Потолок'},
  {field:'ceilingPaintSpotArea',label:'Локально подкрасить участок потолка',unit:'м²',rateKey:'ceilingPaintSpot',category:'Потолок'},
  {field:'skirtingRemoveMeters',label:'Снять старый плинтус',unit:'пог. м',rateKey:'skirtingRemove',category:'Пол, плинтус и покрытие'},
  {field:'skirtingInstallMeters',label:'Установить плинтус',unit:'пог. м',rateKey:'skirtingInstall',category:'Пол, плинтус и покрытие'},
  {field:'thresholdInstallCount',label:'Установить порожек или стыковочный профиль',unit:'шт.',rateKey:'thresholdInstall',category:'Пол, плинтус и покрытие'},
  {field:'siliconeSealMeters',label:'Обновить герметик или заделать шов',unit:'пог. м',rateKey:'siliconeSeal',category:'Пол, плинтус и покрытие'},
  {field:'outletMoveCount',label:'Перенести существующую розетку',unit:'шт.',rateKey:'outletMove',category:'Электрика и освещение'},
  {field:'outletInstallCount',label:'Установить дополнительную розетку',unit:'шт.',rateKey:'outletInstall',category:'Электрика и освещение'},
  {field:'switchMoveCount',label:'Перенести выключатель',unit:'шт.',rateKey:'switchMove',category:'Электрика и освещение'},
  {field:'mechanismReplaceCount',label:'Заменить механизм розетки или выключателя',unit:'шт.',rateKey:'mechanismReplace',category:'Электрика и освещение'},
  {field:'lightFixtureInstallCount',label:'Установить или подключить светильник',unit:'шт.',rateKey:'lightFixtureInstall',category:'Электрика и освещение'},
  {field:'cableChannelMeters',label:'Проложить кабель-канал',unit:'пог. м',rateKey:'cableChannel',category:'Электрика и освещение'},
  {field:'doorHardwareAdjustCount',label:'Отрегулировать дверь или заменить фурнитуру',unit:'шт.',rateKey:'doorHardwareAdjust',category:'Двери, окна и откосы'},
  {field:'windowSealMeters',label:'Заделать небольшой шов у окна или подоконника',unit:'пог. м',rateKey:'windowSeal',category:'Двери, окна и откосы'},
  {field:'shelfHangCount',label:'Повесить полку или карниз для штор',unit:'шт.',rateKey:'shelfHang',category:'Монтаж и мелкие работы'},
  {field:'mirrorHangCount',label:'Повесить зеркало или картину',unit:'шт.',rateKey:'mirrorHang',category:'Монтаж и мелкие работы'},
  {field:'furnitureAssemblyHours',label:'Сборка или мелкая подгонка мебели',unit:'час',rateKey:'furnitureAssemblyHour',category:'Монтаж и мелкие работы'},
  {field:'finalCleaningArea',label:'Финишная уборка после работ',unit:'м²',rateKey:'finalCleaning',category:'Уборка и вывоз'}
];
const WORK_CATEGORY_BY_KEY={
  demoWalls:'Подготовка и демонтаж',plasterWalls:'Стены и локальный ремонт',puttyWalls:'Стены и локальный ремонт',wallFinish:'Стены и локальный ремонт',
  ceilingPrep:'Потолок',ceilingPaint:'Потолок',beam:'Потолок',cove:'Потолок',
  floorDemo:'Пол, плинтус и покрытие',floorLevel:'Пол, плинтус и покрытие',floorFinish:'Пол, плинтус и покрытие',
  electricPoints:'Электрика и освещение',cable:'Электрика и освещение',doors:'Двери, окна и откосы',slopes:'Двери, окна и откосы',
  waste:'Уборка и вывоз',extraWork:'Прочие работы'
};
const DEFAULT_RATES={
  demoWall:180,wallPlaster:505,wallPutty:355,wallPaint:300,wallpaper:330,
  ceilingPrep:450,ceilingPaint:300,floorDemo:130,floorLevel:465,
  floorLaminate:400,floorVinyl:420,floorTile:1300,electricalPoint:650,
  cableMeter:100,doorInstall:3500,slopeFinish:500,wasteBag:150,beamFinish:500,coveFinish:350,
  // Old aggregate material rates remain only so existing backups can still be read.
  roughMaterialsPerM2:2500,finishMaterialsPerM2:5000,tileMaterialsPerM2:6500,
  doorMaterials:18000,electricalMaterialsPerPoint:800,
  materialDeliveryTrip:2800,materialLiftBag:120,wasteHaulTrip:4500,
  furnitureMove:500,floorProtection:80,wallRepair:900,crackRepair:250,wallPuttySpot:380,
  wallPrimerSpot:80,wallPaintSpot:350,wallpaperPatch:650,ceilingRepairSpot:1100,ceilingPaintSpot:450,
  skirtingRemove:80,skirtingInstall:280,thresholdInstall:700,siliconeSeal:180,
  outletMove:1800,outletInstall:1000,switchMove:1600,mechanismReplace:350,lightFixtureInstall:950,cableChannel:250,
  doorHardwareAdjust:600,windowSeal:250,shelfHang:600,mirrorHang:700,furnitureAssemblyHour:850,finalCleaning:120,
  // Pack sizes and approximate retail prices (editable in the rate catalogue).
  plasterPackSize:30,plasterPackPrice:518,puttyPackSize:20,puttyPackPrice:918,
  primerPackSize:10,primerPackPrice:1272,paintPackSize:9,paintPackPrice:2524,
  wallpaperPackSize:9,wallpaperPackPrice:1200,wallpaperGluePackSize:.5,wallpaperGluePackPrice:350,
  floorMixPackSize:25,floorMixPackPrice:180,laminatePackSize:1.99,laminatePackPrice:1361.16,
  underlayPackSize:5.25,underlayPackPrice:719,vinylPackSize:2.5,vinylPackPrice:2962.5,
  vinylGluePackSize:5,vinylGluePackPrice:3130,tilePackSize:1.37,tilePackPrice:1119.29,
  tileAdhesivePackSize:25,tileAdhesivePackPrice:555,groutPackSize:2,groutPackPrice:421,
  doorPackSize:1,electricalPackSize:1,cablePackSize:1,cablePerMeter:134,
  protectionPackSize:18,protectionPackPrice:436,skirtingPackSize:2.2,skirtingPackPrice:297,
  thresholdPackSize:1,thresholdPackPrice:700,siliconePackSize:1,siliconePackPrice:350,
  cableDuctPackSize:2,cableDuctPackPrice:180,fasteningPackSize:10,fasteningPackPrice:250,
  // Starting consumption assumptions; adjust to the selected product and substrate.
  primerLitersPerM2:.15,plasterKgPerM2PerMm:.9,puttyKgPerM2PerMm:1.2,
  screedKgPerM2PerMm:1.9,paintM2PerLiterPerCoat:9,wallpaperGlueKgPerM2:.025,
  vinylGlueKgPerM2:.2,tileAdhesiveKgPerM2PerMm:1.3,tileAdhesiveLayerMm:5,tileGroutKgPerM2:.3,
  siliconeMetersPerTube:3,crackPuttyKgPerMeter:.25,beamAreaPerMeter:.35,coveAreaPerMeter:.12
};
const MATERIAL_CATALOG=[
  {key:'plaster',label:'Гипсовая штукатурка, ориентир «Старатели»',unit:'кг',packSizeKey:'plasterPackSize',priceKey:'plasterPackPrice',packName:'мешок',countUnit:'меш.',sourceUrl:'https://samara.lemanapro.ru/product/shtukaturka-gipsovaya-starateli-30-kg-11863717/'},
  {key:'putty',label:'Финишная шпаклёвка Vetonit LR+',unit:'кг',packSizeKey:'puttyPackSize',priceKey:'puttyPackPrice',packName:'мешок',countUnit:'меш.',sourceUrl:'https://samara.lemanapro.ru/catalogue/shpaklevki/weber-vetonit-lr/'},
  {key:'primer',label:'Грунтовка глубокого проникновения CT17',unit:'л',packSizeKey:'primerPackSize',priceKey:'primerPackPrice',packName:'канистра',countUnit:'кан.',sourceUrl:'https://samara.lemanapro.ru/catalogue/gruntovki/'},
  {key:'paint',label:'Интерьерная краска для стен/потолка',unit:'л',packSizeKey:'paintPackSize',priceKey:'paintPackPrice',packName:'ведро',countUnit:'вед.',sourceUrl:'https://samara.lemanapro.ru/product/kraska-dlya-sten-i-potolkov-akrilovaya-ozon-vd-ak-214a-14-cvet-belyy-9-l-90602899/'},
  {key:'wallpaper',label:'Флизелиновые обои 1,06 × 10 м',unit:'м²',packSizeKey:'wallpaperPackSize',priceKey:'wallpaperPackPrice',packName:'рулон',countUnit:'рул.',sourceUrl:'https://samara.lemanapro.ru/product/oboi-flizelinovye-106x10-m-romb-cvet-korichnevyy-pa-7441-28-18609771/'},
  {key:'wallpaperGlue',label:'Клей для флизелиновых обоев',unit:'кг',packSizeKey:'wallpaperGluePackSize',priceKey:'wallpaperGluePackPrice',packName:'пачка',countUnit:'пач.'},
  {key:'floorMix',label:'Цементно-песчаная смесь М200 для пола',unit:'кг',packSizeKey:'floorMixPackSize',priceKey:'floorMixPackPrice',packName:'мешок',countUnit:'меш.',sourceUrl:'https://alstroyka.ru/catalog/tsement/'},
  {key:'laminate',label:'Ламинат 33 класса',unit:'м²',packSizeKey:'laminatePackSize',priceKey:'laminatePackPrice',packName:'упаковка',countUnit:'уп.',sourceUrl:'https://samara.lemanapro.ru/catalogue/laminat/klass-33/'},
  {key:'underlay',label:'Подложка под ламинат, листовая',unit:'м²',packSizeKey:'underlayPackSize',priceKey:'underlayPackPrice',packName:'упаковка',countUnit:'уп.',sourceUrl:'https://samara.lemanapro.ru/product/podlozhka-pod-napolnoe-pokrytie-solid-listovaya-pod-laminat-sinyaya-5-mm-525-m-91330378/'},
  {key:'vinyl',label:'Кварцвинил / ПВХ-плитка',unit:'м²',packSizeKey:'vinylPackSize',priceKey:'vinylPackPrice',packName:'упаковка',countUnit:'уп.',sourceUrl:'https://samara.lemanapro.ru/product/pvh-plitka-jazz-horas-41-klass-tolshchina-21-mm-25-m-83232909/'},
  {key:'vinylGlue',label:'Клей-фиксатор для клеевого кварцвинила',unit:'кг',packSizeKey:'vinylGluePackSize',priceKey:'vinylGluePackPrice',packName:'ведро',countUnit:'вед.',sourceUrl:'https://samara.lemanapro.ru/product/pvh-plitka-jazz-horas-41-klass-tolshchina-21-mm-25-m-83232909/'},
  {key:'tile',label:'Напольная плитка Kerama Marazzi, ориентир',unit:'м²',packSizeKey:'tilePackSize',priceKey:'tilePackPrice',packName:'коробка',countUnit:'кор.'},
  {key:'tileAdhesive',label:'Плиточный клей PLITONIT B Pro',unit:'кг',packSizeKey:'tileAdhesivePackSize',priceKey:'tileAdhesivePackPrice',packName:'мешок',countUnit:'меш.',sourceUrl:'https://samara.lemanapro.ru/product/kley-dlya-plitki-plitonit-b-pro-25-kg-85999354/'},
  {key:'grout',label:'Цементная затирка для плитки',unit:'кг',packSizeKey:'groutPackSize',priceKey:'groutPackPrice',packName:'пачка',countUnit:'пач.'},
  {key:'door',label:'Комплект межкомнатной двери (полотно, коробка, наличники)',unit:'компл.',packSizeKey:'doorPackSize',priceKey:'doorMaterials',packName:'комплект',countUnit:'компл.',inlineUnit:true,applyReserve:false},
  {key:'electricalKit',label:'Базовый комплект электроточки (ориентир)',unit:'компл.',packSizeKey:'electricalPackSize',priceKey:'electricalMaterialsPerPoint',packName:'комплект',countUnit:'компл.',inlineUnit:true,applyReserve:false},
  {key:'cable',label:'Кабель ВВГнг-LS 3×2,5, отрез',unit:'м',packSizeKey:'cablePackSize',priceKey:'cablePerMeter',packName:'метр',countUnit:'м',inlineUnit:true},
  {key:'protection',label:'Защитная плёнка для пола 6 × 3 м',unit:'м²',packSizeKey:'protectionPackSize',priceKey:'protectionPackPrice',packName:'рулон',countUnit:'рул.'},
  {key:'skirting',label:'ПВХ-плинтус длиной 2,2 м',unit:'м',packSizeKey:'skirtingPackSize',priceKey:'skirtingPackPrice',packName:'рейка',countUnit:'шт.'},
  {key:'threshold',label:'Порожек / стыковочный профиль',unit:'шт.',packSizeKey:'thresholdPackSize',priceKey:'thresholdPackPrice',packName:'профиль',countUnit:'шт.',inlineUnit:true,applyReserve:false},
  {key:'silicone',label:'Санитарный герметик',unit:'туб.',packSizeKey:'siliconePackSize',priceKey:'siliconePackPrice',packName:'туба',countUnit:'туб.',inlineUnit:true},
  {key:'cableDuct',label:'Кабель-канал ПВХ, длина 2 м',unit:'м',packSizeKey:'cableDuctPackSize',priceKey:'cableDuctPackPrice',packName:'рейка',countUnit:'шт.'},
  {key:'fasteners',label:'Универсальные крепежи для полок/зеркал',unit:'шт.',packSizeKey:'fasteningPackSize',priceKey:'fasteningPackPrice',packName:'упаковка',countUnit:'уп.'}
];
const MATERIAL_NORMS=[
  {key:'primerLitersPerM2',label:'Грунтовка: литров на м² за один слой',unit:'л / м²',step:.01},
  {key:'plasterKgPerM2PerMm',label:'Штукатурка: кг на м² на 1 мм слоя',unit:'кг / м² / мм',step:.1},
  {key:'puttyKgPerM2PerMm',label:'Шпаклёвка: кг на м² на 1 мм слоя',unit:'кг / м² / мм',step:.1},
  {key:'screedKgPerM2PerMm',label:'ЦПС: кг на м² на 1 мм слоя',unit:'кг / м² / мм',step:.1},
  {key:'paintM2PerLiterPerCoat',label:'Краска: м² на 1 л за один слой',unit:'м² / л',step:.5},
  {key:'wallpaperGlueKgPerM2',label:'Обойный клей: кг на м² обоев',unit:'кг / м²',step:.005},
  {key:'vinylGlueKgPerM2',label:'Клей для ПВХ: кг на м²',unit:'кг / м²',step:.01},
  {key:'tileAdhesiveKgPerM2PerMm',label:'Плиточный клей: кг на м² на 1 мм слоя',unit:'кг / м² / мм',step:.1},
  {key:'tileAdhesiveLayerMm',label:'Средний слой плиточного клея',unit:'мм',step:.5},
  {key:'tileGroutKgPerM2',label:'Затирка: кг на м² плитки',unit:'кг / м²',step:.05},
  {key:'siliconeMetersPerTube',label:'Герметик: погонных метров из одной тубы',unit:'м / туба',step:.5},
  {key:'crackPuttyKgPerMeter',label:'Шпаклёвка для трещины: кг на погонный метр',unit:'кг / м',step:.05},
  {key:'beamAreaPerMeter',label:'Условная площадь отделки балки на 1 пог. м',unit:'м² / м',step:.05},
  {key:'coveAreaPerMeter',label:'Условная площадь отделки закругления на 1 пог. м',unit:'м² / м',step:.02}
];
const RATE_FIELDS=[
  {key:'demoWall',label:'Снятие старой отделки стен',unit:'₽ / м²',group:'Работы'},
  {key:'wallPlaster',label:'Штукатурка стен по маякам',unit:'₽ / м²',group:'Работы'},
  {key:'wallPutty',label:'Шпаклёвка стен под финиш',unit:'₽ / м²',group:'Работы'},
  {key:'wallPaint',label:'Покраска стен, 2 слоя',unit:'₽ / м²',group:'Работы'},
  {key:'wallpaper',label:'Поклейка обоев',unit:'₽ / м²',group:'Работы'},
  {key:'ceilingPrep',label:'Подготовка потолка',unit:'₽ / м²',group:'Работы'},
  {key:'ceilingPaint',label:'Покраска потолка, 2 слоя',unit:'₽ / м²',group:'Работы'},
  {key:'floorDemo',label:'Демонтаж старого пола',unit:'₽ / м²',group:'Работы'},
  {key:'floorLevel',label:'Стяжка / выравнивание пола',unit:'₽ / м²',group:'Работы'},
  {key:'floorLaminate',label:'Укладка ламината',unit:'₽ / м²',group:'Работы'},
  {key:'floorVinyl',label:'Укладка кварцвинила',unit:'₽ / м²',group:'Работы'},
  {key:'floorTile',label:'Укладка плитки до 60×60',unit:'₽ / м²',group:'Работы'},
  {key:'electricalPoint',label:'Электроточка: работа',unit:'₽ / точку',group:'Работы'},
  {key:'cableMeter',label:'Прокладка кабеля',unit:'₽ / м',group:'Работы'},
  {key:'doorInstall',label:'Установка межкомнатной двери',unit:'₽ / шт.',group:'Работы'},
  {key:'slopeFinish',label:'Отделка оконных и дверных откосов',unit:'₽ / пог. м',group:'Работы'},
  {key:'wasteBag',label:'Вынос мусора из помещения до места накопления, мешок до 40 кг',unit:'₽ / мешок',group:'Работы'},
  {key:'wasteHaulTrip',label:'Вывоз строительного мусора автомобилем / контейнером',unit:'₽ / рейс',group:'Работы'},
  {key:'beamFinish',label:'Отделка балки',unit:'₽ / пог. м',group:'Работы'},
  {key:'coveFinish',label:'Аккуратная отделка закругления',unit:'₽ / пог. м',group:'Работы'}
].concat(MICRO_WORKS.map(item=>({key:item.rateKey,label:item.label,unit:`₽ / ${item.unit}`,group:'Мелкие работы'})));
const defaultTasks={demoWalls:true,plasterWalls:true,puttyWalls:true,wallFinish:true,ceilingPrep:true,ceilingPaint:true,demoFloor:true,floorLevel:true,floorFinish:true,electrical:true,doors:true,slopes:true,waste:true,beam:true,cove:true};
let db=null,state={page:'projects',projects:[],current:null,rates:{...DEFAULT_RATES},installPrompt:null};
let ratesSaveTimer=null,currentTheme=document.documentElement?.dataset?.theme==='dark'?'dark':'light';
const main=document.getElementById('main'),toastEl=document.getElementById('toast');let objectUrls=[],autosaveTimer=null;
const fmt=(n,dec=0)=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:dec}).format(Number.isFinite(Number(n))?Number(n):0);
const money=n=>`${fmt(Math.round(Number(n)||0))} ₽`;
const num=(v,d=0)=>{const n=parseFloat(String(v??'').replace(',','.'));return Number.isFinite(n)?n:d};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Date().toLocaleDateString('ru-RU');
function notify(text){toastEl.textContent=text;toastEl.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>toastEl.classList.remove('show'),2800)}
function applyTheme(theme,persist=true){currentTheme=theme==='dark'?'dark':'light';const root=document.documentElement;if(root)root.dataset.theme=currentTheme;const toggle=document.getElementById('themeToggle'),iconEl=document.getElementById('themeIcon'),meta=document.getElementById('themeColorMeta');const label=currentTheme==='dark'?'Переключить на светлую тему':'Переключить на тёмную тему';if(toggle){toggle.setAttribute('aria-label',label);toggle.setAttribute('title',label);toggle.setAttribute('aria-pressed',String(currentTheme==='dark'))}if(iconEl)iconEl.textContent=currentTheme==='dark'?'☀':'☾';if(meta)meta.content=currentTheme==='dark'?'#111813':'#f7f7f3';if(persist){try{localStorage.setItem('komnata-theme',currentTheme)}catch(e){}}}
applyTheme(currentTheme,false);
document.getElementById('themeToggle').addEventListener('click',()=>applyTheme(currentTheme==='dark'?'light':'dark'));
function openDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains('projects'))d.createObjectStore('projects',{keyPath:'id'});if(!d.objectStoreNames.contains('settings'))d.createObjectStore('settings',{keyPath:'key'})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function dbRequest(store,mode,fn){return new Promise((resolve,reject)=>{const tx=db.transaction(store,mode),os=tx.objectStore(store),req=fn(os);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
const getAllProjects=()=>dbRequest('projects','readonly',os=>os.getAll());
const putProject=p=>dbRequest('projects','readwrite',os=>os.put(p));
const removeProject=id=>dbRequest('projects','readwrite',os=>os.delete(id));
const getSetting=key=>dbRequest('settings','readonly',os=>os.get(key));
const putSetting=(key,value)=>dbRequest('settings','readwrite',os=>os.put({key,value}));
function freshProject(){
  const id=globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2,9)}`;
  const p={id,name:'Спальня в сталинке',type:'Спальня',city:'Самара',clientName:'',clientPhone:'',clientEmail:'',address:'',includeClientDetailsForDesign:false,width:4,length:4,height:2.8,doorCount:1,doorWidth:.8,doorHeight:2,windowCount:1,windowWidth:1.4,windowHeight:1.4,beam:true,beamLength:4,cove:true,wallFinish:'paint',floorFinish:'laminate',style:'Современно, тёплые нейтральные тона',notes:'Кровать изголовьем у левой стены; предусмотреть шкаф и трюмо. Сохранить балку слева и плавное закругление потолка. Предпочтение — современный, простой вид.',electricalPoints:6,cableMeters:20,wasteBags:4,wasteHaulTrips:0,reservePct:10,materialReservePct:10,roughWastePct:10,plasterThicknessMm:10,puttyThicknessMm:1,floorLevelThicknessMm:30,slopeDepthCm:15,vinylMethod:'glue',extraWork:0,extraMaterials:0,tasks:{...defaultTasks},customWorks:[],photos:[],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
  for(const item of MICRO_WORKS)p[item.field]=0;
  return p;
}
function cleanProject(p){const f=freshProject();return{...f,...p,materialReservePct:Math.max(0,num(p?.materialReservePct,num(p?.roughWastePct,f.materialReservePct))),tasks:{...defaultTasks,...(p?.tasks||{})},customWorks:Array.isArray(p?.customWorks)?p.customWorks.map((item,i)=>({id:String(item.id||`custom-${i+1}`),title:String(item.title||''),category:WORK_GROUPS.includes(item.category)?item.category:'Прочие работы',qty:Math.max(0,num(item.qty)),unit:CUSTOM_WORK_UNITS.includes(String(item.unit))?String(item.unit):'шт.',rate:Math.max(0,num(item.rate))})):[],photos:Array.isArray(p?.photos)?p.photos:[]}}
function makeMaterialLine(key,qty,r,reservePct,options={}){
  const def=MATERIAL_CATALOG.find(item=>item.key===key),baseQty=Math.max(0,num(qty));
  if(!def||baseQty<=0)return null;
  const configuredPackSize=num(r[def.packSizeKey],1),packSize=configuredPackSize>0?configuredPackSize:1;
  const packPrice=Math.max(0,num(r[def.priceKey]));
  const useReserve=options.applyReserve!==false&&def.applyReserve!==false;
  const reserveQty=useReserve?baseQty*Math.max(0,reservePct)/100:0;
  const packages=Math.max(1,Math.ceil((baseQty+reserveQty-1e-8)/packSize));
  return{
    key:`material:${key}`,kind:'material',label:options.label||def.label,
    baseQty,reserveQty,reservePct:useReserve?Math.max(0,reservePct):0,
    qty:packages,packages,unit:def.countUnit,total:packages*packPrice,rate:packPrice,
    packSize,purchaseQty:packages*packSize,requirementUnit:def.unit,
    packName:def.packName,countUnit:def.countUnit,packPrice,inlineUnit:!!def.inlineUnit,
    sourceUrl:def.sourceUrl||''
  };
}
function materialPurchaseText(item){
  if(item.inlineUnit)return`${fmt(item.purchaseQty,item.requirementUnit==='м'?1:2)} ${item.requirementUnit}`;
  return`${fmt(item.qty)} ${item.countUnit} × ${fmt(item.packSize,2)} ${item.requirementUnit} = ${fmt(item.purchaseQty,2)} ${item.requirementUnit}`;
}
function materialText(item){
  if(item.kind!=='material')return`- ${item.label}: ${fmt(item.qty,2)} ${item.unit} × ${money(item.rate)} = ${money(item.total)}`;
  const reserve=item.reserveQty>0?` + запас ${fmt(item.reserveQty,2)} ${item.requirementUnit} (${fmt(item.reservePct)}%)`:' без дополнительного запаса';
  const priceUnit=item.inlineUnit?(item.requirementUnit==='м'?'м':item.packName):item.packName;
  return`- ${item.label}: расход ${fmt(item.baseQty,2)} ${item.requirementUnit}${reserve}; купить ${materialPurchaseText(item)}; ${money(item.packPrice)} / ${priceUnit}; сумма ${money(item.total)}`;
}
function materialRowsMarkup(items){
  if(!items.length)return`<p class="sub">Пока нет включённых позиций. Добавь размеры, отделку или работы — список обновится автоматически.</p>`;
  return`<div class="line-list material-list">${items.map(item=>item.kind==='material'?`<div class="line-item material-line"><div><b>${esc(item.label)}</b><small>Расход: ${fmt(item.baseQty,2)} ${esc(item.requirementUnit)}${item.reserveQty>0?` + запас ${fmt(item.reserveQty,2)} ${esc(item.requirementUnit)} (${fmt(item.reservePct)}%)`:' · запас не применяется'}</small><small>К закупке: ${esc(materialPurchaseText(item))} · ${money(item.packPrice)} / ${esc(item.inlineUnit?item.packName:item.packName)}</small></div><div class="line-amount"><b>${money(item.total)}</b></div></div>`:`<div class="line-item"><div><b>${esc(item.label)}</b><small>${fmt(item.qty,2)} ${esc(item.unit)} × ${money(item.rate)} · сумма вручную</small></div><div class="line-amount"><b>${money(item.total)}</b></div></div>`).join('')}</div>`;
}
function calc(p=state.current,r=state.rates){
  if(!p)return null;
  const w=Math.max(0,num(p.width)),l=Math.max(0,num(p.length)),h=Math.max(0,num(p.height));
  const floorArea=w*l,ceilingArea=floorArea,perimeter=2*(w+l);
  const doorCount=Math.max(0,num(p.doorCount)),doorWidth=Math.max(0,num(p.doorWidth)),doorHeight=Math.max(0,num(p.doorHeight));
  const windowCount=Math.max(0,num(p.windowCount)),windowWidth=Math.max(0,num(p.windowWidth)),windowHeight=Math.max(0,num(p.windowHeight));
  const openingArea=doorCount*doorWidth*doorHeight+windowCount*windowWidth*windowHeight;
  const wallArea=Math.max(0,perimeter*h-openingArea),t=p.tasks||defaultTasks,work=[];
  const pushLine=(key,label,qty,unit,rate,category)=>{
    const q=Math.max(0,num(qty)),price=Math.max(0,num(rate));
    if(q>0&&price>0&&String(label||'').trim())work.push({key,label:String(label).trim(),qty:q,unit:String(unit||'шт.'),rate:price,total:q*price,category:WORK_GROUPS.includes(category)?category:'Прочие работы'});
  };
  const add=(key,label,qty,unit,rateKey,category=WORK_CATEGORY_BY_KEY[key])=>pushLine(key,label,qty,unit,r[rateKey],category);
  if(t.demoWalls)add('demoWalls','Демонтаж старой отделки стен',wallArea,'м²','demoWall');
  if(t.plasterWalls)add('plasterWalls','Штукатурка стен по маякам',wallArea,'м²','wallPlaster');
  if(t.puttyWalls)add('puttyWalls','Шпаклёвка стен под финиш',wallArea,'м²','wallPutty');
  if(t.wallFinish)add('wallFinish',p.wallFinish==='wallpaper'?'Поклейка обоев':'Покраска стен, 2 слоя',wallArea,'м²',p.wallFinish==='wallpaper'?'wallpaper':'wallPaint');
  if(t.ceilingPrep)add('ceilingPrep','Подготовка потолка',ceilingArea,'м²','ceilingPrep');
  if(t.ceilingPaint)add('ceilingPaint','Покраска потолка, 2 слоя',ceilingArea,'м²','ceilingPaint');
  if(t.demoFloor)add('floorDemo','Демонтаж старого пола',floorArea,'м²','floorDemo');
  if(t.floorLevel)add('floorLevel','Стяжка / выравнивание пола',floorArea,'м²','floorLevel');
  if(t.floorFinish){const k=p.floorFinish==='tile'?'floorTile':p.floorFinish==='vinyl'?'floorVinyl':'floorLaminate';const name=p.floorFinish==='tile'?'Укладка плитки':p.floorFinish==='vinyl'?'Укладка кварцвинила':'Укладка ламината';add('floorFinish',name,floorArea,'м²',k)}
  if(t.electrical){add('electricPoints','Монтаж электроточек',num(p.electricalPoints),'шт.','electricalPoint');add('cable','Прокладка кабеля',num(p.cableMeters),'м','cableMeter')}
  if(t.doors)add('doors','Установка межкомнатных дверей',doorCount,'шт.','doorInstall');
  if(t.slopes){const slopeMeters=doorCount*(2*doorHeight+doorWidth)+windowCount*(2*windowHeight+windowWidth);add('slopes','Отделка оконных и дверных откосов',slopeMeters,'пог. м','slopeFinish')}
  if(t.waste){add('waste','Вынос строительного мусора из помещения до места накопления (мешок до 40 кг)',num(p.wasteBags),'мешок','wasteBag','Уборка и вывоз');add('wasteHaul','Вывоз строительного мусора с объекта (рейс / контейнер)',num(p.wasteHaulTrips),'рейс','wasteHaulTrip','Уборка и вывоз')}
  if(t.beam&&p.beam)add('beam','Отделка балки',num(p.beamLength),'пог. м','beamFinish');
  if(t.cove&&p.cove)add('cove','Отделка закругления по периметру',perimeter,'пог. м','coveFinish');
  for(const item of MICRO_WORKS)add(item.field,item.label,num(p[item.field]),item.unit,item.rateKey,item.category);
  for(const item of (p.customWorks||[]))pushLine(`custom:${item.id}`,item.title,item.qty,item.unit,item.rate,item.category);
  if(num(p.extraWork)>0)pushLine('extraWork','Дополнительные работы (суммой)',1,'компл.',num(p.extraWork),'Прочие работы');
  const materialReservePct=Math.max(0,num(p.materialReservePct,num(p.roughWastePct,10)));
  const plasterThickness=Math.max(0,num(p.plasterThicknessMm,10));
  const puttyThickness=Math.max(0,num(p.puttyThicknessMm,1));
  const floorLevelThickness=Math.max(0,num(p.floorLevelThicknessMm,30));
  const slopeMeters=t.slopes?doorCount*(2*doorHeight+doorWidth)+windowCount*(2*windowHeight+windowWidth):0;
  const slopeArea=slopeMeters*Math.max(0,num(p.slopeDepthCm,15))/100;
  const beamArea=t.beam&&p.beam?Math.max(0,num(p.beamLength))*Math.max(0,num(r.beamAreaPerMeter,.35)):0;
  const coveArea=t.cove&&p.cove?perimeter*Math.max(0,num(r.coveAreaPerMeter,.12)):0;
  const plasterRate=Math.max(0,num(r.plasterKgPerM2PerMm,.9));
  const puttyRate=Math.max(0,num(r.puttyKgPerM2PerMm,1.2));
  const plasterKg=(t.plasterWalls?wallArea*plasterThickness*plasterRate:0)
    +Math.max(0,num(p.wallRepairArea))*5*plasterRate
    +slopeArea*plasterThickness*plasterRate+beamArea*plasterThickness*plasterRate+coveArea*plasterThickness*plasterRate;
  const puttyKg=(t.puttyWalls?wallArea*puttyThickness*puttyRate:0)
    +Math.max(0,num(p.wallPuttySpotArea))*puttyThickness*puttyRate
    +Math.max(0,num(p.crackRepairMeters))*Math.max(0,num(r.crackPuttyKgPerMeter,.25))
    +(t.ceilingPrep?ceilingArea*puttyThickness*puttyRate:0)
    +Math.max(0,num(p.ceilingRepairArea))*puttyThickness*puttyRate
    +slopeArea*puttyThickness*puttyRate+beamArea*puttyThickness*puttyRate+coveArea*puttyThickness*puttyRate;
  const primerSurfaceCoats=wallArea*((t.plasterWalls||t.puttyWalls?1:0)+(t.wallFinish?1:0))
    +ceilingArea*((t.ceilingPrep?1:0)+(t.ceilingPaint?1:0))
    +floorArea*(t.floorLevel?1:0)
    +Math.max(0,num(p.wallRepairArea))+Math.max(0,num(p.wallPrimerSpotArea))
    +Math.max(0,num(p.wallPaintSpotArea))+Math.max(0,num(p.wallpaperPatchArea))
    +Math.max(0,num(p.ceilingRepairArea))+Math.max(0,num(p.ceilingPaintSpotArea))
    +slopeArea*2+beamArea*2+coveArea*2;
  const primerLiters=primerSurfaceCoats*Math.max(0,num(r.primerLitersPerM2,.15));
  const paintSurface=(t.wallFinish&&p.wallFinish==='paint'?wallArea:0)+(t.ceilingPaint?ceilingArea:0)
    +Math.max(0,num(p.wallPaintSpotArea))+Math.max(0,num(p.ceilingPaintSpotArea))+slopeArea+beamArea+coveArea;
  const paintCoverage=Math.max(.1,num(r.paintM2PerLiterPerCoat,9));
  const paintLiters=paintSurface*2/paintCoverage;
  const wallpaperArea=(t.wallFinish&&p.wallFinish==='wallpaper'?wallArea:0)+Math.max(0,num(p.wallpaperPatchArea));
  const materials=[],addMaterial=(key,qty,options)=>{const item=makeMaterialLine(key,qty,r,materialReservePct,options);if(item)materials.push(item)};
  addMaterial('primer',primerLiters);
  addMaterial('plaster',plasterKg);
  addMaterial('putty',puttyKg);
  addMaterial('paint',paintLiters);
  if(wallpaperArea>0){
    addMaterial('wallpaper',wallpaperArea);
    addMaterial('wallpaperGlue',wallpaperArea*Math.max(0,num(r.wallpaperGlueKgPerM2,.025)));
  }
  if(t.floorLevel)addMaterial('floorMix',floorArea*floorLevelThickness*Math.max(0,num(r.screedKgPerM2PerMm,1.9)));
  if(t.floorFinish&&p.floorFinish==='laminate'){
    addMaterial('laminate',floorArea);
    addMaterial('underlay',floorArea);
  }
  if(t.floorFinish&&p.floorFinish==='vinyl'){
    addMaterial('vinyl',floorArea);
    if(p.vinylMethod!=='click')addMaterial('vinylGlue',floorArea*Math.max(0,num(r.vinylGlueKgPerM2,.2)));
  }
  if(t.floorFinish&&p.floorFinish==='tile'){
    addMaterial('tile',floorArea);
    addMaterial('tileAdhesive',floorArea*Math.max(0,num(r.tileAdhesiveKgPerM2PerMm,1.3))*Math.max(0,num(r.tileAdhesiveLayerMm,5)));
    addMaterial('grout',floorArea*Math.max(0,num(r.tileGroutKgPerM2,.3)));
  }
  if(t.doors)addMaterial('door',doorCount,{applyReserve:false});
  const electricalKitCount=(t.electrical?Math.max(0,num(p.electricalPoints)):0)
    +Math.max(0,num(p.outletInstallCount))+Math.max(0,num(p.mechanismReplaceCount));
  addMaterial('electricalKit',electricalKitCount,{applyReserve:false});
  if(t.electrical)addMaterial('cable',Math.max(0,num(p.cableMeters)));
  addMaterial('protection',Math.max(0,num(p.floorProtectionArea)));
  addMaterial('skirting',Math.max(0,num(p.skirtingInstallMeters)));
  addMaterial('threshold',Math.max(0,num(p.thresholdInstallCount)),{applyReserve:false});
  const sealMeters=Math.max(0,num(p.siliconeSealMeters))+Math.max(0,num(p.windowSealMeters));
  if(sealMeters>0)addMaterial('silicone',sealMeters/Math.max(.1,num(r.siliconeMetersPerTube,3)));
  addMaterial('cableDuct',Math.max(0,num(p.cableChannelMeters)));
  const fasteningQty=2*(Math.max(0,num(p.shelfHangCount))+Math.max(0,num(p.mirrorHangCount)));
  addMaterial('fasteners',fasteningQty);
  const extraM=Math.max(0,num(p.extraMaterials));
  if(extraM>0)materials.push({key:'extraMaterials',kind:'manual',label:'Дополнительные материалы (введено вручную)',qty:1,unit:'компл.',rate:extraM,total:extraM});
  const workTotal=work.reduce((sum,item)=>sum+item.total,0),materialsTotal=materials.reduce((sum,item)=>sum+item.total,0);
  const base=workTotal+materialsTotal,reserve=base*Math.max(0,num(p.reservePct,10))/100;
  return{floorArea,ceilingArea,perimeter,wallArea,openingArea,work,materials,workTotal,materialsTotal,materialReservePct,materialAssumptions:{plasterThicknessMm:plasterThickness,puttyThicknessMm:puttyThickness,floorLevelThicknessMm:floorLevelThickness,slopeDepthCm:Math.max(0,num(p.slopeDepthCm,15))},reserve,grandTotal:base+reserve};
}
function pageHead(k,title,sub){return`<div class="page-head"><div class="eyebrow">${k}</div><h1>${title}</h1><p class="sub">${sub}</p></div>`}
function currentName(){return state.current?.name?.trim()||'Новый проект'}
function renderProjects(){const ps=[...state.projects].sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''));const cards=ps.map(p=>{const c=calc(p,state.rates);return`<article class="card project-card"><div class="project-art"><span class="art-chip">${esc(p.type||'ПОМЕЩЕНИЕ')} · ${esc(p.city||'Самара')}</span><div class="art-window"></div><div class="art-bed"></div></div><div class="project-body"><div class="project-top"><div><div class="project-name">${esc(p.name||'Без названия')}</div><div class="project-meta">${fmt(c?.floorArea||0,1)} м² · ${fmt(num(p.width),1)} × ${fmt(num(p.length),1)} м · H ${fmt(num(p.height),1)} м</div><div class="project-client">${esc(p.clientName||'Клиент не указан')} · ${esc(p.address||'Адрес не указан')}</div></div><span class="pill">${p.photos?.length||0} фото</span></div><div class="project-bottom"><span class="project-status"><i class="status-dot"></i>Смета: ${money(c?.grandTotal||0)}</span><div class="btn-row"><button class="btn small soft" data-action="open" data-id="${esc(p.id)}">Открыть</button><button class="btn small outline" data-action="delete" data-id="${esc(p.id)}" aria-label="Удалить проект">Удалить</button></div></div></div></article>`}).join('');return`${pageHead('РАБОЧЕЕ ПРОСТРАНСТВО','Мои проекты','Фотографии, замеры, расчёты и брифы — в одном месте.')}
<section class="card hero"><div class="eyebrow">ЛОКАЛЬНО · БЕЗ ОБЛАКА</div><h2>От замеров до понятного проекта</h2><p>Добавляй фото и параметры комнаты, редактируй региональные ставки, считай материалы и работу, затем отправляй мне бриф вручную.</p><div class="hero-actions"><button class="btn light" data-action="new">＋ Новый проект</button><button class="btn" data-page="estimate" ${state.current?'':'disabled'}>Открыть смету</button></div></section>
<div class="summary-grid"><div class="summary-tile"><strong>${ps.length}</strong><span>сохранено проектов</span></div><div class="summary-tile"><strong>${ps.reduce((a,p)=>a+(p.photos?.length||0),0)}</strong><span>локальных фото</span></div><div class="summary-tile"><strong>${state.current?fmt(calc(state.current).floorArea,1):'—'}</strong><span>м² текущей комнаты</span></div></div>
<div class="section-row"><h2>Список проектов</h2><button class="link-btn" data-action="new">＋ Добавить</button></div>
${cards?`<div class="project-list">${cards}</div>`:`<div class="empty-state"><div class="empty-illustration">⌂</div><b>Пока нет проектов</b>Создай первый: добавь фото, размеры и пожелания.<div style="margin-top:12px"><button class="btn" data-action="new">Создать проект</button></div></div>`}
<div class="notice" style="margin-top:12px">${icon('lock')}<span><strong>Фото остаются на устройстве.</strong> В чат они попадут только если ты сам нажмёшь «Скачать пакет» и прикрепишь архив.</span></div>`}
function icon(name){const m={lock:'◈',camera:'▣',ruler:'⌗',spark:'✦',file:'▤',calc:'∑',home:'⌂',trash:'×',check:'✓'};return`<span aria-hidden="true">${m[name]||'•'}</span>`}
function selected(v,o){return String(v)===String(o)?'selected':''}
function checked(v){return v?'checked':''}
function photoMarkup(p){if(!p?.photos?.length)return`<div class="photo-empty">${icon('camera')}<b>Фото ещё не добавлены</b><small>Выбери снимки — предпросмотр и хранение останутся на телефоне.</small></div>`;return`<div class="photo-grid">${p.photos.map((ph,i)=>{const url=URL.createObjectURL(ph.blob);objectUrls.push(url);return`<div class="photo-cell"><img src="${url}" alt="Фото помещения ${i+1}"><button data-action="remove-photo" data-index="${i}" aria-label="Удалить фото">×</button><small>${esc(ph.name||`Фото ${i+1}`)}</small></div>`}).join('')}</div>`}
function includedPhotos(p=state.current){return(p?.photos||[]).filter(ph=>ph.includeInExport!==false)}
function sharePhotoMarkup(p){if(!p?.photos?.length)return`<div class="photo-empty"><b>Фотографий пока нет</b><small>ZIP будет содержать бриф и смету. Фото можно добавить на вкладке «Комната».</small></div>`;return`<div class="share-photo-list">${p.photos.map((ph,i)=>{const url=URL.createObjectURL(ph.blob);objectUrls.push(url);return`<label class="share-photo"><input type="checkbox" data-photo-export="${i}" ${ph.includeInExport===false?'':'checked'}><img src="${url}" alt="Выбор фото ${i+1}"><span><b>${esc(ph.name||`Фото ${i+1}`)}</b><small>${ph.includeInExport===false?'Не включать в ZIP':'Включить в ZIP'}</small></span></label>`}).join('')}</div>`}
function toggle(key,label,checkedValue){return`<label class="toggle-chip"><input type="checkbox" data-task="${key}" ${checked(checkedValue)}><span>${label}</span></label>`}
function featureToggle(key,label,checkedValue){return`<label class="toggle-chip"><input type="checkbox" data-pcheck="${key}" ${checked(checkedValue)}><span>${label}</span></label>`}
function renderMicroWorkInputs(p){return WORK_GROUPS.filter(group=>MICRO_WORKS.some(item=>item.category===group)).map(group=>{
  const items=MICRO_WORKS.filter(item=>item.category===group);
  return`<details class="micro-work-group" ${group==='Электрика и освещение'?'open':''}><summary><b>${esc(group)}</b><small>${items.length} типовых работ</small></summary><div class="micro-work-list">${items.map(item=>`<label class="micro-work-row"><span><b>${esc(item.label)}</b><small>${esc(item.unit)} · ${money(state.rates[item.rateKey])} за единицу</small></span><input class="input micro-work-qty" data-pfield="${item.field}" type="number" min="0" step="${item.unit==='м²'||item.unit==='час'?'0.1':'1'}" value="${esc(p[item.field]??0)}" aria-label="Количество: ${esc(item.label)}"></label>`).join('')}</div></details>`
}).join('')}
function renderCustomWorkRows(p){const items=p.customWorks||[];if(!items.length)return`<div class="custom-work-empty">Добавь любую разовую работу, которой нет в готовом списке: название, раздел, объём и свою ставку.</div>`;const units=CUSTOM_WORK_UNITS;return`<div class="custom-work-list">${items.map(item=>`<article class="custom-work-row"><div class="custom-work-row-head"><input class="input" data-custom-field="title" data-custom-id="${esc(item.id)}" value="${esc(item.title)}" maxlength="100" placeholder="Например: подмазать и подкрасить у розетки" aria-label="Название дополнительной работы"><button class="btn small warn" data-action="remove-custom-work" data-id="${esc(item.id)}" aria-label="Удалить строку сметы">Удалить</button></div><div class="field"><label>Раздел сметы</label><select class="select" data-custom-field="category" data-custom-id="${esc(item.id)}">${WORK_GROUPS.map(group=>`<option value="${esc(group)}" ${selected(item.category,group)}>${esc(group)}</option>`).join('')}</select></div><div class="custom-work-fields"><label class="field"><span>Количество</span><input class="input" data-custom-field="qty" data-custom-id="${esc(item.id)}" type="number" min="0" step="0.1" value="${esc(item.qty)}"></label><label class="field"><span>Единица</span><select class="select" data-custom-field="unit" data-custom-id="${esc(item.id)}">${units.map(unit=>`<option value="${esc(unit)}" ${selected(item.unit,unit)}>${esc(unit)}</option>`).join('')}</select></label><label class="field"><span>Цена за единицу, ₽</span><input class="input" data-custom-field="rate" data-custom-id="${esc(item.id)}" type="number" min="0" step="50" value="${esc(item.rate)}"></label></div><p class="fine-print">Строка попадёт в расчёт, когда заполнены название, количество и цена выше нуля.</p></article>`).join('')}</div>`}
function renderRoom(){if(!state.current)return emptyNeedProject();const p=state.current,c=calc(p);return`${pageHead('ПАРАМЕТРЫ КОМНАТЫ','Исходные данные',`Проект: ${esc(currentName())}. Изменения сохраняются на этом устройстве.`)}
<div class="step-line"><div class="step-item active"><span class="step-num">1</span>Замер</div><div class="step-item"><span class="step-num">2</span>Отделка</div><div class="step-item"><span class="step-num">3</span>Расчёт</div></div>
<section class="card"><div class="section-head"><h2>Фото помещения</h2><span class="badge-source">${p.photos.length}/${MAX_PHOTOS}</span></div><label class="photo-drop"><input id="photoInput" type="file" accept="image/*" capture="environment" multiple><span class="drop-icon">${icon('camera')}</span><b>Добавить фотографии</b><small>До ${MAX_PHOTOS} фото · не отправляются в облако</small></label>${photoMarkup(p)}<p class="fine-print">Чтобы передать фото мне, скачай ZIP на вкладке «Передать» и сам приложи его в чат.</p></section>
<section class="card section-card"><div class="section-head"><h2>Карточка клиента</h2><span class="badge-source">Автосохранение</span></div><div class="field"><label for="clientName">ФИО клиента</label><input id="clientName" class="input" data-pfield="clientName" autocomplete="name" value="${esc(p.clientName)}" placeholder="Имя и фамилия"></div><div class="field-grid"><div class="field"><label for="clientPhone">Телефон</label><input id="clientPhone" class="input" data-pfield="clientPhone" type="tel" inputmode="tel" autocomplete="tel" value="${esc(p.clientPhone)}" placeholder="+7 …"></div><div class="field"><label for="clientEmail">E-mail</label><input id="clientEmail" class="input" data-pfield="clientEmail" type="email" autocomplete="email" value="${esc(p.clientEmail)}" placeholder="name@example.com"></div></div><div class="field"><label for="clientAddress">Точный адрес объекта</label><input id="clientAddress" class="input" data-pfield="address" autocomplete="street-address" value="${esc(p.address)}" placeholder="Город, улица, дом, корпус, квартира / офис"></div><p class="fine-print">Карточка клиента, адрес и замеры сохраняются вместе с проектом на этом устройстве.</p></section>
<section class="card section-card"><div class="section-head"><h2>Проект и помещение</h2><span class="badge-source">Автосохранение</span></div><div class="field"><label for="p-name">Название проекта</label><input id="p-name" class="input" data-pfield="name" maxlength="80" value="${esc(p.name)}" placeholder="Например, спальня в сталинке"></div><div class="field-grid"><div class="field"><label for="p-type">Тип помещения</label><select id="p-type" class="select" data-pfield="type">${['Спальня','Гостиная','Кухня','Детская','Ванная','Прихожая','Кабинет','Другое'].map(x=>`<option ${selected(p.type,x)}>${x}</option>`).join('')}</select></div><div class="field"><label for="p-city">Город / регион</label><input id="p-city" class="input" data-pfield="city" value="${esc(p.city)}" placeholder="Самара"></div></div><div class="field-grid"><div class="field"><label for="p-width">Ширина</label><div class="input-wrap"><input id="p-width" class="input" data-pfield="width" type="number" step="0.01" min="0" value="${esc(p.width)}"><span class="unit">м</span></div></div><div class="field"><label for="p-length">Длина</label><div class="input-wrap"><input id="p-length" class="input" data-pfield="length" type="number" step="0.01" min="0" value="${esc(p.length)}"><span class="unit">м</span></div></div><div class="field"><label for="p-height">Высота потолка</label><div class="input-wrap"><input id="p-height" class="input" data-pfield="height" type="number" step="0.01" min="0" value="${esc(p.height)}"><span class="unit">м</span></div></div><div class="field"><label for="p-reserve">Резерв</label><div class="input-wrap"><input id="p-reserve" class="input" data-pfield="reservePct" type="number" step="1" min="0" value="${esc(p.reservePct)}"><span class="unit">%</span></div></div></div><div class="field-grid material-layer-fields" style="margin-top:4px"><div class="field"><label>Слой штукатурки, мм</label><input class="input" data-pfield="plasterThicknessMm" type="number" min="0" step="1" value="${esc(p.plasterThicknessMm)}"></div><div class="field"><label>Слой шпаклёвки, мм</label><input class="input" data-pfield="puttyThicknessMm" type="number" min="0" step="0.1" value="${esc(p.puttyThicknessMm)}"></div><div class="field"><label>Выравнивание пола, мм</label><input class="input" data-pfield="floorLevelThicknessMm" type="number" min="0" step="1" value="${esc(p.floorLevelThicknessMm)}"></div><div class="field"><label>Запас на закупку материалов, %</label><input class="input" data-pfield="materialReservePct" type="number" min="0" step="1" value="${esc(p.materialReservePct)}"></div></div><div id="liveMetrics" class="measure-strip"><div class="measure"><span>Площадь пола</span><b>${fmt(c.floorArea,2)} м²</b></div><div class="measure"><span>Стены без проёмов</span><b>${fmt(c.wallArea,2)} м²</b></div><div class="measure"><span>Периметр</span><b>${fmt(c.perimeter,2)} м</b></div></div></section>
<section class="card section-card"><div class="section-head"><h2>Проёмы и особенности</h2><small>Вычитаются из площади стен</small></div><div class="field-grid"><div class="field"><label>Дверей, шт.</label><input class="input" data-pfield="doorCount" type="number" min="0" step="1" value="${esc(p.doorCount)}"></div><div class="field"><label>Размер двери, м (Ш × В)</label><div class="field-grid"><input class="input" data-pfield="doorWidth" type="number" step="0.01" value="${esc(p.doorWidth)}"><input class="input" data-pfield="doorHeight" type="number" step="0.01" value="${esc(p.doorHeight)}"></div></div><div class="field"><label>Окон, шт.</label><input class="input" data-pfield="windowCount" type="number" min="0" step="1" value="${esc(p.windowCount)}"></div><div class="field"><label>Размер окна, м (Ш × В)</label><div class="field-grid"><input class="input" data-pfield="windowWidth" type="number" step="0.01" value="${esc(p.windowWidth)}"><input class="input" data-pfield="windowHeight" type="number" step="0.01" value="${esc(p.windowHeight)}"></div></div></div><div class="field" style="margin-top:8px;max-width:250px"><label>Глубина откосов для расчёта материалов, см</label><input class="input" data-pfield="slopeDepthCm" type="number" min="0" step="1" value="${esc(p.slopeDepthCm)}"></div><div class="toggle-row">${featureToggle('beam','Балка вдоль стены',p.beam)}${featureToggle('cove','Закругление потолка',p.cove)}</div><div class="field-grid" style="margin-top:10px"><div class="field"><label>Длина балки, пог. м</label><input class="input" data-pfield="beamLength" type="number" step="0.1" value="${esc(p.beamLength)}"></div><div class="field"><label>Кабель, пог. м</label><input class="input" data-pfield="cableMeters" type="number" step="1" value="${esc(p.cableMeters)}"></div><div class="field"><label>Электроточек, шт.</label><input class="input" data-pfield="electricalPoints" type="number" min="0" step="1" value="${esc(p.electricalPoints)}"></div></div></section>
<section class="card section-card micro-work-card"><div class="section-head"><div><h2>Точечные и мелкие работы</h2><small>${MICRO_WORKS.length} типовых позиций · ноль — не включать</small></div><button class="btn small outline" data-page="rates">Ставки</button></div><p class="sub">В список добавлены типовые мелкие задачи: перенести розетку, заделать скол, подкрасить участок, поставить плинтус и другие. Ставки предварительные и означают работу; расходники и новые материалы при необходимости добавь в «Дополнительные материалы».</p>${renderMicroWorkInputs(p)}</section>
<section class="card section-card"><div class="section-head"><div><h2>Свои работы по строкам</h2><small>для задач вне типового списка</small></div><button class="btn small soft" data-action="add-custom-work">＋ Добавить</button></div>${renderCustomWorkRows(p)}</section>
<section class="card section-card"><div class="section-head"><h2>Вынос и вывоз мусора</h2><span class="badge-source">две отдельные позиции</span></div><p class="sub">Ручной вынос из помещения считается по мешкам, транспортный вывоз с объекта — по рейсам или контейнерам. Так эти услуги не смешиваются.</p><div class="field-grid" style="margin-top:10px"><div class="field"><label>Мешков на ручной вынос (до 40 кг)</label><input class="input" data-pfield="wasteBags" type="number" min="0" step="1" value="${esc(p.wasteBags)}"></div><div class="field"><label>Рейсов / контейнеров на вывоз</label><input class="input" data-pfield="wasteHaulTrips" type="number" min="0" step="1" value="${esc(p.wasteHaulTrips)}"></div></div><div class="toggle-row">${toggle('waste','Включить вынос и вывоз',p.tasks.waste)}</div><p class="fine-print">Вынос и вывоз можно отключить переключателем. Тарифы за мешок и рейс меняются в каталоге расценок.</p></section>
<section class="card section-card"><div class="section-head"><h2>Отделка и пожелания</h2><span class="badge-source">Под ключ</span></div><div class="field-grid"><div class="field"><label>Стены</label><select class="select" data-pfield="wallFinish"><option value="paint" ${selected(p.wallFinish,'paint')}>Покраска</option><option value="wallpaper" ${selected(p.wallFinish,'wallpaper')}>Обои</option></select></div><div class="field"><label>Пол</label><select class="select" data-pfield="floorFinish"><option value="laminate" ${selected(p.floorFinish,'laminate')}>Ламинат</option><option value="vinyl" ${selected(p.floorFinish,'vinyl')}>Кварцвинил</option><option value="tile" ${selected(p.floorFinish,'tile')}>Плитка</option></select></div></div><div class="field" style="margin-top:8px"><label>Тип монтажа кварцвинила (если выбран)</label><select class="select" data-pfield="vinylMethod"><option value="glue" ${selected(p.vinylMethod,'glue')}>Клеевой · учесть клей-фиксатор</option><option value="click" ${selected(p.vinylMethod,'click')}>Замковый · без клея</option></select><small class="inline-help">Для клеевого LVT/ПВХ-покрытия клей попадёт в список материалов.</small></div><div class="field"><label>Стиль / палитра</label><input class="input" data-pfield="style" value="${esc(p.style)}" placeholder="Современный, тёплое дерево, светлые стены"></div><div class="toggle-row">${toggle('demoWalls','Демонтаж стен',p.tasks.demoWalls)}${toggle('plasterWalls','Штукатурка',p.tasks.plasterWalls)}${toggle('puttyWalls','Шпаклёвка',p.tasks.puttyWalls)}${toggle('wallFinish','Финиш стен',p.tasks.wallFinish)}${toggle('ceilingPrep','Подготовка потолка',p.tasks.ceilingPrep)}${toggle('ceilingPaint','Покраска потолка',p.tasks.ceilingPaint)}${toggle('demoFloor','Демонтаж пола',p.tasks.demoFloor)}${toggle('floorLevel','Выравнивание пола',p.tasks.floorLevel)}${toggle('floorFinish','Покрытие пола',p.tasks.floorFinish)}${toggle('electrical','Электрика',p.tasks.electrical)}${toggle('doors','Установка дверей',p.tasks.doors)}${toggle('slopes','Откосы дверей и окна',p.tasks.slopes)}${toggle('beam','Отделка балки',p.tasks.beam)}${toggle('cove','Отделка закругления',p.tasks.cove)}</div><div class="field" style="margin-top:11px"><label>Дополнительные работы, ₽</label><input class="input" data-pfield="extraWork" type="number" min="0" step="500" value="${esc(p.extraWork)}"></div><div class="field"><label>Дополнительные материалы / мебель, ₽</label><input class="input" data-pfield="extraMaterials" type="number" min="0" step="500" value="${esc(p.extraMaterials)}"></div><div class="field"><label>Заметки для дизайн-проекта</label><textarea class="textarea" data-pfield="notes" placeholder="Что сохранить, чего избегать, кто будет пользоваться комнатой?">${esc(p.notes)}</textarea></div></section>
<section class="card section-card material-preview-card"><div class="section-head"><div><h2>Материалы к закупке</h2><small>Расход + запас + округление по упаковкам</small></div><span id="liveMaterialTotal" class="badge-source">${money(c.materialsTotal)}</span></div><div id="liveMaterials">${materialRowsMarkup(c.materials)}</div><p class="fine-print">Обновляется при изменении размеров, отделки и выбранных работ. Цены и фасовки можно менять в «Ещё → Расценки».</p></section>
<div class="btn-row" style="margin-top:12px"><button class="btn soft" data-action="save-project">Сохранить сейчас</button><button class="btn" data-page="estimate">Перейти к расчёту →</button></div><p class="fine-print">Автосохранение работает локально на этом устройстве. Для переноса используй резервную копию.</p>`}
function groupedLines(title,items){
  const total=items.reduce((sum,item)=>sum+item.total,0);
  const rows=title==='Материалы'?materialRowsMarkup(items):`<div class="line-list">${items.map(item=>`<div class="line-item"><div><b>${esc(item.label)}</b><small>${fmt(item.qty,2)} ${esc(item.unit)} × ${money(item.rate)}</small></div><div class="line-amount"><b>${money(item.total)}</b></div></div>`).join('')}</div>`;
  return`<section class="card section-card"><div class="section-head"><h2>${esc(title)}</h2><span class="badge-source">${items.length} поз. · ${money(total)}</span></div>${items.length?rows:`<p class="sub">Нет включённых позиций.</p>`}<div class="work-subtotal"><span>Подытог: ${esc(title.toLocaleLowerCase('ru-RU'))}</span><b>${money(total)}</b></div></section>`;
}
function workSections(items){const groups=WORK_GROUPS.map(category=>({category,items:items.filter(item=>item.category===category)})).filter(group=>group.items.length);if(!groups.length)return`<section class="card section-card"><div class="section-head"><h2>Работы по разделам</h2></div><p class="sub">Позиции не выбраны.</p></section>`;return groups.map(group=>{const total=group.items.reduce((sum,item)=>sum+item.total,0);return`<section class="card section-card work-group"><div class="section-head"><h2>${esc(group.category)}</h2><span class="badge-source">${group.items.length} поз. · ${money(total)}</span></div><div class="line-list">${group.items.map(item=>`<div class="line-item"><div><b>${esc(item.label)}</b><small>${fmt(item.qty,2)} ${esc(item.unit)} × ${money(item.rate)}</small></div><div class="line-amount"><b>${money(item.total)}</b></div></div>`).join('')}</div><div class="work-subtotal"><span>Подытог раздела</span><b>${money(total)}</b></div></section>`}).join('')}
function workLinesByCategory(items){return WORK_GROUPS.flatMap(category=>{const rows=items.filter(item=>item.category===category);if(!rows.length)return[];const total=rows.reduce((sum,item)=>sum+item.total,0);return['',category.toLocaleUpperCase('ru-RU'),...rows.map(item=>`- ${item.label}: ${fmt(item.qty,2)} ${item.unit} × ${money(item.rate)} = ${money(item.total)}`),`Подытог раздела «${category}»: ${money(total)}`]})}
function renderEstimate(){if(!state.current)return emptyNeedProject();const p=state.current,c=calc(p),city=String(p.city||'Самара').trim(),regionNote=city.toLocaleLowerCase('ru-RU')==='самара'?'базовые ставки — ориентир по Самаре':`базовые ставки — ориентир Самары; в проекте указан регион «${esc(city)}», скорректируй цены вручную`;return`${pageHead('РАСЧЁТ · ПОД КЛЮЧ','Предварительная смета',`${esc(currentName())} · ${regionNote}.`)}
<div class="estimate-hero"><div class="estimate-label">ИТОГО · ОРИЕНТИР</div><div class="estimate-grand">${money(c.grandTotal)}</div><div class="estimate-sub">Позиции разбиты по видам работ; мелкие задачи включаются только при указанном количестве.</div><div class="totals-grid"><div class="total-cell"><span>Работы</span><b>${money(c.workTotal)}</b></div><div class="total-cell"><span>Материалы</span><b>${money(c.materialsTotal)}</b></div><div class="total-cell"><span>Резерв ${fmt(num(p.reservePct))}%</span><b>${money(c.reserve)}</b></div></div></div>
<div class="measure-strip"><div class="measure"><span>Пол / потолок</span><b>${fmt(c.floorArea,2)} м²</b></div><div class="measure"><span>Площадь стен</span><b>${fmt(c.wallArea,2)} м²</b></div><div class="measure"><span>Проёмы</span><b>${fmt(c.openingArea,2)} м²</b></div></div>
${workSections(c.work)}
${groupedLines('Материалы',c.materials)}
<div class="notice warn" style="margin-top:11px">${icon('calc')}<span><strong>Предварительная оценка, не договорная смета.</strong> Материалы посчитаны по выбранным работам и отделке, расходу, слою, запасу ${fmt(c.materialReservePct)}% и округлению до целых упаковок. Реальный расход меняют основание, технология и инструкция конкретного производителя; цены — редактируемые ориентиры, автоматически не обновляются и не являются живой корзиной магазина. Мелкие расходники и работы, для которых нет типовой нормы, добавь вручную. При локальной подкраске проверь, не потребуется ли перекрас всей стены для совпадения оттенка.</span></div>
<div class="btn-row" style="margin-top:12px"><button class="btn soft" data-page="clientQuote">Смета клиенту · печать / PDF</button><button class="btn outline" data-action="share-client-estimate">Поделиться сметой</button></div><div class="btn-row" style="margin-top:8px"><button class="btn soft" data-page="more">Настроить цены</button><button class="btn" data-page="send">Пакет для дизайн-проекта →</button></div><p class="fine-print">Источники начальных ориентиров: прайсы подрядчиков Самары, 2026. Все ставки редактируются в «Ещё → Расценки».</p>`}
function clientEstimateText(p=state.current){
  if(!p)return'';
  const c=calc(p);
  const lines=[
    'ПРЕДВАРИТЕЛЬНАЯ СМЕТА НА РЕМОНТ',
    `Проект: ${p.name||'Без названия'}`,
    `Заказчик: ${p.clientName||'не указан'}`,
    `Объект: ${p.address||'адрес не указан'}`,
    `Регион расчёта: ${p.city||'Самара'}`,
    `Дата: ${today()}`,
    '',
    `Размер комнаты: ${fmt(num(p.width),2)} × ${fmt(num(p.length),2)} м; высота ${fmt(num(p.height),2)} м`,
    `Площадь пола: ${fmt(c.floorArea,2)} м²`,
    `Площадь стен за вычетом проёмов: ${fmt(c.wallArea,2)} м²`,
    '',
    'РАБОТЫ ПО РАЗДЕЛАМ:',
    ...workLinesByCategory(c.work),
    '',
    'МАТЕРИАЛЫ:',
    ...c.materials.map(materialText),
    '',
    `Работы: ${money(c.workTotal)}`,
    `Материалы: ${money(c.materialsTotal)}`,
    `Резерв ${fmt(num(p.reservePct))}%: ${money(c.reserve)}`,
    `ИТОГО-ОРИЕНТИР: ${money(c.grandTotal)}`,
    '',
    'Расчёт предварительный и не является договорной сметой или офертой. Количество материалов округлено до целых упаковок с запасом; фактический расход зависит от основания, толщины слоя, формата, марки и инструкции производителя. Цены — ориентиры Самары, они не обновляются автоматически и не являются текущей магазинной корзиной. Подтверди замер, состав работ, фасовки, цену и наличие перед закупкой.'
  ];
  return lines.join('\n');
}
function renderClientQuote(){if(!state.current)return emptyNeedProject();const p=state.current,c=calc(p);return`<div class="no-print">${pageHead('ДЛЯ КЛИЕНТА','Смета к ознакомлению','Проверь адрес и данные перед печатью или отправкой.')}
${(!p.clientName||!p.address)?`<div class="notice warn" style="margin-bottom:10px"><span>Для аккуратной сметы заполни имя клиента и точный адрес в карточке проекта.</span></div>`:''}
<div class="btn-row"><button class="btn" data-action="print-quote">Печать / сохранить PDF</button><button class="btn soft" data-action="share-client-estimate">Поделиться сметой</button><button class="btn outline" data-page="estimate">Назад к расчёту</button></div><p class="fine-print">На телефоне выбери в меню печати «Сохранить как PDF» или отправь текст через системное меню «Поделиться».</p></div>
<article class="print-sheet"><header class="quote-header"><div class="quote-brand"><b>КОМНАТА</b><span>ПРЕДВАРИТЕЛЬНАЯ СМЕТА</span></div><h1>Смета на ремонт помещения</h1><div class="quote-meta"><span>Проект: ${esc(p.name||'Без названия')}</span><span>Дата: ${today()}</span></div></header>
<section class="quote-client"><h2>Заказчик и объект</h2><div class="quote-details"><div><span>Клиент</span><b>${esc(p.clientName||'Не указан')}</b></div><div><span>Адрес объекта</span><b>${esc(p.address||'Не указан')}</b></div><div><span>Телефон</span><b>${esc(p.clientPhone||'Не указан')}</b></div><div><span>E-mail</span><b>${esc(p.clientEmail||'Не указан')}</b></div><div><span>Регион расчёта</span><b>${esc(p.city||'Самара')}</b></div><div><span>Тип помещения</span><b>${esc(p.type||'Комната')}</b></div></div></section>
<section class="quote-client"><h2>Параметры замера</h2><div class="quote-details"><div><span>Размер</span><b>${fmt(num(p.width),2)} × ${fmt(num(p.length),2)} м</b></div><div><span>Высота потолка</span><b>${fmt(num(p.height),2)} м</b></div><div><span>Площадь пола / потолка</span><b>${fmt(c.floorArea,2)} м²</b></div><div><span>Площадь стен за вычетом проёмов</span><b>${fmt(c.wallArea,2)} м²</b></div></div></section>
${workSections(c.work)}${groupedLines('Материалы',c.materials)}
<section class="quote-total"><div><span>Работы</span><b>${money(c.workTotal)}</b></div><div><span>Материалы</span><b>${money(c.materialsTotal)}</b></div><div><span>Резерв ${fmt(num(p.reservePct))}%</span><b>${money(c.reserve)}</b></div><div class="quote-grand"><span>Итого · ориентир</span><b>${money(c.grandTotal)}</b></div></section>
<p class="quote-disclaimer">Расчёт предварительный, не является договорной сметой или публичной офертой. Фактический расход зависит от состояния основания, толщины слоёв, выбранного артикула и требований производителя. Количество закупки включает округление до целых упаковок и заданный запас. Цены — ориентиры, не обновляются автоматически; перед закупкой уточни стоимость и наличие.</p><footer class="quote-footer">Сформировано в приложении «Комната» · ${today()}</footer></article>`}
async function shareClientEstimate(){const text=clientEstimateText();if(!text)return;if(typeof navigator.share==='function'){try{await navigator.share({title:`Смета — ${currentName()}`,text});return}catch(error){if(error?.name==='AbortError')return}}await copyText(text,'Текст сметы скопирован — выбери, кому отправить')}
function briefText(p=state.current){if(!p)return'';const c=calc(p),d=new Date().toLocaleDateString('ru-RU');const lines=[`ЗАПРОС НА ДИЗАЙН-ПРОЕКТ КОМНАТЫ`,`Дата: ${d}`,`Проект: ${p.name||'Без названия'}`,`Тип: ${p.type||'Комната'}`,`Регион помещения: ${p.city||'Самара'}`,`Базовые расценки: редактируемый ориентир по Самаре`,``,`РАЗМЕРЫ`,`Ширина × длина: ${fmt(num(p.width),2)} × ${fmt(num(p.length),2)} м`,`Высота потолка: ${fmt(num(p.height),2)} м`,`Площадь пола/потолка: ${fmt(c.floorArea,2)} м²`,`Площадь стен за вычетом проёмов: ${fmt(c.wallArea,2)} м²`,`Двери: ${p.doorCount} шт. ${p.doorWidth}×${p.doorHeight} м`,`Окна: ${p.windowCount} шт. ${p.windowWidth}×${p.windowHeight} м`,`Балка слева: ${p.beam?'да, длина '+p.beamLength+' м':'нет'}`,`Закругление потолка: ${p.cove?'да':'нет'}`,``,`ПОЖЕЛАНИЯ`,`Стиль/палитра: ${p.style||'не задано'}`,`Стены: ${p.wallFinish==='wallpaper'?'обои':'покраска'}`,`Пол: ${p.floorFinish==='tile'?'плитка':p.floorFinish==='vinyl'?'кварцвинил':'ламинат'}`,`Заметки: ${p.notes||'нет'}`,`Фото в пакете: ${includedPhotos(p).length} из ${p.photos?.length||0}`,``,`ПРЕДВАРИТЕЛЬНАЯ СМЕТА`,`Работы: ${money(c.workTotal)}`,`Материалы: ${money(c.materialsTotal)}`,`Резерв ${fmt(num(p.reservePct))}%: ${money(c.reserve)}`,`ИТОГО-ОРИЕНТИР: ${money(c.grandTotal)}`,``,`Детализация работ по разделам:`,...workLinesByCategory(c.work),`Детализация материалов:`,...c.materials.map(materialText),``,`Пожалуйста, подготовь современный дизайн-проект с планировочной идеей, палитрой, материалами, светом и мебелью. Учитывай приложенные фотографии и размеры; не меняй несущие конструкции, окна, двери и коммуникации без отдельной отметки. Укажи допущения и что нужно проверить на замере.`, `Важно: расчёт предварительный, ставки редактируемые, не является офертой.`];return lines.join('\n')}
function renderSend(){if(!state.current)return emptyNeedProject();const p=state.current;return`${pageHead('ПЕРЕДАЧА В ЧАТ','Подготовить проект','Ничего не отправляется автоматически. Ты выбираешь, что прикрепить к сообщению.')}
<div class="notice">${icon('lock')}<span><strong>Приватно:</strong> данные остаются в браузере. Копирование текста не отправляет его; ZIP ты прикрепляешь в чат сам.</span></div>
<section class="card section-card"><div class="section-head"><h2>Фотографии для ZIP</h2><span id="selectedPhotoCount" class="badge-source">${includedPhotos(p).length} из ${p.photos.length} выбрано</span></div>${sharePhotoMarkup(p)}<p class="fine-print">Отметь только те снимки, которые хочешь передать. Выбор запоминается отдельно для каждого проекта.</p></section>
<section class="card section-card"><div class="section-head"><h2>Данные клиента в ZIP</h2><span class="badge-source">выключено по умолчанию</span></div><label class="privacy-option"><input type="checkbox" data-pcheck="includeClientDetailsForDesign" ${checked(p.includeClientDetailsForDesign)}><span><b>Добавить контакты и точный адрес</b><small>ФИО, телефон, e-mail и адрес попадут в project.json внутри ZIP.</small></span></label><p class="fine-print">Для подготовки дизайна эти данные обычно не нужны. Если оставить переключатель выключенным, контакты и адрес останутся в локальной карточке клиента и в смете для клиента, но не войдут в пакет для меня.</p></section>
<section class="card section-card"><div class="section-head"><h2>Бриф для дизайна</h2><span id="briefPhotoCount" class="badge-source">${includedPhotos(p).length} фото в пакете</span></div><textarea class="brief-box" id="briefText" readonly>${esc(briefText(p))}</textarea><div class="brief-actions"><button class="btn" data-action="copy-brief">Скопировать текст</button><button class="btn soft" data-action="download-zip">Скачать ZIP с фото</button></div><p class="fine-print">В ZIP будут текст брифа, JSON-параметры, смета и только выбранные фотографии. После скачивания прикрепи архив в чат вручную.</p></section>
<section class="card section-card"><div class="section-head"><h2>Как отправить мне</h2><span class="pill">3 шага</span></div><div class="line-list"><div class="line-item"><div><b>1. Скопируй бриф</b><small>Кнопка выше скопирует размеры, пожелания и смету.</small></div><div class="line-amount"><b>✓</b></div></div><div class="line-item"><div><b>2. Прикрепи фото или ZIP</b><small>ZIP уже содержит фото и данные проекта.</small></div><div class="line-amount"><b>↗</b></div></div><div class="line-item"><div><b>3. Отправь сообщение в чат</b><small>Напиши: «Сделай дизайн-проект по этому брифу».</small></div><div class="line-amount"><b>✓</b></div></div></div></section>
<div class="btn-row" style="margin-top:12px"><button class="btn outline" data-action="save-project">Сохранить проект</button><button class="btn" data-page="estimate">Вернуться к смете</button></div>`}
function emptyNeedProject(){return`${pageHead('НУЖЕН ПРОЕКТ','Создай комнату','Сначала сохрани проект с размерами и фотографиями.') }<div class="empty-state"><div class="empty-illustration">⌂</div><b>Проект ещё не выбран</b>Создай новый, чтобы открыть параметры, смету и бриф.<div style="margin-top:12px"><button class="btn" data-action="new">＋ Новый проект</button></div></div>`}
function renderMore(){return`${pageHead('ДАННЫЕ И НАСТРОЙКИ','Ещё','Расценки, резерв, резервная копия и приватность.')}
<section class="card"><div class="section-head"><div><h2>Стартовые расценки</h2><small class="sub">Самара · ориентиры 2026 · можно менять</small></div><span class="pill amber">редактируемые</span></div><p class="sub">Основные ставки — ориентиры из открытых прайсов; тарифы мелких работ и логистики предварительные. Материалы формируются построчно по выбранным работам, расходу и фасовкам; рыночные ориентиры и упаковки редактируются.</p><div class="btn-row" style="margin-top:12px"><button class="btn" data-page="rates">Открыть каталог цен</button><button class="btn outline" data-action="export-backup">Скачать резервную копию</button></div></section>
<section class="card section-card"><div class="section-head"><h2>Восстановление</h2><span class="badge-source">локальный JSON</span></div><p class="sub">Резервная копия содержит проекты, расценки и фотографии. Храни её отдельно от телефона.</p><div class="btn-row" style="margin-top:10px"><button class="btn soft" data-action="import-backup">Восстановить из JSON</button><button class="btn outline" data-action="export-backup">Скачать JSON</button></div></section>
<section class="card section-card"><div class="section-head"><h2>Приватность</h2>${icon('lock')}</div><div class="line-list"><div class="line-item"><div><b>Фото и данные</b><small>Хранятся в локальной базе браузера на этом устройстве.</small></div></div><div class="line-item"><div><b>Автоматическая отправка</b><small>Отключена. Внешнего AI API в этой версии нет.</small></div></div><div class="line-item"><div><b>Передача в чат</b><small>Только после твоего нажатия «Скачать ZIP» и ручного прикрепления.</small></div></div></div></section>
<section class="card section-card"><div class="section-head"><h2>Источники цен</h2><span class="badge-source">проверить перед сметой</span></div><div class="line-list rate-source"><div class="line-item"><div><b>Прайс отдельных работ, Самара (пометка 01.08.2026)</b><small><a href="https://63sk.ru/remont-v-novostroyke-samara" target="_blank" rel="noopener">Открыть источник ↗</a></small></div></div><div class="line-item"><div><b>Цены на ремонт, Самара</b><small><a href="https://samara.s5r.ru/tseny" target="_blank" rel="noopener">Открыть источник ↗</a></small></div></div><div class="line-item"><div><b>Ориентиры по штукатурным работам</b><small><a href="https://stroyka-ms.ru/articles/dbe55134/" target="_blank" rel="noopener">Открыть источник ↗</a></small></div></div></div><p class="fine-print">Прайсы подрядчиков различаются по составу работ, состоянию основания и качеству материалов. Стартовые ставки не заменяют замер и коммерческое предложение.</p></section>
<section class="card section-card danger-zone"><div class="section-head"><h2>Очистка</h2><span class="badge-source">внимание</span></div><p class="sub">Удалить все проекты и фотографии из этого браузера можно после экспорта резервной копии.</p><button class="btn warn" style="margin-top:10px" data-action="clear-all">Очистить локальные проекты</button></section>`}
function renderRates(){const groups=['Работы','Мелкие работы'];return`${pageHead('КАТАЛОГ РАСЦЕНОК','Цены и допуски','Меняй ставки и упаковки под выбранные продукты. Все значения сохраняются только на устройстве.')}
<section class="card"><div class="notice warn">${icon('calc')}<span><strong>Стартовый ориентир, не публичная оферта.</strong> Материальные цены — снимок рыночных ориентиров Самары за ноябрь 2026, не автоматический каталог. Проверь текущую цену, наличие, фасовку и инструкцию перед закупкой; расход зависит от основания и технологии.</span></div></section>
${groups.map(g=>`<section class="card section-card"><div class="section-head"><h2>${g}</h2><span class="badge-source">${RATE_FIELDS.filter(x=>x.group===g).length} ставок</span></div><div class="table-wrap"><table class="rate-table"><thead><tr><th>Позиция</th><th>Ед.</th><th>Ставка, ₽</th></tr></thead><tbody>${RATE_FIELDS.filter(x=>x.group===g).map(x=>`<tr><td>${esc(x.label)}</td><td>${esc(x.unit.replace('₽ / ',''))}</td><td><input class="rate-input" type="number" min="0" step="10" data-rate="${x.key}" value="${esc(state.rates[x.key])}" aria-label="${esc(x.label)}"></td></tr>`).join('')}</tbody></table></div></section>`).join('')}
<section class="card section-card"><div class="section-head"><div><h2>Материалы и фасовки</h2><small>цена за пачку, мешок, рулон, канистру или метр</small></div><span class="badge-source">${MATERIAL_CATALOG.length} позиций</span></div><div class="material-rate-list">${MATERIAL_CATALOG.map(item=>`<article class="material-rate-item"><div class="material-rate-head"><b>${esc(item.label)}</b>${item.sourceUrl?`<a href="${esc(item.sourceUrl)}" target="_blank" rel="noopener">Источник ↗</a>`:''}</div><div class="material-rate-fields"><label class="field"><span>Фасовка, ${esc(item.unit)}</span><input class="input" type="number" min="0" step="0.01" data-rate="${item.packSizeKey}" value="${esc(state.rates[item.packSizeKey]??1)}" aria-label="${esc(item.label)} — фасовка"></label><label class="field"><span>Цена, ₽ / ${esc(item.packName)}</span><input class="input" type="number" min="0" step="10" data-rate="${item.priceKey}" value="${esc(state.rates[item.priceKey]??0)}" aria-label="${esc(item.label)} — цена упаковки"></label></div></article>`).join('')}</div><p class="fine-print">Для рулона обоев фасовка означает полезное покрытие в м²; для плитки/ламината — площадь в одной упаковке; для кабеля — цена и длина отреза. Если выбрана другая марка или коробка, измени соответствующие поля.</p></section>
<section class="card section-card"><div class="section-head"><div><h2>Нормы расхода</h2><small>ориентиры на один слой / заданную толщину</small></div><span class="badge-source">редактируемые</span></div><div class="material-norm-list">${MATERIAL_NORMS.map(item=>`<label class="material-norm-row"><span><b>${esc(item.label)}</b><small>${esc(item.unit)}</small></span><input class="input" type="number" min="0" step="${item.step}" data-rate="${item.key}" value="${esc(state.rates[item.key]??0)}" aria-label="${esc(item.label)}"></label>`).join('')}</div><p class="fine-print">Расходы — стартовые коэффициенты. Толщину штукатурки, шпаклёвки и выравнивания пола задай в карточке комнаты; слой плиточного клея меняется здесь.</p></section>
<div class="btn-row" style="margin-top:12px"><button class="btn" data-action="save-rates">Сохранить цены</button><button class="btn outline" data-action="reset-rates">Вернуть стартовые</button></div><p class="fine-print">Изменения автоматически сохраняются локально и применяются к следующему пересчёту. Старые проекты и ZIP остаются на устройстве; при открытии сметы используются новые ставки.</p>`}
function updateNav(){document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.page===state.page||(state.page==='rates'&&b.dataset.page==='more')||(state.page==='clientQuote'&&b.dataset.page==='estimate')))}
function clearObjectUrls(){for(const u of objectUrls)URL.revokeObjectURL(u);objectUrls=[]}
function render(){clearObjectUrls();const pages={projects:renderProjects,room:renderRoom,estimate:renderEstimate,clientQuote:renderClientQuote,send:renderSend,more:renderMore,rates:renderRates};main.innerHTML=(pages[state.page]||renderProjects)();updateNav();if(state.page==='send'){const ta=document.getElementById('briefText');if(ta)ta.scrollTop=0}}
function slug(s){return(String(s||'project').toLowerCase().replace(/[^a-zа-яё0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,48)||'project')}
function photoSlug(photo,index=1){return slug(String(photo?.name||`photo-${index}`).replace(/\.[^/.]+$/,''))}
function photoExtension(photo){const type=photo?.blob?.type||'';if(type==='image/jpeg')return'jpg';if(type==='image/png')return'png';if(type==='image/webp')return'webp';if(type==='image/gif')return'gif';if(type==='image/heic'||type==='image/heif')return'heic';const match=String(photo?.name||'').match(/\.([a-z0-9]{2,5})$/i);return match?match[1].toLowerCase():'img'}
function projectInput(e){
  const el=e.target;
  if(!state.current)return;
  if(el.dataset.customField){
    const item=(state.current.customWorks||[]).find(row=>row.id===el.dataset.customId);
    if(!item)return;
    const key=el.dataset.customField;
    if(key==='qty'||key==='rate')item[key]=Math.max(0,num(el.value));
    else if(key==='category')item.category=WORK_GROUPS.includes(el.value)?el.value:'Прочие работы';
    else if(key==='unit')item.unit=CUSTOM_WORK_UNITS.includes(el.value)?el.value:'шт.';
    else if(key==='title')item.title=el.value;
    scheduleSave();
    return;
  }
  if(el.dataset.pfield){
    const k=el.dataset.pfield;
    state.current[k]=el.type==='number'?num(el.value):el.value;
    if(['width','length','height','doorCount','doorWidth','doorHeight','windowCount','windowWidth','windowHeight'].includes(k))updateMetrics();
    else updateLiveMaterials();
    scheduleSave();
  }
  if(el.dataset.task){state.current.tasks[el.dataset.task]=el.checked;scheduleSave();updateLiveMaterials()}
  if(el.dataset.pcheck){state.current[el.dataset.pcheck]=el.checked;scheduleSave();updateLiveMaterials()}
}
function updateMetrics(){const box=document.getElementById('liveMetrics');if(!box||!state.current)return;const c=calc(state.current);box.innerHTML=`<div class="measure"><span>Площадь пола</span><b>${fmt(c.floorArea,2)} м²</b></div><div class="measure"><span>Стены без проёмов</span><b>${fmt(c.wallArea,2)} м²</b></div><div class="measure"><span>Периметр</span><b>${fmt(c.perimeter,2)} м</b></div>`;updateLiveMaterials()}
function updateLiveMaterials(){const box=document.getElementById('liveMaterials');if(!box||!state.current)return;const c=calc(state.current);box.innerHTML=materialRowsMarkup(c.materials);const total=document.getElementById('liveMaterialTotal');if(total)total.textContent=money(c.materialsTotal)}
function scheduleSave(){clearTimeout(autosaveTimer);autosaveTimer=setTimeout(()=>saveCurrent(true),500)}
async function saveCurrent(silent=false){if(!state.current)return;state.current.updatedAt=new Date().toISOString();try{await putProject(state.current);state.projects=await getAllProjects();if(!silent)notify('Проект сохранён на устройстве')}catch(e){notify('Не удалось сохранить. Экспортируй резервную копию.')}}
async function flushCurrent(){clearTimeout(autosaveTimer);if(state.current)await saveCurrent(true)}
async function newProject(){await flushCurrent();state.current=freshProject();await saveCurrent(true);state.page='room';render();notify('Новый проект готов — добавь фото и параметры')}
async function openProject(id){await flushCurrent();const p=state.projects.find(x=>x.id===id);if(!p)return;state.current=cleanProject(p);state.page='room';render()}
async function deleteProject(id){const p=state.projects.find(x=>x.id===id);if(!p||!confirm(`Удалить проект «${p.name}» вместе с его локальными фото?`))return;if(state.current?.id===id)clearTimeout(autosaveTimer);else await flushCurrent();await removeProject(id);state.projects=await getAllProjects();if(state.current?.id===id)state.current=null;render();notify('Проект удалён')}
function download(name,blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
async function copyText(text,successMessage='Бриф скопирован — можно вставить в чат'){try{await navigator.clipboard.writeText(text);notify(successMessage)}catch(e){const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();const ok=typeof document.execCommand==='function'&&document.execCommand('copy');ta.remove();notify(ok?successMessage:'Не удалось скопировать — выдели текст вручную')}}
function joinBytes(parts){let size=0;for(const p of parts)size+=p.length;const out=new Uint8Array(size);let at=0;for(const p of parts){out.set(p,at);at+=p.length}return out}
function crc32(bytes){let crc=0xffffffff;for(let i=0;i<bytes.length;i++){crc^=bytes[i];for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return(crc^0xffffffff)>>>0}
function dosStamp(d=new Date()){const time=(d.getHours()<<11)|(d.getMinutes()<<5)|Math.floor(d.getSeconds()/2);const date=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();return{time,date}}
async function makeZip(entries){const enc=new TextEncoder(),locals=[],centrals=[];let offset=0;const stamp=dosStamp();for(const ent of entries){const name=enc.encode(ent.name),data=ent.bytes instanceof Uint8Array?ent.bytes:new Uint8Array(await ent.blob.arrayBuffer()),crc=crc32(data);const lh=new Uint8Array(30+name.length),lv=new DataView(lh.buffer);lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);lv.setUint16(8,0,true);lv.setUint16(10,stamp.time,true);lv.setUint16(12,stamp.date,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);lv.setUint16(28,0,true);lh.set(name,30);locals.push(lh,data);const ch=new Uint8Array(46+name.length),cv=new DataView(ch.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);cv.setUint16(12,stamp.time,true);cv.setUint16(14,stamp.date,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint16(30,0,true);cv.setUint16(32,0,true);cv.setUint16(34,0,true);cv.setUint16(36,0,true);cv.setUint32(38,0,true);cv.setUint32(42,offset,true);ch.set(name,46);centrals.push(ch);offset+=lh.length+data.length}const central=joinBytes(centrals),end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(4,0,true);ev.setUint16(6,0,true);ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);ev.setUint32(12,central.length,true);ev.setUint32(16,offset,true);ev.setUint16(20,0,true);return new Blob([...locals,central,end],{type:'application/zip'})}
async function downloadProjectZip(){
  if(!state.current)return;
  notify('Собираю пакет проекта локально…');
  try{
    const p=state.current,c=calc(p),photos=includedPhotos(p),entries=[],projectData={...p};
    if(p.includeClientDetailsForDesign!==true){delete projectData.clientName;delete projectData.clientPhone;delete projectData.clientEmail;delete projectData.address;delete projectData.includeClientDetailsForDesign}
    projectData.photos=photos.map((ph,i)=>({name:ph.name||`photo-${i+1}`,path:`photos/${String(i+1).padStart(2,'0')}-${photoSlug(ph,i+1)}.${photoExtension(ph)}`}));
    const data={app:'Комната',schema:2,exportedAt:new Date().toISOString(),project:projectData,estimate:c,rates:state.rates};
    entries.push({name:'brief.txt',bytes:new TextEncoder().encode(briefText(p))});
    entries.push({name:'project.json',bytes:new TextEncoder().encode(JSON.stringify(data,null,2))});
    for(let i=0;i<photos.length;i++){
      const ph=photos[i],ext=photoExtension(ph);
      entries.push({name:`photos/${String(i+1).padStart(2,'0')}-${photoSlug(ph,i+1)}.${ext}`,blob:ph.blob});
    }
    const blob=await makeZip(entries);
    download(`${slug(p.name)}-design-brief.zip`,blob);
    notify(`ZIP готов: ${photos.length} фото. Прикрепи архив в чат вручную`);
  }catch(e){console.error(e);notify('Не удалось собрать ZIP. Попробуй экспортировать текст и фото отдельно')}
}
async function blobBase64(blob){const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';const step=0x8000;for(let i=0;i<bytes.length;i+=step)binary+=String.fromCharCode(...bytes.subarray(i,i+step));return btoa(binary)}
function base64Blob(data,type){const binary=atob(data),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return new Blob([bytes],{type:type||'image/jpeg'})}
async function exportBackup(){try{const ps=await getAllProjects(),payload={app:'komnata-local',schema:2,exportedAt:new Date().toISOString(),rates:state.rates,projects:[]};for(const p of ps){payload.projects.push({...p,photos:await Promise.all((p.photos||[]).map(async(ph)=>({name:ph.name,type:ph.blob?.type||'image/jpeg',includeInExport:ph.includeInExport!==false,data:await blobBase64(ph.blob)})))})}download(`komnata-backup-${new Date().toISOString().slice(0,10)}.json`,new Blob([JSON.stringify(payload)],{type:'application/json'}));notify('Резервная копия скачана')}catch(e){console.error(e);notify('Не удалось создать резервную копию')}}
async function importBackup(file){try{const raw=JSON.parse(await file.text());if(raw.app!=='komnata-local'||!Array.isArray(raw.projects))throw new Error('Файл не похож на резервную копию приложения');if(!confirm(`Восстановить ${raw.projects.length} проектов? Совпадающие проекты будут заменены.`))return;for(const r of raw.projects){const p={...r,photos:(r.photos||[]).map(ph=>({name:ph.name,blob:base64Blob(ph.data,ph.type),includeInExport:ph.includeInExport!==false}))};await putProject(cleanProject(p))}if(raw.rates){state.rates={...DEFAULT_RATES,...raw.rates};await putSetting('rates',state.rates)}state.projects=await getAllProjects();state.current=state.projects[0]||null;state.page='projects';render();notify('Данные восстановлены')}catch(e){alert('Не получилось восстановить копию: '+e.message)}}
async function compressPhoto(file){try{if(!('createImageBitmap'in window))return file;const bm=await createImageBitmap(file),scale=Math.min(1,MAX_IMAGE_EDGE/Math.max(bm.width,bm.height)),canvas=document.createElement('canvas');canvas.width=Math.round(bm.width*scale);canvas.height=Math.round(bm.height*scale);const ctx=canvas.getContext('2d');ctx.drawImage(bm,0,0,canvas.width,canvas.height);bm.close?.();return await new Promise(resolve=>canvas.toBlob(b=>resolve(b||file),'image/jpeg',.86))}catch(e){return file}}
async function handlePhotos(files){if(!state.current)return;const remain=Math.max(0,MAX_PHOTOS-(state.current.photos?.length||0));if(!remain){notify(`Максимум ${MAX_PHOTOS} фото`);return}const selected=Array.from(files).slice(0,remain);try{for(const f of selected){if(!f.type.startsWith('image/'))continue;const blob=await compressPhoto(f);state.current.photos.push({name:f.name||`photo-${Date.now()}.jpg`,blob,includeInExport:true})}await saveCurrent(true);render();notify(`${selected.length} фото сохранено локально`)}catch(e){console.error(e);notify('Не получилось сохранить фото. Проверь свободное место в браузере')}}
function scheduleRatesSave(){clearTimeout(ratesSaveTimer);ratesSaveTimer=setTimeout(()=>putSetting('rates',state.rates).catch(e=>{console.error(e);notify('Не удалось сохранить расценки')}),450)}
async function saveRates(){clearTimeout(ratesSaveTimer);await putSetting('rates',state.rates);notify('Расценки сохранены на устройстве')}
function setPage(page){if(['room','estimate','clientQuote','send'].includes(page)&&!state.current){notify('Сначала создай или выбери проект');state.page='projects';render();return}state.page=page;render();window.scrollTo({top:0,behavior:'smooth'})}
function fallbackFileImport(){document.getElementById('importFile').click()}
document.addEventListener('click',async e=>{const pageBtn=e.target.closest('[data-page]');if(pageBtn){setPage(pageBtn.dataset.page);return}const a=e.target.closest('[data-action]');if(!a)return;const action=a.dataset.action;
if(action==='new'){await newProject();return}if(action==='add-custom-work'){if(!state.current)return;state.current.customWorks=state.current.customWorks||[];state.current.customWorks.push({id:globalThis.crypto?.randomUUID?.()||`cw-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,title:'',category:'Прочие работы',qty:1,unit:'шт.',rate:0});await saveCurrent(true);render();notify('Добавь название, количество и цену работы');return}if(action==='remove-custom-work'){const i=state.current?.customWorks?.findIndex(item=>item.id===a.dataset.id)??-1;if(i>=0){state.current.customWorks.splice(i,1);await saveCurrent(true);render();notify('Строка дополнительной работы удалена')}return}if(action==='open'){await openProject(a.dataset.id);return}if(action==='delete'){await deleteProject(a.dataset.id);return}if(action==='save-project'){await saveCurrent(false);return}if(action==='remove-photo'){const i=num(a.dataset.index,-1);if(i>=0&&state.current){state.current.photos.splice(i,1);await saveCurrent(true);render();notify('Фото удалено с устройства')}return}if(action==='copy-brief'){await copyText(briefText());return}if(action==='share-client-estimate'){await shareClientEstimate();return}if(action==='print-quote'){if(typeof window.print==='function')window.print();else notify('Открой печать в меню браузера и выбери «Сохранить как PDF»');return}if(action==='download-zip'){await downloadProjectZip();return}if(action==='export-backup'){await exportBackup();return}if(action==='import-backup'){fallbackFileImport();return}if(action==='save-rates'){await saveRates();return}if(action==='reset-rates'){if(confirm('Вернуть стартовые ориентировочные цены?')){state.rates={...DEFAULT_RATES};await saveRates();render()}return}if(action==='clear-all'){if(!confirm('Удалить все проекты, фото и расценки с этого устройства? Сначала скачай резервную копию.'))return;for(const p of await getAllProjects())await removeProject(p.id);state.projects=[];state.current=null;state.rates={...DEFAULT_RATES};await putSetting('rates',state.rates);state.page='projects';render();notify('Локальные данные удалены')}});
document.addEventListener('input',e=>{const el=e.target;if(el.dataset.pfield||el.dataset.customField){projectInput(e);return}if(el.dataset.rate){state.rates[el.dataset.rate]=Math.max(0,num(el.value));scheduleRatesSave();return}});
document.addEventListener('change',async e=>{const el=e.target;if(el.id==='photoInput'){await handlePhotos(el.files);el.value='';return}if(el.id==='importFile'&&el.files?.[0]){await importBackup(el.files[0]);el.value='';return}if(el.dataset.photoExport!==undefined&&state.current){const i=num(el.dataset.photoExport,-1);if(i>=0&&state.current.photos[i]){state.current.photos[i].includeInExport=el.checked;const stateLabel=el.closest('.share-photo')?.querySelector('small');if(stateLabel)stateLabel.textContent=el.checked?'Включить в ZIP':'Не включать в ZIP';const count=includedPhotos(state.current).length;document.getElementById('selectedPhotoCount').textContent=`${count} из ${state.current.photos.length} выбрано`;document.getElementById('briefPhotoCount').textContent=`${count} фото в пакете`;document.getElementById('briefText').value=briefText(state.current);scheduleSave()}return}if(el.dataset.pfield||el.dataset.task||el.dataset.pcheck||el.dataset.customField){projectInput(e);return}if(el.dataset.rate){state.rates[el.dataset.rate]=Math.max(0,num(el.value));scheduleRatesSave();return}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();state.installPrompt=e;document.getElementById('installBtn').classList.remove('hidden')});document.getElementById('installBtn').addEventListener('click',async()=>{if(!state.installPrompt){notify('Открой меню браузера и выбери «Установить приложение»');return}state.installPrompt.prompt();await state.installPrompt.userChoice;state.installPrompt=null;document.getElementById('installBtn').classList.add('hidden')});
(async()=>{try{db=await openDb();const ps=await getAllProjects();state.projects=ps.map(cleanProject);const stored=await getSetting('rates');if(stored?.value)state.rates={...DEFAULT_RATES,...stored.value};render()}catch(e){console.error(e);main.innerHTML=`<div class="empty-state"><b>Не удалось открыть локальную базу</b>Обнови страницу или проверь, что браузер разрешает хранение данных.</div>`}if('serviceWorker'in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}))})();
})();
