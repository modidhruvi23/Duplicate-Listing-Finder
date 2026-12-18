const PAGE_SIZE = 8;
let state = { groups: [], metrics: {}, listings: [] };
const ui = { page: 1, allPage: 1, search: '', category: 'all', kind: 'all' };

const number = (value) => new Intl.NumberFormat('en-IN').format(value || 0);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const slug = (value) => String(value || '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

function humanModel(group) {
  const names = { buds4: 'Buds 4', buds3: 'Buds 3', buds3lite: 'Buds 3 Lite', bass700: 'Bass 700', bass500: 'Bass 500', smartbulb: 'SmartBulb', vision32: 'Vision 32', vision43: 'Vision 43', vision55: 'Vision 55', note11pro: 'Note 11 Pro', note11: 'Note 11', p7pro: 'P7 Pro', p7: 'P7', p8: 'P8', z5s: 'Z5s', z5: 'Z5', z6: 'Z6', m200: 'M200', m300: 'M300', band5: 'Band 5', fit2max: 'Fit 2 Max', fit2: 'Fit 2', fit3: 'Fit 3', powergoslim: 'PowerGo Slim', powergo: 'PowerGo', voyager45: 'Voyager 45', runner4: 'Runner 4', runner5: 'Runner 5', steelbottle: 'Steel bottle', cottonclassic: 'Cotton Classic', crisp: 'Crisp', mixiepro: 'Mixie Pro', mixielite: 'Mixie Lite', inducook: 'InduCook', quickboil: 'QuickBoil' };
  const model = group.listings[0]?.model || '';
  if (model.startsWith('casenexa')) return `Case for Nexa ${model.slice('casenexa'.length).toUpperCase().replace('PRO', ' Pro')}`;
  if (model.startsWith('casezentro')) return `Case for Zentro ${model.slice('casezentro'.length).toUpperCase()}`;
  if (model.startsWith('vision')) return `${group.listings[0]?.brand} ${names[model] || model}`;
  return `${group.listings[0]?.brand || ''} ${names[model] || model}`.trim();
}

function artFor(category) {
  const map = { Mobiles: '📱', Electronics: '⌁', Audio: '♫', Wearables: '◷', Bags: '▱', Footwear: '◒', Home: '⌂', Kitchen: '◈', 'Mobile Accessories': '◇' };
  return map[category] || '▦';
}

function categoryFor(group) { return group.listings[0]?.category || 'Other'; }

function renderMetrics() {
  const m = state.metrics;
  document.getElementById('metric-products').textContent = number(m.distinctProducts);
  document.getElementById('metric-duplicates').textContent = number(m.duplicateGroups);
  document.getElementById('metric-clustered').textContent = number(m.duplicateListings);
  document.getElementById('metric-total').textContent = number(m.totalListings);
  document.getElementById('metric-total-inline').textContent = number(m.totalListings);
  document.getElementById('metric-confidence').textContent = number(m.averageConfidence);
  const rate = m.totalListings ? Math.round((m.duplicateListings / m.totalListings) * 100) : 0;
  document.getElementById('metric-cluster-rate').textContent = `${rate}%`;
  document.getElementById('cluster-progress').style.width = `${rate}%`;
  document.getElementById('confidence-progress').style.width = `${m.averageConfidence}%`;
  document.getElementById('high-confidence-count').textContent = number(m.highConfidenceGroups);
  document.getElementById('nav-group-count').textContent = number(m.distinctProducts);
  document.getElementById('result-count').textContent = number(m.distinctProducts);
  document.getElementById('all-count').textContent = number(m.distinctProducts);
  document.getElementById('category-total').textContent = number(m.totalListings);
  document.getElementById('run-label').textContent = `Completed just now · ${number(m.totalListings)} analyzed`;
}

function populateCategories() {
  const counts = new Map();
  state.listings.forEach((listing) => counts.set(listing.category, (counts.get(listing.category) || 0) + 1));
  const sorted = [...counts].sort((a, b) => b[1] - a[1]);
  document.getElementById('category-chart').innerHTML = sorted.map(([category, count]) => `<div class="chart-row"><span class="chart-name" title="${esc(category)}">${esc(category)}</span><div class="chart-track"><span style="width:${(count / Math.max(...sorted.map((entry) => entry[1]))) * 100}%"></span></div><span class="chart-value">${number(count)}</span></div>`).join('');
  const options = `<option value="all">All categories</option>${sorted.map(([category]) => `<option value="${esc(category)}">${esc(category)}</option>`).join('')}`;
  document.querySelectorAll('#category-filter, .category-sync').forEach((select) => { const current = select.value; select.innerHTML = options; select.value = current || 'all'; });
}

function filteredGroups() {
  const search = ui.search.trim().toLowerCase();
  return state.groups.filter((group) => {
    if (ui.kind === 'duplicates' && !group.duplicate) return false;
    if (ui.kind === 'singletons' && group.duplicate) return false;
    if (ui.category !== 'all' && categoryFor(group) !== ui.category) return false;
    if (!search) return true;
    return `${humanModel(group)} ${group.id} ${group.listings.map((item) => `${item.id} ${item.title} ${item.seller}`).join(' ')}`.toLowerCase().includes(search);
  });
}

function confidenceMarkup(score) {
  const tone = score < 60 ? 'low' : score < 85 ? 'mid' : 'high';
  return `<span class="confidence ${tone}" title="${score}% confidence"><span class="confidence-bar"><i style="width:${score}%"></i></span><b>${score}%</b></span>`;
}

function groupMarkup(group, expanded) {
  const category = categoryFor(group);
  const safeId = `details-${group.id.replace(/[^a-z0-9]/gi, '')}`;
  const listings = group.listings.map((listing) => `<div class="listing-detail"><span class="listing-id">${esc(listing.id)}</span><span class="listing-title" title="${esc(listing.title)}">${esc(listing.title)}</span><span class="listing-meta">${esc(listing.seller)} <b>· ₹${number(listing.price)}</b></span></div>`).join('');
  return `<div class="group-row-wrap ${expanded ? 'expanded' : ''}"><div class="group-row" tabindex="0" role="button" aria-expanded="${expanded}" aria-controls="${safeId}" data-group-id="${esc(group.id)}"><div class="product-cell"><span class="product-art art-${slug(category)}">${artFor(category)}</span><span class="product-copy"><strong>${esc(humanModel(group))}</strong><small>${group.listingCount > 1 ? `${group.listingCount} seller listings` : `ID ${esc(group.listings[0].id)} · single listing`}</small></span></div><span><span class="category-pill">${esc(category)}</span></span><span class="listing-count ${group.duplicate ? 'duplicate' : ''}">${String(group.listingCount).padStart(2, '0')}</span>${confidenceMarkup(group.confidence)}<span class="row-chevron">›</span></div>${expanded ? `<div class="row-details" id="${safeId}"><div class="detail-title">${group.listingCount > 1 ? 'LISTINGS IN THIS GROUP' : 'SINGLE LISTING'}</div>${listings}</div>` : ''}</div>`;
}

function renderList(targetId, countId, page, isAll) {
  const results = filteredGroups();
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const activePage = Math.min(Math.max(1, page), pageCount);
  if (isAll) ui.allPage = activePage; else ui.page = activePage;
  const element = document.getElementById(targetId);
  if (!results.length) element.innerHTML = '<div class="empty-state">No product groups match those filters.</div>';
  else element.innerHTML = results.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE).map((group) => groupMarkup(group, window.openGroups.has(group.id))).join('');
  const first = results.length ? (activePage - 1) * PAGE_SIZE + 1 : 0;
  const last = Math.min(activePage * PAGE_SIZE, results.length);
  document.getElementById(countId).textContent = `Showing ${first}–${last} of ${number(results.length)} groups`;
  if (isAll) {
    document.getElementById('all-page-label').textContent = `${activePage} / ${pageCount}`;
    document.getElementById('all-prev-page').disabled = activePage <= 1;
    document.getElementById('all-next-page').disabled = activePage >= pageCount;
  } else {
    document.getElementById('page-label').textContent = `${activePage} / ${pageCount}`;
    document.getElementById('prev-page').disabled = activePage <= 1;
    document.getElementById('next-page').disabled = activePage >= pageCount;
  }
}

