const STORAGE_KEY = 'avito-clothing-analytics-v1';
const DEMO_ROWS = [
  { title: 'Куртка джинсовая винтажная', category: 'Одежда', status: 'Активно', price: 4200 },
  { title: 'Кроссовки Nike Air, размер 38', category: 'Обувь', status: 'Активно', price: 6800 },
  { title: 'Сумка кожаная через плечо', category: 'Сумки и аксессуары', status: 'Продано', price: 3500 },
  { title: 'Пальто шерстяное демисезонное', category: 'Одежда', status: 'Активно', price: 7900 },
  { title: 'Серьги серебряные минимализм', category: 'Украшения', status: 'Продано', price: 1800 },
  { title: 'Платье летнее, размер M', category: 'Одежда', status: 'Черновик', price: 2400 },
  { title: 'Рюкзак городской', category: 'Сумки и аксессуары', status: 'Активно', price: 3200 },
  { title: 'Ботинки кожаные, размер 39', category: 'Обувь', status: 'Снято с продажи', price: 5100 },
  { title: 'Шарф кашемировый', category: 'Одежда', status: 'Продано', price: 2100 }
];
let listings = [];
let source = 'empty';
let pendingRows = [];
let headers = [];
const $ = (id) => document.getElementById(id);
const numberFormat = new Intl.NumberFormat('ru-RU');

