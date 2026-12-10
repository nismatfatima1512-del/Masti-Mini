(async function(){
  const s = window.MM;
  await MMStore.init('home');

  // Story strip (dynamic; hide completely when empty)
  async function loadStoryStrip(){
    const section = s.qs('#storyStripSection');
    const strip = s.qs('#storyStrip');
    if(!section || !strip) return;
    let items = [];
    try {
      const [catR, colR] = await Promise.all([
        s.get('/api/categories?active=true').catch(()=>({data:{items:[]}})),
        s.get('/api/collections?active=true').catch(()=>({data:{items:[]}})),
      ]);
      const cats = (catR.data.items||[]).filter(c => c && c.isActive !== false && c.showOnHome !== false && (c.image || c.name)).map(c => ({
        title: c.name,
        image: c.image || '',
        href: s.basePath + 'pages/shop.html?categorySlug=' + encodeURIComponent(c.slug || ''),
        sort: Number(c.sortOrder||0),
      }));
      const cols = (colR.data.items||[]).filter(c => c && c.isActive !== false && c.showOnHome !== false && (c.image || c.name)).map(c => ({
        title: c.name,
        image: c.image || '',
        href: s.basePath + 'pages/shop.html?collectionSlug=' + encodeURIComponent(c.slug || ''),
        sort: Number(c.sortOrder||0),
      }));
      // Collections first (admin-curated stories), then categories; dedupe by title+href
      const seen = new Set();
      items = [...cols, ...cats].filter(it => {
        const k = (it.title||'').toLowerCase()+'|'+it.href;
        if(!it.title || seen.has(k)) return false; seen.add(k); return true;
      });
    } catch(e) { items = []; }
    if(!items.length){ section.style.display='none'; return; }
    section.style.display='';
    strip.innerHTML = items.map(it => `
      <a class="story-item" href="${it.href}" aria-label="${s.esc(it.title)}">
        <div class="story-ring"><div class="story-thumb">${it.image ? `<img src="${s.imgUrl(it.image)}" alt="${s.esc(it.title)}" loading="lazy">` : `<div class="story-fallback"><i class="fa-solid fa-shapes"></i></div>`}</div></div>
        <span class="story-title">${s.esc(it.title)}</span>
      </a>`).join('');
    setupStoryNav();
  }

  function setupStoryNav(){
    const strip = s.qs('#storyStrip');
    const prev = s.qs('#storyPrev');
    const next = s.qs('#storyNext');
    if(!strip||!prev||!next) return;
    const update = () => {
      const max = strip.scrollWidth - strip.clientWidth - 6;
      const canScroll = max > 10;
      prev.classList.toggle('visible', canScroll);
      next.classList.toggle('visible', canScroll);
      prev.disabled = strip.scrollLeft <= 6;
      next.disabled = strip.scrollLeft >= max;
    };
    prev.onclick = () => strip.scrollBy({left: -Math.max(240, strip.clientWidth*0.7), behavior:'smooth'});
    next.onclick = () => strip.scrollBy({left: Math.max(240, strip.clientWidth*0.7), behavior:'smooth'});
    strip.addEventListener('scroll', update, {passive:true});
    window.addEventListener('resize', update);
    setTimeout(update, 60);
  }

  // Promo banner (admin-managed; hidden when none)
  async function loadPromoBanner(){
    const section = s.qs('#promoBannerSection');
    if(!section) return;
    try {
      const r = await s.get('/api/banners?active=true&placement=promo');
      const items = (r.data.items||[]).filter(b => b && b.isActive !== false && b.image);
      if(!items.length){ section.style.display='none'; return; }
      const b = items.sort((a,b)=>(a.sortOrder||0)-(b.sortOrder||0))[0];
      const link = s.qs('#promoBannerLink');
      const img = s.qs('#promoBannerImage');
      const title = s.qs('#promoBannerTitle');
      const text = s.qs('#promoBannerText');
      const btn = s.qs('#promoBannerBtn');
      img.src = s.imgUrl(b.image);
      img.alt = s.esc(b.title || 'Masti Mini promotion');
      title.textContent = b.title || '';
      text.textContent = b.subtitle || '';
      btn.textContent = b.buttonText || 'Shop Now';
      const href = s.pageUrl(b.buttonLink) || (s.basePath + 'pages/shop.html');
      link.href = href;
      link.classList.toggle('has-content', !!(b.title || b.subtitle || b.buttonText));
      s.qs('#promoBannerOverlay').style.display = (b.title || b.subtitle || b.buttonText) ? '' : 'none';
      section.style.display='';
    } catch(e){ section.style.display='none'; }
  }

  loadStoryStrip();
  loadPromoBanner();

  // Hero from CMS (banner first, then homepage hero section)
  try {
    const r = await s.get('/api/homepage');
    const items = r.data.items || [];
    const byKey = Object.fromEntries(items.map(x=>[x.key,x]));
    let hero = byKey.hero;
    try {
      const br = await s.get('/api/banners?active=true&placement=hero');
      const banners = (br.data.items || []).filter(b => b.isActive !== false);
      if (banners.length) {
        const b = banners.sort((a,b)=>(a.sortOrder||0)-(b.sortOrder||0))[0];
        hero = { ...(hero||{}), title: b.title || hero?.title, subtitle: b.subtitle || hero?.subtitle, body: b.subtitle || hero?.body, image: b.image || hero?.image, buttonText: b.buttonText || hero?.buttonText, buttonLink: b.buttonLink || hero?.buttonLink, secondaryButtonText: b.secondaryButtonText || hero?.secondaryButtonText, secondaryButtonLink: b.secondaryButtonLink || hero?.secondaryButtonLink, isActive: b.isActive };
      }
    } catch(e) { /* fallback to homepage section */ }
    if(hero){
      if(hero.isActive === false) { const hs=s.qs('#heroSection'); if(hs) hs.style.display='none'; }
      const defaultHeroTitle = 'Shop the Best Toys for Kids & Babies';
      const defaultHeroSub = 'Smart Choices, Happy Kids!';
      const titleText = (hero.title && !/Little Toys,\s*Big Smiles/i.test(hero.title)) ? hero.title : defaultHeroTitle;
      const subText = (hero.subtitle && !/Fun toys for curious kids/i.test(hero.subtitle)) ? hero.subtitle : defaultHeroSub;
      s.qs('#heroTitle').innerHTML = '<span class="hero-title-main">' + s.esc(titleText) + '</span><span class="hl">' + s.esc(subText) + '</span>';
      const defaultBody = 'Discover fun, educational and safe toys designed to spark imagination, build skills and bring joy!';
      const bodyText = (hero.body && !/Welcome to Masti Mini/i.test(hero.body)) ? hero.body : ((hero.subtitle && hero.subtitle !== subText && !/Fun toys for curious kids/i.test(hero.subtitle)) ? hero.subtitle : defaultBody);
      s.qs('#heroText').textContent = bodyText;
      const img = s.qs('#heroImage');
      if (hero.image && !/brand-banner-reference|masti-mini-banner/i.test(hero.image)) img.src = s.imgUrl(hero.image);
      else img.src = s.basePath + 'assets/images/Playing Kids.png';
      img.alt = 'Children playing with colorful educational toys';
      const b1 = s.qs('#heroBtn1');
      b1.innerHTML = '<i class="fa-solid fa-bag-shopping"></i> ' + s.esc(hero.buttonText || 'SHOP NOW') + ' <i class="fa-solid fa-arrow-right hero-btn-arrow" aria-hidden="true"></i>';
      b1.href = s.pageUrl(hero.buttonLink) || (s.basePath + 'pages/shop.html');
      const b2 = s.qs('#heroBtn2');
      b2.innerHTML = '<i class="fa-solid fa-child-reaching"></i> ' + s.esc(hero.secondaryButtonText || 'SHOP BY AGE');
      b2.href = s.pageUrl(hero.secondaryButtonLink) || (s.basePath + 'pages/shop-by-age.html');
    }
    const ageSection = byKey.shop_by_age;
    const featuredSection = byKey.featured_products;
    const priceSection = byKey.shop_by_price;
    const reviewsSection = byKey.customer_reviews;
    const whySection = byKey.why_shop;
    if (ageSection) { if(ageSection.title) s.qs('#ageSectionTitle').innerHTML = s.esc(ageSection.title); if(ageSection.subtitle || ageSection.body) s.qs('#ageSectionSub').textContent = ageSection.subtitle || ageSection.body; if(ageSection.isActive===false) s.qs('#shopByAge').style.display='none'; }
    if (featuredSection) { if(featuredSection.title) s.qs('#featuredSectionTitle').innerHTML = s.esc(featuredSection.title); if(featuredSection.subtitle || featuredSection.body) s.qs('#featuredSectionSub').textContent = featuredSection.subtitle || featuredSection.body; if(featuredSection.isActive===false) s.qs('#featuredSection').style.display='none'; }
    if (priceSection) { if(priceSection.title) s.qs('#priceSectionTitle').innerHTML = s.esc(priceSection.title); if(priceSection.subtitle || priceSection.body) s.qs('#priceSectionSub').textContent = priceSection.subtitle || priceSection.body; if(priceSection.isActive===false) s.qs('#shopByPrice').style.display='none'; }
    if (reviewsSection) { if(reviewsSection.title) s.qs('#reviewsSectionTitle').innerHTML = s.esc(reviewsSection.title); if(reviewsSection.subtitle || reviewsSection.body) s.qs('#reviewsSectionSub').textContent = reviewsSection.subtitle || reviewsSection.body; if(reviewsSection.isActive===false) s.qs('#reviewsSection').style.display='none'; }
    if (whySection) { if(whySection.title) s.qs('#whySectionTitle').innerHTML = s.esc(whySection.title); if(whySection.subtitle || whySection.body) s.qs('#whySectionSub').textContent = whySection.subtitle || whySection.body; if(whySection.isActive===false) s.qs('#whySection').style.display='none'; }
    const about = byKey.about;
    if(about && s.qs('#aboutTitle')){
      if(about.title) s.qs('#aboutTitle').innerHTML = s.esc(about.title).replace(/Grow Tomorrow/i,'<span class="hl">Grow Tomorrow</span>');
      if(about.body && s.qs('#aboutText')) s.qs('#aboutText').textContent = about.body;
      if(about.image && s.qs('#aboutImage')) s.qs('#aboutImage').src = s.imgUrl(about.image);
    }
    const why = byKey.why_choose;
    if(why && Array.isArray(why.items) && why.items.length){
      renderWhy(why.items);
    } else {
      renderWhy(defaultWhy());
    }
  } catch(e){
    renderWhy(defaultWhy());
  }

  // Age groups (fixed 5 categories, real DB filtering, premium design)
  {
    let dbGroups = [];
    try { const r = await s.get('/api/age-groups?active=true'); dbGroups = (r.data.items || []); } catch(e) { /* fixed categories still render */ }
    const categories = [
      { label:'0?1 Years', minAge:0, maxAge:1, bg:'linear-gradient(180deg,#8EDFE2 0%, #58C2C9 100%)', accent:'#58C2C9', labelText:'Baby Toys', desc:'Little Discoveries', image:'./assets/images/0-1 years.png' },
      { label:'1?3 Years', minAge:1, maxAge:3, bg:'linear-gradient(180deg,#F6D469 0%, #E8B63A 100%)', accent:'#E8B63A', labelText:'Toddler Toys', desc:'Play & Explore', image:'./assets/images/1-3 years.png' },
      { label:'3?5 Years', minAge:3, maxAge:5, bg:'linear-gradient(180deg,#FFBE7A 0%, #F08A52 100%)', accent:'#F08A52', labelText:'Preschool Toys', desc:'Learn & Grow', image:'./assets/images/3-5 years.png' },
      { label:'5?7 Years', minAge:5, maxAge:7, bg:'linear-gradient(180deg,#F2A9BE 0%, #E07A97 100%)', accent:'#E07A97', labelText:'Creative Toys', desc:'Create & Imagine', image:'./assets/images/5-7 years.png' },
      { label:'7+ Years',  minAge:7, maxAge:99, bg:'linear-gradient(180deg,#6FA7E8 0%, #3E6FB8 100%)', accent:'#3E6FB8', labelText:'Big Kids Toys', desc:'Explore More', image:'./assets/images/7+ years.png' },
    ];
    s.qs('#ageGrid').innerHTML = categories.map((c) => {
      const match = dbGroups.find(g => Number(g.minAge)===c.minAge && (Number(g.maxAge)===c.maxAge || (c.maxAge===99 && Number(g.maxAge)>=7))) || dbGroups.find(g => (g.label||'').replace(/s/g,'')===c.label.replace(/s/g,''));
      const href = match?.slug
        ? s.basePath + 'pages/shop.html?ageGroupSlug=' + encodeURIComponent(match.slug)
        : s.basePath + 'pages/shop.html?minAge=' + c.minAge + '&maxAge=' + c.maxAge;
      const imgSrc = c.image; // local supplied asset
      return `
      <a class="age-card-premium" href="${href}" style="--age-bg:${c.bg};--age-accent:${c.accent}" aria-label="Shop toys for ${s.esc(c.label)}">
        <div class="age-visual">
          <div class="age-circle-bg"></div>
          <img class="age-figure" src="${imgSrc}" alt="${s.esc(c.label)} toys" loading="lazy" />
          <div class="age-range-text"><span class="years">${s.esc(c.label.replace(' Years',''))}</span><span class="years-label">YEARS</span></div>
        </div>
        <div class="age-name-pill">${s.esc(c.labelText)}</div>
        <p class="age-desc"><span class="age-stars" aria-hidden="true">? ?</span>${s.esc(c.desc)}</p>
      </a>`;
    }).join('');
  }

  // Featured products
  try {
    const r = await s.get('/api/products?featured=true&limit=8');
    const items = r.data.items || [];
    const grid = s.qs('#featuredGrid');
    if(!items.length){ grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><i class="fa-solid fa-box-open"></i><h3>No featured products yet</h3><p>Products marked as featured in the admin dashboard will appear here.</p><a class="btn btn-primary" href="'+s.basePath+'pages/shop.html" style="margin-top:14px">Browse All Toys</a></div>'; }
    else { grid.innerHTML = items.map(MMStore.productCard).join(''); MMStore.bindProductActions(grid); }
  } catch(e){ s.qs('#featuredGrid').innerHTML = '<div class="empty-state" style="grid-column:1/-1"><p>Unable to load products. Please make sure the server is running.</p></div>'; }

  // Shop by Price (fixed 4 budget categories, real DB filtering)
  try {
    const budgets = [
      { label:'Under Rs. 1,000', min:null, max:999, color:'#4CAF7A', icon:'fa-gift', desc:'Small surprises, big smiles. Affordable toys to start the fun.' },
      { label:'Rs. 1,000 - Rs. 2,500', min:1000, max:2500, color:'#3D7DD9', icon:'fa-puzzle-piece', desc:'Smart picks with great value for everyday learning and play.' },
      { label:'Rs. 2,500 - Rs. 5,000', min:2501, max:5000, color:'#E8A93A', icon:'fa-star', desc:'Popular choices packed with creativity, quality, and excitement.' },
      { label:'Rs. 5,000+', min:5001, max:null, color:'#E86A5A', icon:'fa-crown', desc:'Premium educational toys for extra-special learning adventures.' },
    ];
    s.qs('#priceGrid').innerHTML = budgets.map((b) => {
      const params = new URLSearchParams();
      if (b.min !== null) params.set('minPrice', String(b.min));
      if (b.max !== null) params.set('maxPrice', String(b.max));
      return `
      <a class="price-card price-card-v2 budget-card" href="${s.basePath}pages/shop.html?${params.toString()}" style="--pc:${s.esc(b.color)}">
        <div class="budget-icon"><i class="fa-solid ${b.icon}"></i></div>
        <div class="label">Budget Range</div>
        <div class="amount">${s.esc(b.label)}</div>
        <p class="budget-desc">${s.esc(b.desc)}</p>
        <span class="shop budget-cta">Explore Toys <i class="fa-solid fa-arrow-right"></i></span>
      </a>`;
    }).join('');
  } catch(e){
    s.qs('#priceGrid').innerHTML = '<div class="empty-state" style="grid-column:1/-1">Unable to load budget ranges.</div>';
  }

  // Reviews (real only - never fabricate)
  try {
    const r = await s.get('/api/reviews/featured');
    const items = (r.data.items || []).filter(rv => rv && (rv.comment || rv.text) && (rv.status ? rv.status === 'approved' : true));
    if(items.length){
      s.qs('#reviewGrid').innerHTML = items.slice(0,4).map(rv => reviewCard(rv)).join('');
    } else {
      s.qs('#reviewGrid').innerHTML = '<div class="empty-state" style="grid-column:1/-1"><i class="fa-regular fa-message"></i><h3>No reviews yet</h3><p>Be the first to share your experience!</p></div>';
    }
  } catch(e){
    s.qs('#reviewGrid').innerHTML = '<div class="empty-state" style="grid-column:1/-1"><i class="fa-regular fa-message"></i><h3>No reviews yet</h3><p>Be the first to share your experience!</p></div>';
  }

function renderWhy(items){
  const icons = {
    'Fast Delivery': '🚚',
    'Cash on Delivery': '💳',
    'Safe Products': '🛡️',
    'Happy Customers': '😊',
    'Easy Returns': '🎁'
  };

  s.qs('#whyGrid').innerHTML = items.slice(0,5).map((it) => `
    <div class="why-card why-card-v2">
      <div class="why-icon">
        <span class="why-emoji">${icons[it.title] || '⭐'}</span>
      </div>
      <h3>${s.esc(it.title)}</h3>
      <p>${s.esc(it.text || '')}</p>
    </div>
  `).join('');
}

  function defaultWhy(){
    return [
      { icon:'fa-truck-fast', title:'Fast Delivery', text:'Delivery across Pakistan in a few days.' },
      { icon:'fa-wallet', title:'Cash on Delivery', text:'Shop conveniently and pay when your order arrives.' },
      { icon:'fa-shield-heart', title:'Safe Products', text:'Thoughtfully selected toys for playful learning.' },
      { icon:'fa-face-smile', title:'Happy Customers', text:'Making playtime more joyful for families.' },
      { icon:'fa-rotate-left', title:'Easy Returns', text:'Simple and convenient return assistance.' },
    ];
  }
  function reviewCard(rv){
    const name = rv.customerName || rv.name || 'Happy Customer';
    const initial = name.charAt(0).toUpperCase();
    const text = rv.comment || rv.text || '';
    return `<div class="review-card">
      <div class="review-stars">${s.renderStars(rv.rating || 5)}</div>
      <p>“${s.esc(text)}”</p>
      <div class="reviewer"><div class="reviewer-avatar">${s.esc(initial)}</div><div><h4>${s.esc(name)}</h4><span>${s.esc(rv.title || 'Verified Customer')}</span></div></div>
    </div>`;
  }

})();
