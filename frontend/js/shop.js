(async function(){
  const s = window.MM;
  await MMStore.init('shop');

  const state = {
    search: s.getParam('search') || '',
    categorySlug: s.getParam('categorySlug') || '',
    ageGroupSlug: s.getParam('ageGroupSlug') || '',
    collectionSlug: s.getParam('collectionSlug') || '',
    minPrice: s.getParam('minPrice') || '',
    maxPrice: s.getParam('maxPrice') || '',
    minAge: s.getParam('minAge') || '',
    maxAge: s.getParam('maxAge') || '',
    sort: s.getParam('sort') || 'featured',
    inStock: s.getParam('inStock') === 'true',
    page: parseInt(s.getParam('page') || '1', 10),
  };

  // Friendly heading when arriving from age/budget/collection pages
  const heading = document.querySelector('.page-hero h1');
  const sub = document.querySelector('.page-hero p');
  if ((state.ageGroupSlug || state.minAge || state.maxAge) && heading) { heading.textContent = 'Shop by Age'; if(sub) sub.textContent = 'Showing educational toys for the selected age group.'; }
  if ((state.minPrice || state.maxPrice) && heading && !state.ageGroupSlug && !state.minAge) { heading.textContent = 'Smart Play for Every Budget'; if(sub) sub.textContent = "Great learning experiences don't have to cost more. Showing toys in your selected budget range."; }
  if (state.collectionSlug && heading) { heading.textContent = 'Shop Collection'; if(sub) sub.textContent = 'Showing products from the selected collection.'; }

  // Load filter data
  const [catsR, agesR, pricesR] = await Promise.all([
    s.get('/api/categories?active=true').catch(()=>({data:{items:[]}})),
    s.get('/api/age-groups?active=true').catch(()=>({data:{items:[]}})),
    s.get('/api/price-ranges?active=true').catch(()=>({data:{items:[]}})),
  ]);
  const cats = catsR.data.items || [];
  const ages = agesR.data.items || [];
  const prices = pricesR.data.items || [];

  s.qs('#filterCategories').innerHTML = cats.map(c => `
    <label class="filter-option"><input type="radio" name="categorySlug" value="${s.esc(c.slug)}" ${state.categorySlug===c.slug?'checked':''}> ${s.esc(c.name)}</label>`).join('') || '<p style="color:#999;font-size:14px">No categories.</p>';
  s.qs('#filterAges').innerHTML = ages.map(a => `
    <label class="filter-option"><input type="radio" name="ageGroupSlug" value="${s.esc(a.slug)}" ${state.ageGroupSlug===a.slug?'checked':''}> ${s.esc(a.label)}</label>`).join('') || '<p style="color:#999;font-size:14px">No age groups.</p>';
  s.qs('#filterPrices').innerHTML = prices.map(p => {
    const val = `${p.min}|${p.max===null?'':p.max}`;
    const cur = `${state.minPrice}|${state.maxPrice}`;
    return `<label class="filter-option"><input type="radio" name="priceRange" value="${s.esc(val)}" ${cur===val?'checked':''}> ${s.esc(p.label)}</label>`;
  }).join('');

  s.qs('#filterSearch').value = state.search;
  s.qs('#filterInStock').checked = state.inStock;
  s.qs('#sortSelect').value = state.sort;

  function readFilters(){
    state.search = s.qs('#filterSearch').value.trim();
    state.categorySlug = (s.qs('input[name="categorySlug"]:checked')||{}).value || '';
    state.ageGroupSlug = (s.qs('input[name="ageGroupSlug"]:checked')||{}).value || '';
    const pr = (s.qs('input[name="priceRange"]:checked')||{}).value || '';
    if(pr){ const [min,max] = pr.split('|'); state.minPrice=min; state.maxPrice=max; } else { state.minPrice=''; state.maxPrice=''; }
    state.inStock = s.qs('#filterInStock').checked;
    state.sort = s.qs('#sortSelect').value;
    state.page = 1;
  }

  function syncUrl(){
    const p = new URLSearchParams();
    Object.entries(state).forEach(([k,v])=>{ if(v!=='' && v!==false && v!==null && !(k==='page'&&v===1) && !(k==='sort'&&v==='featured')) p.set(k,v); });
    const url = s.basePath + 'pages/shop.html' + (p.toString()?('?'+p.toString()):'');
    history.replaceState(null,'',url);
  }

  async function loadProducts(){
    const grid = s.qs('#productsGrid');
    grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><i class="fa-solid fa-spinner fa-spin"></i><p>Loading products...</p></div>';
    const p = new URLSearchParams();
    p.set('limit','12');
    p.set('page', String(state.page));
    if(state.search) p.set('search', state.search);
    if(state.categorySlug) p.set('categorySlug', state.categorySlug);
    if(state.ageGroupSlug) p.set('ageGroupSlug', state.ageGroupSlug);
    if(state.collectionSlug) p.set('collectionSlug', state.collectionSlug);
    if(state.minPrice) p.set('minPrice', state.minPrice);
    if(state.maxPrice) p.set('maxPrice', state.maxPrice);
    if(state.minAge) p.set('minAge', state.minAge);
    if(state.maxAge) p.set('maxAge', state.maxAge);
    if(state.inStock) p.set('inStock','true');
    if(state.sort) p.set('sort', state.sort);
    try{
      const r = await s.get('/api/products?' + p.toString());
      const items = r.data.items || [];
      const pg = r.data.pagination;
      s.qs('#resultCount').textContent = `${pg.total} product${pg.total===1?'':'s'} found`;
      if(!items.length){
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><i class="fa-solid fa-box-open"></i><h3>No products found</h3><p>Try changing your filters or search term.</p></div>';
        s.qs('#pagination').innerHTML = '';
        return;
      }
      grid.innerHTML = items.map(MMStore.productCard).join('');
      MMStore.bindProductActions(grid);
      renderPagination(pg);
    }catch(e){
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><p>${s.esc(e.message || 'Could not load products.')}</p></div>`;
    }
  }

  function renderPagination(pg){
    const wrap = s.qs('#pagination');
    if(pg.pages <= 1){ wrap.innerHTML=''; return; }
    let html = '';
    for(let i=1;i<=pg.pages;i++){
      html += `<button class="page-btn ${i===pg.page?'active':''}" data-page="${i}">${i}</button>`;
    }
    wrap.innerHTML = html;
    wrap.querySelectorAll('[data-page]').forEach(btn => btn.addEventListener('click', ()=>{ state.page = Number(btn.dataset.page); syncUrl(); loadProducts(); window.scrollTo({top:300,behavior:'smooth'}); }));
  }

  s.qs('#applyFilters').addEventListener('click', ()=>{ readFilters(); syncUrl(); loadProducts(); });
  s.qs('#sortSelect').addEventListener('change', ()=>{ state.sort = s.qs('#sortSelect').value; state.page=1; syncUrl(); loadProducts(); });
  s.qs('#clearFilters').addEventListener('click', ()=>{
    state.search=''; state.categorySlug=''; state.ageGroupSlug=''; state.collectionSlug=''; state.minPrice=''; state.maxPrice=''; state.minAge=''; state.maxAge=''; state.inStock=false; state.sort='featured'; state.page=1;
    s.qs('#filterSearch').value='';
    s.qsa('input[name="categorySlug"],input[name="ageGroupSlug"],input[name="priceRange"]').forEach(i=>i.checked=false);
    s.qs('#filterInStock').checked=false;
    s.qs('#sortSelect').value='featured';
    syncUrl(); loadProducts();
  });
  s.qs('#filterSearch').addEventListener('keydown', (e)=>{ if(e.key==='Enter'){ e.preventDefault(); readFilters(); syncUrl(); loadProducts(); } });

  await loadProducts();
})();