function renderLists() {
  renderList('group-list', 'showing-count', ui.page, false);
  renderList('all-group-list', 'all-showing-count', ui.allPage, true);
}

function renderSummary() {
  const m = state.metrics;
  const rows = [
    ['Listings analyzed', m.totalListings, 'Rows read from the source CSV'],
    ['Distinct products', m.distinctProducts, 'One group per inferred SKU'],
    ['Duplicate groups', m.duplicateGroups, 'Groups with more than one listing'],
  ];
  document.getElementById('group-summary').innerHTML = rows.map(([label, value, hint]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span></div><div class="metric-value">${number(value)}</div><div class="metric-foot">${hint}</div></article>`).join('');
}

function chooseView(view) {
  document.querySelectorAll('.page-content').forEach((element) => element.classList.add('hidden'));
  document.getElementById(`view-${view}`).classList.remove('hidden');
  document.querySelectorAll('.nav-item').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
  document.getElementById('breadcrumb-current').textContent = view === 'method' ? 'How it works' : view === 'groups' ? 'Product groups' : 'Overview';
  history.replaceState(null, '', `#${view}`);
}

window.openGroups = new Set();
document.addEventListener('click', (event) => {
  const viewButton = event.target.closest('[data-view]');
  if (viewButton) { chooseView(viewButton.dataset.view); return; }
  const row = event.target.closest('.group-row');
  if (row) { const id = row.dataset.groupId; if (window.openGroups.has(id)) window.openGroups.delete(id); else window.openGroups.add(id); renderLists(); }
});
document.addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.classList.contains('group-row')) { event.preventDefault(); event.target.click(); }
});

