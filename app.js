// Архитектура источника данных: замените объект DEMO_SOURCE на реальный адаптер Avito.
const DEMO_SOURCE = 'demo';

function renderApp() {
  const app = document.getElementById('app');
  const titles = {home:'Актуальные товары',products:'Товары',categories:'Категории',trends:'Тренды',relevance:'Актуальность',brands:'Бренды'};
  document.getElementById('topTitle').textContent = titles[state.page] || titles.home;
  if (state.page === 'home') app.innerHTML = home();
  else if (state.page === 'products') app.innerHTML = productsPage();
  else if (state.page === 'categories') app.innerHTML = categoriesPage();
  else if (state.page === 'trends') app.innerHTML = trendsPage();
  else if (state.page === 'relevance') app.innerHTML = relevancePage();
  else if (state.page === 'brands') app.innerHTML = brandsPage();
  bindAppEvents();
}

function filteredItems() {
  let items = state.items.filter(x => state.category === 'all' || x.category === state.category);
  if (state.query) items = items.filter(x => `${x.name} ${x.category}`.toLowerCase().includes(state.query.toLowerCase()));
  if (state.sort === 'sales') items.sort((a,b) => b.sales - a.sales);
  else if (state.sort === 'growth') items.sort((a,b) => b.demand - a.demand);
  else items.sort((a,b) => b.demand - a.demand);
  return items;
}