function cleanStatus(value) {
  const s = String(value || '').trim().toLowerCase();
  if (/продан|sold|завершен|завершён/.test(s)) return 'Продано';
  if (/актив|опублик|active/.test(s)) return 'Активно';
  if (/чернов|draft/.test(s)) return 'Черновик';
  if (/снят|архив|закрыт|неактив|заблок|removed|inactive/.test(s)) return 'Снято с продажи';
  return String(value || '').trim() || 'Не указан';
}
function priceValue(value) {
  if (value === null || value === undefined || value === '') return null;
  const cleaned = String(value).replace(/[\s\u00a0₽руб.]/gi, '').replace(',', '.').replace(/[^\d.-]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
function fmtPrice(value) { return value === null ? '—' : `${numberFormat.format(Math.round(value))} ₽`; }
function setNotice(text, kind = '') { const el = $('notice'); el.textContent = text; el.className = `notice ${kind}`; el.hidden = !text; }
function loadSaved() {
  try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); if (Array.isArray(saved) && saved.length) { listings = saved; source = 'csv'; } } catch (_) { localStorage.removeItem(STORAGE_KEY); }
}
function setMetric(id, value) { $(id).textContent = value; }
function render() {
  const total = listings.length;
  const prices = listings.map(x => x.price).filter(Number.isFinite);
  const average = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
  setMetric('totalMetric', numberFormat.format(total));
  setMetric('avgMetric', fmtPrice(average));
  setMetric('activeMetric', numberFormat.format(listings.filter(x => x.status === 'Активно').length));
  setMetric('soldMetric', numberFormat.format(listings.filter(x => x.status === 'Продано').length));
  $('sourceBadge').textContent = source === 'demo' ? 'Демонстрация' : source === 'csv' ? 'Ваша выгрузка' : 'Нет данных';
  $('clearData').hidden = source !== 'csv';
  renderCategoryChart(); renderStatusChart(); renderTable();
}
function renderCategoryChart() {
  const host = $('categoryChart');
  if (!listings.length) { host.innerHTML = '<div class="empty-chart">Загрузите CSV, чтобы увидеть статистику</div>'; return; }
  const groups = new Map();
  listings.forEach(x => { if (!Number.isFinite(x.price)) return; const name = x.category || 'Без категории'; if (!groups.has(name)) groups.set(name, []); groups.get(name).push(x.price); });
  const sorted = [...groups].map(([name, values]) => ({ name, avg: values.reduce((a,b)=>a+b,0)/values.length, count: values.length })).sort((a,b)=>b.avg-a.avg).slice(0,7);
  if (!sorted.length) { host.innerHTML = '<div class="empty-chart">В файле нет распознанных цен</div>'; return; }
  const max = Math.max(...sorted.map(x=>x.avg), 1);
  host.innerHTML = sorted.map((x,i) => `<div class="bar-row"><div class="bar-label" title="${escapeHtml(x.name)}">${escapeHtml(x.name)}</div><div class="bar-track"><div class="bar-fill fill-${i%4}" style="width:${Math.max(3,x.avg/max*100)}%"></div></div><div class="bar-value">${fmtPrice(x.avg)}</div></div>`).join('');
}
function renderStatusChart() {
  const host = $('statusChart');
  if (!listings.length) { host.innerHTML = '<div class="empty-chart">Нет данных</div>'; return; }
  const counts = new Map(); listings.forEach(x => counts.set(x.status || 'Не указан', (counts.get(x.status || 'Не указан')||0)+1));
  host.innerHTML = [...counts].sort((a,b)=>b[1]-a[1]).map(([status,count])=>`<div class="status-row"><span class="status-name"><i class="status-marker ${statusClass(status)}"></i>${escapeHtml(status)}</span><strong>${numberFormat.format(count)}</strong><div class="status-track"><span class="status-fill ${statusClass(status)}" style="width:${count/listings.length*100}%"></span></div></div>`).join('');
}
function statusClass(s) { if (s==='Активно') return 'active'; if (s==='Продано') return 'sold'; if (s==='Черновик') return 'draft'; return 'other'; }
function escapeHtml(text) { return String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function renderTable() {
  const q = $('searchInput').value.trim().toLowerCase(); const rows = listings.filter(x=>x.title.toLowerCase().includes(q));
  $('listingCount').textContent = `${numberFormat.format(rows.length)} из ${numberFormat.format(listings.length)} объявлений`;
  $('listingRows').innerHTML = rows.length ? rows.slice(0,100).map(x=>`<tr><td class="title-cell">${escapeHtml(x.title)}</td><td>${escapeHtml(x.category || '—')}</td><td><span class="pill ${statusClass(x.status)}">${escapeHtml(x.status)}</span></td><td class="align-right price-cell">${fmtPrice(x.price)}</td></tr>`).join('') : '<tr><td class="table-empty" colspan="4">Объявления не найдены</td></tr>';
}
function parseCsv(text) {
  const firstLine = text.split(/\r?\n/,1)[0] || '';
  const delimiters = [';', ',', '\t'];
  const delimiter = delimiters.sort((a,b)=>(firstLine.split(b).length-firstLine.split(a).length))[0];
  const rows=[]; let row=[], cell='', quoted=false;
  for(let i=0;i<text.length;i++) { const c=text[i]; if(c==='"') { if(quoted && text[i+1]==='"'){cell+='"';i++;} else quoted=!quoted; } else if(c===delimiter && !quoted){row.push(cell.trim());cell='';} else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell.trim());if(row.some(v=>v!==''))rows.push(row);row=[];cell='';}else cell+=c; }
  row.push(cell.trim()); if(row.some(v=>v!==''))rows.push(row);
  if(rows.length<2) throw new Error('В файле не найдена таблица с заголовком и строками данных.');
  const cols=rows[0].map((h,i)=>h.replace(/^\uFEFF/,'').trim()||`Столбец ${i+1}`);
  return {headers:cols, records:rows.slice(1).map(r=>Object.fromEntries(cols.map((h,i)=>[h,r[i]||''])))};
}
function guessHeader(kind) {
  const patterns={title:/назван|заголов|товар|объявлен|title|name/i,price:/цен|стоим|price|cost/i,category:/категор|category|раздел/i,status:/статус|status|состоян/i};
  return headers.find(h=>patterns[kind].test(h)) || '';
}
function fillSelect(id, selected, optional=false) { const el=$(id); el.innerHTML=(optional?'<option value="">Не использовать</option>':'')+headers.map(h=>`<option value="${escapeHtml(h)}">${escapeHtml(h)}</option>`).join(''); if(selected && headers.includes(selected)) el.value=selected; }
function showMapping(parsed) {
  headers=parsed.headers; pendingRows=parsed.records;
  fillSelect('mapTitle',guessHeader('title')); fillSelect('mapPrice',guessHeader('price'),true); fillSelect('mapCategory',guessHeader('category'),true); fillSelect('mapStatus',guessHeader('status'),true);
  $('mappingPanel').hidden=false; $('mappingPanel').scrollIntoView({behavior:'smooth',block:'center'});
  setNotice(`Файл прочитан: ${pendingRows.length} строк. Проверьте соответствие столбцов и подтвердите импорт.`, 'info');
}
function importMapped() {
  const titleCol=$('mapTitle').value, priceCol=$('mapPrice').value, categoryCol=$('mapCategory').value, statusCol=$('mapStatus').value;
  listings=pendingRows.map(r=>({title:String(r[titleCol]||'Без названия').trim(),price:priceCol?priceValue(r[priceCol]):null,category:categoryCol?String(r[categoryCol]||'Без категории').trim():'Без категории',status:statusCol?cleanStatus(r[statusCol]):'Не указан'})).filter(x=>x.title && x.title!=='Без названия');
  if(!listings.length){setNotice('Не удалось импортировать объявления. Проверьте выбранный столбец с названием.','error');return;}
  source='csv'; try{localStorage.setItem(STORAGE_KEY,JSON.stringify(listings));}catch(_){setNotice('Данные загружены, но браузер не смог сохранить их локально.','error');}
  $('mappingPanel').hidden=true; pendingRows=[]; setNotice(`Импортировано объявлений: ${numberFormat.format(listings.length)}. Показатели рассчитаны по вашей выборке.`, 'success'); render();
}
$('uploadButton').addEventListener('click',()=>$('fileInput').click());
$('fileInput').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{const parsed=parseCsv(await file.text());showMapping(parsed);}catch(err){setNotice(err.message||'Не удалось прочитать CSV-файл.','error');}e.target.value='';});
$('applyMapping').addEventListener('click',importMapped);
$('closeMapping').addEventListener('click',()=>$('mappingPanel').hidden=true);
$('searchInput').addEventListener('input',renderTable);
$('demoButton').addEventListener('click',()=>{listings=DEMO_ROWS.map(x=>({...x}));source='demo';setNotice('Показана демонстрация. Все объявления и цены вымышлены и не являются данными Авито.','info');render();});
$('clearData').addEventListener('click',()=>{if(!confirm('Удалить сохранённую в этом браузере выгрузку?'))return;localStorage.removeItem(STORAGE_KEY);listings=[];source='empty';setNotice('Сохранённые данные удалены.','');render();});
loadSaved(); render(); if(source==='csv')setNotice('Показана ваша ранее загруженная выгрузка. Файл хранится только в этом браузере.','success');
