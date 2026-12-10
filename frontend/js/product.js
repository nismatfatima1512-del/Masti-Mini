(async function(){
  const s = window.MM;
  await MMStore.init('shop');
  const slug = s.getParam('slug') || s.getParam('id');
  if(!slug){ s.qs('#productWrap').innerHTML = '<div class="empty-state" style="grid-column:1/-1"><h3>Product not found</h3><p>Missing product ID.</p></div>'; return; }
  try{
    const r = await s.get(`/api/products/${encodeURIComponent(slug)}`);
    const p = r.data.product;
    document.title = `${p.name} | Masti Mini`;
    s.qs('#crumbName').textContent = p.name;
    const images = (p.images && p.images.length ? p.images : ['https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=1000&q=80&auto=format&fit=crop']);
    const mainImg = s.imgUrl(images[0]);
    const stockClass = p.stockQuantity > 5 ? 'in' : (p.stockQuantity > 0 ? 'low' : 'out');
    const stockText = p.stockQuantity > 5 ? 'In Stock' : (p.stockQuantity > 0 ? `Only ${p.stockQuantity} left` : 'Out of Stock');
    const old = p.originalPrice && p.originalPrice > p.price ? `<span class="price-old">${s.fmtPrice(p.originalPrice)}</span>` : '';
    const discount = p.originalPrice && p.originalPrice > p.price ? `<span class="stock-pill" style="background:#FEE2E2;color:#B91C1C">Save ${Math.round((1-p.price/p.originalPrice)*100)}%</span>` : '';
    s.qs('#productWrap').innerHTML = `
      <div>
        <div class="gallery-main"><img id="mainImage" src="${s.esc(mainImg)}" alt="${s.esc(p.name)}"></div>
        <div class="gallery-thumbs">${images.map((img,i)=>`<button class="${i===0?'active':''}" data-img="${s.esc(s.imgUrl(img))}"><img src="${s.esc(s.imgUrl(img))}" alt="${s.esc(p.name)} image ${i+1}"></button>`).join('')}</div>
      </div>
      <div>
        <div class="pd-category">${s.esc(p.category?.name || 'Educational Toy')}</div>
        <h1 class="pd-title">${s.esc(p.name)}</h1>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <div class="rating">${p.ratingCount > 0 ? s.renderStars(p.ratingAverage || 0) + ` <span>(${p.ratingCount} review${p.ratingCount===1?'':'s'})</span>` : '<span style="color:var(--ink-muted);font-weight:600">No reviews yet</span>'}</div>
          <span class="stock-pill ${stockClass}"><i class="fa-solid fa-circle" style="font-size:8px"></i> ${stockText}</span>
          ${discount}
        </div>
        <div class="pd-price"><span class="price">${s.fmtPrice(p.price)}</span>${old}</div>
        <p class="pd-desc">${s.esc(p.shortDescription || p.description || '')}</p>
        <ul class="pd-meta">
          <li><strong>Age Group:</strong> <span>${s.esc(p.ageGroup?.label || 'All ages')}</span></li>
          <li><strong>Category:</strong> <span>${s.esc(p.category?.name || '-')}</span></li>
          <li><strong>SKU:</strong> <span>${s.esc(p.sku || 'N/A')}</span></li>
          <li><strong>Availability:</strong> <span>${stockText}</span></li>
        </ul>
        <div style="margin:20px 0">
          <label style="font-weight:800;display:block;margin-bottom:10px">Quantity</label>
          <div class="qty-control">
            <button type="button" id="qtyMinus">-</button>
            <input type="number" id="qtyInput" value="1" min="1" max="${Math.max(1,p.stockQuantity||1)}" />
            <button type="button" id="qtyPlus">+</button>
          </div>
        </div>
        <div class="pd-actions">
          <button class="btn btn-primary" id="addToCartBtn" ${p.stockQuantity>0?'':'disabled'}><i class="fa-solid fa-cart-plus"></i> Add to Cart</button>
          <button class="btn btn-accent" id="buyNowBtn" ${p.stockQuantity>0?'':'disabled'}><i class="fa-solid fa-bolt"></i> Buy Now</button>
          <button class="btn btn-outline" id="wishBtn"><i class="fa-regular fa-heart"></i> Save to Wishlist</button>
        </div>
        <div style="margin-top:24px;padding:20px;background:#FFF9EF;border-radius:16px">
          <p style="font-weight:700;margin-bottom:8px"><i class="fa-solid fa-truck-fast" style="color:var(--primary-deep);margin-right:8px"></i>Delivery across Pakistan</p>
          <p style="color:var(--ink-soft);font-size:14px">Cash on Delivery available where courier service supports it. Shipping charges are calculated at checkout based on your city/area.</p>
        </div>
      </div>
      <div style="grid-column:1/-1;margin-top:10px">
        <div class="checkout-card">
          <h2>Product Details</h2>
          <p style="color:var(--ink-soft);line-height:1.9;white-space:pre-line">${s.esc(p.description || p.shortDescription || 'No description available.')}</p>
          ${p.learningBenefits?.length ? `<h3 style="margin-top:24px;margin-bottom:10px;font-size:20px;font-weight:800">Learning Benefits</h3><ul class="check-list">${p.learningBenefits.map(b=>`<li><i class="fa-solid fa-circle-check"></i><span>${s.esc(b)}</span></li>`).join('')}</ul>`:''}
          ${p.skillsDeveloped?.length ? `<h3 style="margin-top:24px;margin-bottom:10px;font-size:20px;font-weight:800">Skills Developed</h3><ul class="check-list">${p.skillsDeveloped.map(b=>`<li><i class="fa-solid fa-star"></i><span>${s.esc(b)}</span></li>`).join('')}</ul>`:''}
          ${p.specifications?.length ? `<h3 style="margin-top:24px;margin-bottom:10px;font-size:20px;font-weight:800">Product Specifications</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">${p.specifications.map(sp=>`<div style="background:#FFF9EF;border:1px solid #F3EBDD;border-radius:12px;padding:12px 14px"><div style="font-size:12px;font-weight:800;color:var(--ink-muted);text-transform:uppercase;letter-spacing:.04em">${s.esc(sp.key||'')}</div><div style="font-weight:700;margin-top:4px">${s.esc(sp.value||'')}</div></div>`).join('')}</div>`:''}
        </div>
        <div class="checkout-card" id="reviewsSection">
          <h2>Customer Reviews</h2>
          <div id="reviewsList"><p style="color:var(--ink-muted)">Loading reviews...</p></div>
        </div>
      </div>`;

    // gallery
    s.qsa('[data-img]').forEach(btn => btn.addEventListener('click', ()=>{
      s.qs('#mainImage').src = btn.dataset.img;
      s.qsa('[data-img]').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
    }));

    const qty = s.qs('#qtyInput');
    s.qs('#qtyMinus').addEventListener('click', ()=>{ qty.value = Math.max(1, Number(qty.value||1)-1); });
    s.qs('#qtyPlus').addEventListener('click', ()=>{ qty.value = Math.min(Number(qty.max||99), Number(qty.value||1)+1); });
    s.qs('#addToCartBtn')?.addEventListener('click', async ()=>{
      try{ await s.CartAPI.add(p._id, Number(qty.value||1)); s.toast('Added to cart!'); s.refreshCartBadge(); }
      catch(e){ s.toast(e.message||'Could not add to cart','error'); }
    });
    s.qs('#buyNowBtn')?.addEventListener('click', async ()=>{
      try{ await s.CartAPI.add(p._id, Number(qty.value||1)); s.refreshCartBadge(); window.location.href = s.basePath + 'pages/checkout.html'; }
      catch(e){ s.toast(e.message||'Could not proceed to checkout','error'); }
    });
    s.qs('#wishBtn')?.addEventListener('click', async ()=>{
      try{ await s.post('/api/wishlist', { productId: p._id }); s.toast('Saved to wishlist!'); s.refreshWishlistBadge(); }
      catch(e){ if(e.status===401){ location.href=s.basePath+'pages/login.html?next='+encodeURIComponent(location.pathname+location.search); return; } s.toast(e.message||'Could not save','error'); }
    });

    // reviews
    try{
      const rr = await s.get(`/api/reviews/product/${p._id}`);
      const revs = rr.data.items || [];
      s.qs('#reviewsList').innerHTML = revs.length ? revs.map(rv=>`
        <div style="padding:16px 0;border-bottom:1px solid #F0E4D0">
          <div class="review-stars" style="margin-bottom:8px">${s.renderStars(rv.rating)}</div>
          <div style="font-weight:800;margin-bottom:4px">${s.esc(rv.title || 'Review')}</div>
          <p style="color:var(--ink-soft);margin-bottom:6px">${s.esc(rv.comment || '')}</p>
          <div style="font-size:13px;color:var(--ink-muted)">${s.esc(rv.customerName || 'Customer')} • ${new Date(rv.createdAt).toLocaleDateString()}</div>
        </div>`).join('') : '<p style="color:var(--ink-muted)">No approved reviews yet. Be the first to review after your order is delivered.</p>';
    }catch(e){ s.qs('#reviewsList').innerHTML = '<p style="color:var(--ink-muted)">Could not load reviews.</p>'; }

    // related
    try{
      const rel = await s.get(`/api/products/${encodeURIComponent(p._id)}/related`);
      const items = rel.data.items || [];
      const grid = s.qs('#relatedGrid');
      grid.innerHTML = items.length ? items.map(MMStore.productCard).join('') : '<p style="color:var(--ink-muted)">No related products yet.</p>';
      MMStore.bindProductActions(grid);
    }catch(e){}
  }catch(e){
    s.qs('#productWrap').innerHTML = `<div class="empty-state" style="grid-column:1/-1"><i class="fa-solid fa-box-open"></i><h3>Product not found</h3><p>${s.esc(e.message||'This product may be unavailable.')}</p><a class="btn btn-primary" href="${s.basePath}pages/shop.html" style="margin-top:16px">Back to Shop</a></div>`;
  }
})();