document.getElementById('search-input').addEventListener('input', (event) => { ui.search = event.target.value; ui.page = 1; ui.allPage = 1; document.querySelectorAll('.search-sync').forEach((input) => { input.value = ui.search; }); renderLists(); });
document.querySelectorAll('.search-sync').forEach((input) => input.addEventListener('input', (event) => { ui.search = event.target.value; document.getElementById('search-input').value = ui.search; document.querySelectorAll('.search-sync').forEach((other) => { other.value = ui.search; }); ui.page = 1; ui.allPage = 1; renderLists(); }));
document.getElementById('category-filter').addEventListener('change', (event) => { ui.category = event.target.value; document.querySelectorAll('.category-sync').forEach((select) => { select.value = ui.category; }); ui.page = 1; ui.allPage = 1; renderLists(); });
document.querySelectorAll('.category-sync').forEach((select) => select.addEventListener('change', (event) => { ui.category = event.target.value; document.getElementById('category-filter').value = ui.category; document.querySelectorAll('.category-sync').forEach((other) => { other.value = ui.category; }); ui.page = 1; ui.allPage = 1; renderLists(); }));
document.getElementById('group-filter').addEventListener('change', (event) => { ui.kind = event.target.value; document.querySelectorAll('.group-sync').forEach((select) => { select.value = ui.kind; }); ui.page = 1; ui.allPage = 1; renderLists(); });
document.querySelectorAll('.group-sync').forEach((select) => select.addEventListener('change', (event) => { ui.kind = event.target.value; document.getElementById('group-filter').value = ui.kind; document.querySelectorAll('.group-sync').forEach((other) => { other.value = ui.kind; }); ui.page = 1; ui.allPage = 1; renderLists(); }));
document.getElementById('prev-page').addEventListener('click', () => { ui.page -= 1; renderLists(); });
document.getElementById('next-page').addEventListener('click', () => { ui.page += 1; renderLists(); });
document.getElementById('all-prev-page').addEventListener('click', () => { ui.allPage -= 1; renderLists(); });
document.getElementById('all-next-page').addEventListener('click', () => { ui.allPage += 1; renderLists(); });

async function loadResults() {
  const button = document.getElementById('rerun-button');
  button.disabled = true;
  button.innerHTML = '<span class="spinner"></span> Matching…';
  try {
    const response = await fetch('/api/results', { cache: 'no-store' });
    if (!response.ok) throw new Error('The matching service could not read listings.csv.');
    state = await response.json();
    renderMetrics(); populateCategories(); renderSummary(); renderLists();
  } catch (error) {
    document.getElementById('group-list').innerHTML = `<div class="empty-state">${esc(error.message)}</div>`;
  } finally {
    button.disabled = false;
    button.innerHTML = '<span class="refresh-icon">↻</span> Re-run match';
  }
}
document.getElementById('rerun-button').addEventListener('click', loadResults);
const initialView = location.hash.replace('#', '');
if (['overview', 'groups', 'method'].includes(initialView)) chooseView(initialView);
loadResults();