function productsPage() {
  return shell('Товары','Поиск и сортировка товаров по актуальности',`
    <div class="demo-banner ${state.source==='demo'?'show':''}">Демо-данные · не являются реальной статистикой Авито</div>
    <div class="page-toolbar"><label class="search-box">⌕ <input id="productSearch" value="${escapeHTML(state.query)}" placeholder="Поиск товаров"></label><div class="filters"><select id="categoryFilter" class="filter-select"><option value="all">Все категории</option>${CATEGORIES.map(c=>`<option ${state.category===c?'selected':''}>${c}</option>`).join('')}</select><select id="sortFilter" class="filter-select"><option value="demand">По популярности</option><option value="sales" ${state.sort==='sales'?'selected':''}>По продажам</option><option value="growth" ${state.sort==='growth'?'selected':''}>По росту спроса</option></select></div></div>
    <article class="panel table-panel"><table class="products-table"><thead><tr><th>Название</th><th>Средняя цена</th><th>Продажи</th><th>Рост спроса</th><th>Актуальность</th><th>7 / 30 дней</th><th></th></tr></thead><tbody>${filteredItems().map(x=>{const r=relevance(x.demand),cls=trendClass(x.demand);return `<tr><td><div class="product-name"><span class="product-thumb">${x.icon}</span><b>${escapeHTML(x.name)}</b></div></td><td>${money(x.price)}</td><td>${nf.format(x.sales)}</td><td class="${cls}"><strong>${x.demand>0?'↗':'↘'} ${Math.abs(x.demand)}%</strong></td><td><span class="level ${r.cls}">${r.label}</span></td><td class="${cls}" style="width:120px">${spark(x.days7,54,20).replace('<svg','<svg ')} ${spark(x.days30,54,20).replace('<svg','<svg ')}</td><td><button class="table-action" data-product="${x.id}" aria-label="Открыть товар">›</button></td></tr>`}).join('')}</tbody></table></article>`);
}
function categoriesPage(){return shell('Категории','Основные категории одежды и аксессуаров',`<div class="category-grid">${CATEGORIES.map((c,i)=>{const item=state.items.find(x=>x.category===c)||{demand:0,sales:0,icon:c[0]};const r=relevance(item.demand);return `<article class="category-card" data-category="${c}"><span class="product-icon">${item.icon||c[0]}</span><h3>${c}</h3><p class="${r.cls}">${r.label} · ${nf.format(item.sales)} продаж</p></article>`}).join('')}</div>`)}
function trendsPage(){const best=state.items.slice().sort((a,b)=>b.demand-a.demand)[0];return shell('Тренды','Наиболее заметные изменения спроса',`<div class="demo-banner ${state.source==='demo'?'show':''}">Демо-данные · не являются реальной статистикой Авито</div><div class="metrics">${state.items.slice(0,4).map(x=>{const r=relevance(x.demand);return `<article class="metric"><span class="metric-icon">${x.icon}</span><div><p>${x.name}</p><strong class="${r.cls}">${x.demand>0?'↗':'↘'} ${Math.abs(x.demand)}%</strong><small class="${r.cls}">${r.label}</small></div>${spark(state.period===7?x.days7:x.days30,80,24).replace('<svg','<svg class="metric-spark '+r.cls+'"')}</article>`}).join('')}</div><section class="panel demand-panel" style="height:270px"><div class="panel-head"><h2>Лидер роста: ${best.name}</h2></div><div class="chart-wrap" style="height:220px">${lineChart(state.period===7?best.days7:best.days30)}</div></section>`)}
function relevancePage(){return shell('Актуальность','Автоматическая цветовая система спроса и продаж',`<div class="category-grid">${CATEGORIES.map(c=>{const x=state.items.find(i=>i.category===c)||{demand:0,sales:0,icon:c[0],name:c};const r=relevance(x.demand);return `<article class="category-card" data-category="${c}"><span class="level ${r.cls}">${r.label}</span><h3>${c}</h3><p class="${trendClass(x.demand)}">Спрос ${x.demand>0?'+' :''}${x.demand}% · ${nf.format(x.sales)} продаж</p></article>`}).join('')}</div>`)}
function brandsPage(){const brands=['Nike','Adidas','Puma','Zara','H&M','Levi\'s','The North Face','Lacoste','Uniqlo','Under Armour'];return shell('Бренды','Популярные бренды в одежде и аксессуарах',`<div class="brand-grid">${brands.map(b=>`<article class="brand-card">${b}</article>`).join('')}</div>`)}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function openProduct(id){const x=state.items.find(i=>i.id===id);if(!x)return;const r=relevance(x.demand);document.getElementById('dialogContent').innerHTML=`<div class="detail-head"><span class="product-thumb">${x.icon}</span><div><p class="level ${r.cls}">${r.label}</p><h2>${escapeHTML(x.name)}</h2></div></div><div class="detail-grid"><article><p>Средняя цена</p><strong>${money(x.price)}</strong></article><article><p>Продажи</p><strong>${nf.format(x.sales)}</strong></article><article><p>Изменение спроса</p><strong class="${trendClass(x.demand)}">${x.demand>0?'↗':'↘'} ${Math.abs(x.demand)}%</strong></article></div><section class="panel" style="padding:12px"><h3>Динамика за ${state.period} дней</h3>${lineChart(periodData(x))}</section>`;document.getElementById('productDialog').showModal()}
function bindAppEvents(){$$('[data-page]').forEach(b=>b.onclick=()=>navigate(b.dataset.page));$$('[data-product]').forEach(b=>b.onclick=()=>openProduct(b.dataset.product));$$('[data-category]').forEach(b=>b.onclick=()=>{state.category=b.dataset.category;state.page='products';renderApp()});$$('[data-period]').forEach(b=>b.onclick=()=>{state.period=Number(b.dataset.period);$$('[data-period]').forEach(x=>x.classList.toggle('active',Number(x.dataset.period===b.dataset.period)));renderApp()});const search=document.getElementById('productSearch');if(search)search.oninput=e=>{state.query=e.target.value;renderApp();const el=document.getElementById('productSearch');el?.focus();el?.setSelectionRange(el.value.length,el.value.length)};const cf=document.getElementById('categoryFilter');if(cf)cf.onchange=e=>{state.category=e.target.value;renderApp()};const sf=document.getElementById('sortFilter');if(sf)sf.onchange=e=>{state.sort=e.target.value;renderApp()}}
function navigate(page){state.page=page;$$('.nav-item').forEach(x=>x.classList.toggle('active',x.dataset.page===page));document.getElementById('sidebar').classList.remove('open');renderApp();window.scrollTo({top:0,behavior:'smooth'})}
$$('.nav-item').forEach(b=>b.onclick=()=>navigate(b.dataset.page));document.getElementById('menuToggle').onclick=()=>document.getElementById('sidebar').classList.toggle('open');document.getElementById('dialogClose').onclick=()=>document.getElementById('productDialog').close();

function initStars(){const canvas=document.getElementById('stars'),ctx=canvas.getContext('2d');let stars=[];const resize=()=>{canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);stars=Array.from({length:75},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*1.2+.2,a:Math.random()*.7+.15,s:Math.random()*.012+.004}))};resize();addEventListener('resize',resize);function tick(t){ctx.clearRect(0,0,innerWidth,innerHeight);for(const q of stars){q.a=.18+Math.sin(t*q.s+q.x)*.22;ctx.beginPath();ctx.fillStyle=`rgba(185,204,255,${q.a})`;ctx.arc(q.x,q.y,q.r,0,Math.PI*2);ctx.fill()}requestAnimationFrame(tick)}requestAnimationFrame(tick)}
initStars();renderApp();
