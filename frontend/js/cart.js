(async function(){
  const s = window.MM;
  await MMStore.init();
  async function load(){
    const body = s.qs('#cartBody');
    try{
      const r = await s.CartAPI.get();
      const cart = r.data.cart;
      if(!cart.items.length){
        body.innerHTML = `<tr><td colspan="5"><div class="empty-state"><i class="fa-solid fa-cart-shopping"></i><h3>Your cart is empty</h3><p>Add some educational toys to get started.</p><a class="btn btn-primary" href="${s.basePath}pages/shop.html" style="margin-top:16px">Shop Toys</a></div></td></tr>`;
        s.qs('#subtotal').textContent = s.fmtPrice(0); s.qs('#total').textContent = s.fmtPrice(0); return;
      }
      body.innerHTML = cart.items.map(it => `
        <tr>
          <td>
            <div class="cart-item">
              <img src="${s.esc(s.imgUrl(it.image))}" alt="${s.esc(it.name)}">
              <div>
                <h4><a href="${s.basePath}pages/product.html?slug=${encodeURIComponent(it.slug||it.productId)}">${s.esc(it.name)}</a></h4>
                <p>${it.stockQuantity < it.quantity ? '<span style="color:#B91C1C">Stock changed</span>' : (it.stockQuantity <= 5 ? `Only ${it.stockQuantity} left` : 'In stock')}</p>
              </div>
            </div>
          </td>
          <td><strong>${s.fmtPrice(it.price)}</strong></td>
          <td>
            <div class="qty-control" style="transform:scale(.92);transform-origin:left center">
              <button type="button" data-dec="${s.esc(it.productId)}">-</button>
              <input type="number" value="${it.quantity}" min="1" data-qty="${s.esc(it.productId)}">
              <button type="button" data-inc="${s.esc(it.productId)}">+</button>
            </div>
          </td>
          <td><strong>${s.fmtPrice(it.lineTotal)}</strong></td>
          <td><button class="remove-btn" data-remove="${s.esc(it.productId)}"><i class="fa-solid fa-trash"></i> Remove</button></td>
        </tr>`).join('');
      s.qs('#subtotal').textContent = s.fmtPrice(cart.subtotal);
      s.qs('#total').textContent = s.fmtPrice(cart.subtotal);
      bind(cart);
      s.refreshCartBadge();
    }catch(e){ body.innerHTML = `<tr><td colspan="5" class="empty-state">${s.esc(e.message)}</td></tr>`; }
  }
  function bind(cart){
    s.qsa('[data-remove]').forEach(btn=>btn.addEventListener('click', async ()=>{ await s.CartAPI.remove(btn.dataset.remove); load(); }));
    s.qsa('[data-inc]').forEach(btn=>btn.addEventListener('click', async ()=>{
      const id = btn.dataset.inc; const item = cart.items.find(i=>String(i.productId)===String(id));
      await s.CartAPI.update(id, (item?.quantity||1)+1); load();
    }));
    s.qsa('[data-dec]').forEach(btn=>btn.addEventListener('click', async ()=>{
      const id = btn.dataset.dec; const item = cart.items.find(i=>String(i.productId)===String(id));
      await s.CartAPI.update(id, (item?.quantity||1)-1); load();
    }));
    s.qsa('[data-qty]').forEach(inp=>inp.addEventListener('change', async ()=>{ await s.CartAPI.update(inp.dataset.qty, Number(inp.value||1)); load(); }));
  }
  load();
})();
