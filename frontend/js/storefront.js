/* Shared storefront shell */
const MMStore = (() => {
  const s = window.MM;
  let settings = null;
  let categories = [];

  async function loadSettings(){
    try { const r = await s.get('/api/settings/public'); settings = r.data.settings; return settings; }
    catch(e){ settings = { brandName:'Masti Mini', tagline:'Play • Learn • Grow', announcementBar:'Educational toys for curious little minds — delivered across Pakistan.' }; return settings; }
  }
  async function loadCategories(){
    try { const r = await s.get('/api/categories?active=true'); categories = r.data.items || []; return categories; }
    catch(e){ categories = []; return categories; }
  }

  function brandMark(){
    return `<svg class="brand-mark" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><linearGradient id="mmg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FCD34D"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient></defs>
      <circle cx="32" cy="32" r="30" fill="url(#mmg1)"/>
      <circle cx="32" cy="32" r="30" stroke="#D97706" stroke-width="2"/>
      <path d="M18 38l4-14 10 8 10-8 4 14" fill="#FFF7D6" stroke="#B45309" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="18" cy="24" r="3" fill="#EF4444"/><circle cx="32" cy="18" r="3" fill="#3B82F6"/><circle cx="46" cy="24" r="3" fill="#10B981"/>
      <path d="M20 40h24" stroke="#B45309" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M26 31c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="#D97706" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="29.5" cy="33" r="1.2" fill="#7C2D12"/><circle cx="34.5" cy="33" r="1.2" fill="#7C2D12"/>
      <path d="M30 36c1.2 1.2 2.8 1.2 4 0" stroke="#7C2D12" stroke-width="1.2" stroke-linecap="round"/>
    </svg>`;
  }
  function brandLogoHTML(){
    const src = MM.basePath + 'assets/video/Creating_3D_animated_logo_6e8d33e5.mp4';
    return `<span class="brand-video-wrap" aria-label="Masti Mini home">
      <video class="brand-video" autoplay muted loop playsinline preload="metadata">
        <source src="${src}" type="video/mp4">
      </video>
    </span>`;
  }

  function headerHTML(active=''){
    const nav = [
      ['home','Home', MM.basePath + 'index.html'],
      ['shop','Shop', MM.basePath + 'pages/shop.html'],
      ['categories','Educational Categories', MM.basePath + 'pages/categories.html'],
      ['age','Shop by Age', MM.basePath + 'pages/shop-by-age.html'],
      ['about','About Us', MM.basePath + 'pages/about.html'],
      ['contact','Contact', MM.basePath + 'pages/contact.html'],
    ];
    const annItems = [
      {icon:'fa-truck-fast', text:'FREE DELIVERY ABOVE RS. 4,000'},
      {icon:'fa-crown', text:"PAKISTAN'S NO. 1 TOY STORE"},
      {icon:'fa-hand-holding-dollar', text:'CASH ON DELIVERY (COD) AVAILABLE'},
      {icon:'fa-shapes', text:'WIDE RANGE OF TOYS FOR ALL AGES'}
    ];
    const annColors = ['ann-seg-blue','ann-seg-gold','ann-seg-pink'];
    // Build one complete group: 4 messages repeated 3 times (12 segments) so the
    // alternating blue/gold/pink sequence never places same colors adjacent,
    // including the join point between duplicated groups (ends pink, next starts blue).
    const groupSegments = [];
    for (let i = 0; i < 12; i++) {
      const msg = annItems[i % annItems.length];
      groupSegments.push({ ...msg, cls: annColors[i % annColors.length] });
    }
    const annGroup = (hidden) => `<div class="ann-group"${hidden ? ' aria-hidden="true"' : ''}>${groupSegments.map(m=>`<span class="ann-seg ${m.cls}"><i class="fa-solid ${m.icon}" aria-hidden="true"></i><span class="ann-text">${s.esc(m.text)}</span></span>`).join('')}</div>`;
    return `
    <div class="announcement" aria-label="Store promotions">
      <div class="ann-marquee">
        <div class="ann-track">
          ${annGroup(false)}
          ${annGroup(true)}
        </div>
      </div>
    </div>
    <header class="site-header">
      <div class="header-main">
        <div class="container header-main-inner">
          <div class="header-left">
            <div class="header-actions">
              <a class="header-action header-action-account" href="${MM.basePath}pages/account.html" aria-label="Account">
                <span class="icon"><i class="fa-regular fa-user"></i></span><span class="label">Account</span>
              </a>
              <a class="header-action header-action-wishlist" href="${MM.basePath}pages/wishlist.html" aria-label="Wishlist">
                <span class="icon"><i class="fa-regular fa-heart"></i><span class="badge-count" data-wish-count style="display:none">0</span></span><span class="label">Wishlist</span>
              </a>
              <a class="header-action header-action-cart" href="${MM.basePath}pages/cart.html" aria-label="Cart">
                <span class="icon"><i class="fa-solid fa-cart-shopping"></i><span class="badge-count" data-cart-count style="display:none">0</span></span><span class="label">Cart</span>
              </a>
            </div>
          </div>
          <div class="header-center">
            <a class="brand brand-home" href="${MM.basePath}index.html" aria-label="Masti Mini home">
              ${brandLogoHTML()}
            </a>
          </div>
          <div class="header-right">
            <form class="search-bar header-search" action="${MM.basePath}pages/shop.html" method="get" role="search">
              <input type="search" name="search" placeholder="Search for toys..." aria-label="Search products" />
              <button type="submit" aria-label="Search"><i class="fa-solid fa-magnifying-glass"></i></button>
            </form>
            <button class="mobile-toggle" id="mobileToggle" aria-label="Open menu" aria-expanded="false"><i class="fa-solid fa-bars"></i></button>
          </div>
        </div>
      </div>
      <nav class="main-nav" aria-label="Primary navigation">
        <div class="container">
          <ul class="nav-list">
            ${nav.map(([k,label,href])=>`<li><a href="${href}" class="${active===k?'active':''}">${label}</a></li>`).join('')}
            <li class="nav-cta-wrap"><a class="nav-cta" href="${MM.basePath}pages/shop.html"><i class="fa-solid fa-bag-shopping"></i> Shop Now</a></li>
          </ul>
        </div>
      </nav>
      <div class="mobile-menu" id="mobileMenu">
        <form class="search-bar" action="${MM.basePath}pages/shop.html" method="get" role="search">
          <input type="search" name="search" placeholder="Search for toys..." aria-label="Search products" />
          <button type="submit" aria-label="Search"><i class="fa-solid fa-magnifying-glass"></i></button>
        </form>
        <nav class="mobile-nav" aria-label="Mobile navigation">
          ${nav.map(([k,label,href])=>`<a href="${href}">${label}</a>`).join('')}
          <a href="${MM.basePath}pages/wishlist.html">Wishlist</a>
          <a href="${MM.basePath}pages/cart.html">Cart</a>
          <a href="${MM.basePath}pages/account.html">Account / Login</a>
        </nav>
      </div>
    </header>`;
  }

  function footerHTML(){
    const name = s.esc(settings?.brandName || 'Masti Mini');
    const tag = s.esc(settings?.tagline || 'Play • Learn • Grow');
    const about = s.esc(settings?.footerAbout || 'Masti Mini brings joyful educational toys that help children play, learn, and grow with confidence.');
    const phone = s.esc(settings?.contactPhone || '+92 300 0000000');
    const email = s.esc(settings?.contactEmail || 'hello@mastimini.com');
    const addr = s.esc(settings?.address || 'Pakistan');
    return `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <a class="brand footer-brand-link" href="${MM.basePath}index.html" aria-label="Masti Mini home">
              ${brandMark()}<div class="brand-text"><span class="brand-name">Masti <span>Mini</span></span><span class="brand-tagline">${tag}</span></div>
            </a>
            <p class="footer-about">${about}</p>
            <div class="footer-social">
              <a href="${s.esc(settings?.socialLinks?.facebook||'#')}" aria-label="Facebook"><i class="fa-brands fa-facebook-f"></i></a>
              <a href="${s.esc(settings?.socialLinks?.instagram||'#')}" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a>
              <a href="${s.esc(settings?.socialLinks?.youtube||'#')}" aria-label="YouTube"><i class="fa-brands fa-youtube"></i></a>
              <a href="${s.esc(settings?.socialLinks?.tiktok||'#')}" aria-label="TikTok"><i class="fa-brands fa-tiktok"></i></a>
            </div>
          </div>
          <div class="footer-col">
            <h4>Quick Links</h4>
            <ul class="footer-links">
              <li><a href="${MM.basePath}index.html">Home</a></li>
              <li><a href="${MM.basePath}pages/shop.html">Shop All Toys</a></li>
              <li><a href="${MM.basePath}pages/shop-by-age.html">Shop by Age</a></li>
              <li><a href="${MM.basePath}pages/shop-by-budget.html">Smart Play for Every Budget</a></li>
              <li><a href="${MM.basePath}pages/about.html">About Us</a></li>
              <li><a href="${MM.basePath}pages/contact.html">Contact Us</a></li>
              <li><a href="${MM.basePath}pages/track-order.html">Track Order</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Customer Care</h4>
            <ul class="footer-links">
              <li><a href="${MM.basePath}pages/account.html">My Account</a></li>
              <li><a href="${MM.basePath}pages/orders.html">My Orders</a></li>
              <li><a href="${MM.basePath}pages/wishlist.html">Wishlist</a></li>
              <li><a href="${MM.basePath}pages/shipping-policy.html">Shipping & Delivery</a></li>
              <li><a href="${MM.basePath}pages/return-policy.html">Return & Refund</a></li>
              <li><a href="${MM.basePath}pages/privacy-policy.html">Privacy Policy</a></li>
              <li><a href="${MM.basePath}pages/terms.html">Terms & Conditions</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Contact Us</h4>
            <ul class="footer-contact">
              <li><i class="fa-solid fa-location-dot"></i><span>${addr}</span></li>
              <li><i class="fa-solid fa-phone"></i><span>${phone}</span></li>
              <li><i class="fa-solid fa-envelope"></i><span>${email}</span></li>
              <li><i class="fa-solid fa-clock"></i><span>${s.esc(settings?.businessHours || 'Mon – Sat: 10:00 AM – 7:00 PM')}</span></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <p>© <span data-year></span> ${name}. All rights reserved.</p>
          <div class="payment-marks"><span>Cash on Delivery</span><span>Online Payment</span><span>Secure Checkout</span></div>
        </div>
      </div>
    </footer>`;
  }

  function mountShell(active=''){
    const headerMount = document.getElementById('siteHeader');
    const footerMount = document.getElementById('siteFooter');
    if(headerMount) headerMount.innerHTML = headerHTML(active);
    if(footerMount) footerMount.innerHTML = footerHTML();
    s.setYear();
    const toggle = document.getElementById('mobileToggle');
    const menu = document.getElementById('mobileMenu');
    if(toggle && menu){
      toggle.addEventListener('click', ()=>{
        const open = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true':'false');
        toggle.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
      });
    }
    // prefill search
    const q = s.getParam('search');
    if(q) s.qsa('input[name="search"]').forEach(i => i.value = q);
  }

  function productCard(p){
    const img = s.imgUrl((p.images && p.images[0]) || p.image);
    const price = s.fmtPrice(p.price);
    const old = p.originalPrice && p.originalPrice > p.price ? `<span class="price-old">${s.fmtPrice(p.originalPrice)}</span>` : '';
    const badge = p.originalPrice && p.originalPrice > p.price ? `<span class="product-badge sale">Save ${Math.round((1-p.price/p.originalPrice)*100)}%</span>` : (p.isBestSeller ? `<span class="product-badge">Best Seller</span>` : (p.isFeatured?`<span class="product-badge new">Featured</span>`:''));
    const rating = p.ratingCount > 0 ? `<div class="rating">${s.renderStars(p.ratingAverage)} <span>(${p.ratingCount})</span></div>` : `<div class="rating" style="color:var(--ink-muted);font-size:13px"><span>No reviews yet</span></div>`;
    const stock = p.stockQuantity > 0 ? '' : '<div style="font-size:13px;color:#B91C1C;font-weight:700;margin-top:4px">Out of stock</div>';
    const detailHref = `${MM.basePath}pages/product.html?slug=${encodeURIComponent(p.slug || p._id)}`;
    return `
    <article class="product-card">
      <div class="product-media">
        <a href="${detailHref}">
          <img src="${s.esc(img)}" alt="${s.esc(p.name)}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=800&q=80&auto=format&fit=crop'">
        </a>
        ${badge}
        <button class="wish-btn" data-wish-id="${s.esc(p._id)}" aria-label="Save to wishlist"><i class="fa-regular fa-heart"></i></button>
        <a class="product-hover" href="${detailHref}" aria-label="View details for ${s.esc(p.name)}"><span class="btn btn-primary btn-sm view-details-btn"><i class="fa-regular fa-eye"></i> View Details</span></a>
      </div>
      <div class="product-body">
        <div class="product-category">${s.esc(p.category?.name || 'Educational Toy')}</div>
        <h3 class="product-title"><a href="${detailHref}">${s.esc(p.name)}</a></h3>
        <div class="product-meta">${rating}</div>
        <div class="price-row"><span class="price">${price}</span>${old}</div>
        ${stock}
        <div class="product-actions">
          <button class="btn btn-primary btn-sm" data-add-cart="${s.esc(p._id)}" ${p.stockQuantity>0?'':'disabled'}><i class="fa-solid fa-cart-plus"></i> ${p.stockQuantity>0?'Add to Cart':'Out of Stock'}</button>
          <a class="icon-btn" href="${detailHref}" aria-label="View details"><i class="fa-regular fa-eye"></i></a>
        </div>
      </div>
    </article>`;
  }

  async function bindProductActions(root=document){
    root.querySelectorAll('[data-add-cart]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-add-cart');
        btn.disabled = true;
        try { await s.CartAPI.add(id, 1); s.toast('Added to cart!'); s.refreshCartBadge(); }
        catch(e){ s.toast(e.message || 'Could not add to cart', 'error'); }
        finally{ btn.disabled = false; }
      });
    });
    root.querySelectorAll('[data-wish-id]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-wish-id');
        try { await s.post('/api/wishlist', { productId: id }); btn.classList.add('active'); btn.innerHTML = '<i class="fa-solid fa-heart"></i>'; s.toast('Saved to wishlist!'); s.refreshWishlistBadge(); }
        catch(e){ if(e.status===401) { location.href=MM.basePath+'pages/login.html?next='+encodeURIComponent(location.pathname+location.search); return; } s.toast(e.message || 'Could not save', 'error'); }
      });
    });
  }

  async function init(active=''){
    await loadSettings();
    mountShell(active);
    s.refreshCartBadge();
    s.refreshWishlistBadge();
  }

  return { init, loadSettings, loadCategories, productCard, bindProductActions, getSettings: ()=>settings, brandMark };
})();
window.MMStore = MMStore;
