(async function(){
  const s = window.MM;
  await MMStore.init();
  let cart = { items: [], subtotal: 0 };
  let quote = null;
  let selectedPayment = '';

  async function loadCart(){
    const r = await s.CartAPI.get();
    cart = r.data.cart;
    if(!cart.items.length){
      s.qs('#orderItems').innerHTML = '<div class="empty-state"><p>Your cart is empty.</p><a class="btn btn-primary btn-sm" href="${s.basePath}pages/shop.html" style="margin-top:10px">Shop Now</a></div>';
      s.qs('#placeOrderBtn').disabled = true;
      return;
    }
    s.qs('#orderItems').innerHTML = cart.items.map(it => `
      <div style="display:flex;gap:12px;padding:12px 0;border-bottom:1px solid #F3EBDD">
        <img src="${s.esc(s.imgUrl(it.image))}" alt="" style="width:58px;height:58px;object-fit:cover;border-radius:10px;background:#fff">
        <div style="flex:1"><div style="font-weight:700;font-size:14px;line-height:1.4">${s.esc(it.name)}</div><div style="color:var(--ink-muted);font-size:13px">Qty: ${it.quantity}</div></div>
        <div style="font-weight:800">${s.fmtPrice(it.lineTotal)}</div>
      </div>`).join('');
    s.qs('#sumSubtotal').textContent = s.fmtPrice(cart.subtotal);
    updateTotals();
  }

  function updateTotals(){
    const shipping = quote ? Number(quote.shippingCharge || 0) : 0;
    s.qs('#sumShipping').textContent = quote ? s.fmtPrice(shipping) : 'Calculated after city';
    s.qs('#sumTotal').textContent = s.fmtPrice(cart.subtotal + (quote ? shipping : 0));
  }

  async function checkDelivery(){
    const city = s.qs('#city').value.trim();
    const area = s.qs('#area').value.trim();
    const box = s.qs('#deliveryQuote');
    if(!city){ box.style.display='block'; box.className='delivery-note error'; box.textContent='Please enter your city first.'; return; }
    box.style.display='block'; box.className='delivery-note'; box.textContent='Checking delivery options...';
    try{
      const r = await s.get(`/api/delivery/quote?city=${encodeURIComponent(city)}&area=${encodeURIComponent(area)}`);
      quote = r.data.quote;
      if(!quote.deliveryAvailable){
        box.className='delivery-note error';
        box.textContent = quote.reason || 'Delivery is not available for this area.';
        renderPaymentOptions();
        updateTotals();
        return;
      }
      const eta = (quote.estimatedMinDays||quote.estimatedMaxDays) ? ` Estimated delivery: ${quote.estimatedMinDays}-${quote.estimatedMaxDays} days.` : '';
      box.className='delivery-note success';
      box.innerHTML = `<strong>Delivery available${quote.matched ? ' for ' + s.esc(quote.city) : ''}.</strong> Shipping: ${s.fmtPrice(quote.shippingCharge)}.${eta} ${quote.notes ? '<br>'+s.esc(quote.notes) : ''}`;
      renderPaymentOptions();
      updateTotals();
    }catch(e){ box.className='delivery-note error'; box.textContent = e.message || 'Could not check delivery.'; }
  }

  function renderPaymentOptions(){
    const wrap = s.qs('#paymentOptions');
    if(!quote){ wrap.innerHTML = '<p style="color:var(--ink-muted)">Check delivery options first.</p>'; return; }
    if(!quote.deliveryAvailable){ wrap.innerHTML = '<p style="color:#B91C1C;font-weight:700">Delivery is not available for this area, so payment options cannot be offered.</p>'; return; }
    const codOk = !!quote.codAvailable;
    const onlineOk = !!quote.onlinePaymentAvailable;
    if(!codOk && !onlineOk){ wrap.innerHTML = '<p style="color:#B91C1C;font-weight:700">No payment methods are available for this area. Please contact support.</p>'; return; }

    selectedPayment = codOk ? 'cod' : 'online';
    wrap.innerHTML = `
      <label class="pay-option ${selectedPayment==='cod'?'active':''} ${!codOk?'disabled':''}" id="optCod">
        <input type="radio" name="paymentMethod" value="cod" ${selectedPayment==='cod'?'checked':''} ${!codOk?'disabled':''}>
        <div>
          <h4>Cash on Delivery</h4>
          <p>${codOk ? 'Pay cash when your order arrives. Available for this location.' : 'Cash on Delivery is not available for this area. Please use online payment.'}</p>
        </div>
      </label>
      <label class="pay-option ${selectedPayment==='online'?'active':''} ${!onlineOk?'disabled':''}" id="optOnline">
        <input type="radio" name="paymentMethod" value="online" ${selectedPayment==='online'?'checked':''} ${!onlineOk?'disabled':''}>
        <div>
          <h4>Online Payment</h4>
          <p>${onlineOk ? 'Pay securely online. (Sandbox/test mode unless live gateway credentials are configured.)' : 'Online payment is currently unavailable.'}</p>
        </div>
      </label>`;
    s.qsa('input[name="paymentMethod"]').forEach(r => r.addEventListener('change', ()=>{
      selectedPayment = r.value;
      s.qs('#optCod')?.classList.toggle('active', selectedPayment==='cod');
      s.qs('#optOnline')?.classList.toggle('active', selectedPayment==='online');
    }));
  }

  async function placeOrder(){
    const msg = s.qs('#checkoutMsg');
    msg.className='form-error'; msg.textContent='';
    if(!cart.items.length){ msg.classList.add('show'); msg.textContent='Your cart is empty.'; return; }
    const fullName = s.qs('#fullName').value.trim();
    const phone = s.qs('#phone').value.trim();
    const email = s.qs('#email').value.trim();
    const province = s.qs('#province').value.trim();
    const city = s.qs('#city').value.trim();
    const area = s.qs('#area').value.trim();
    const address = s.qs('#address').value.trim();
    const instructions = s.qs('#instructions').value.trim();
    if(!fullName || !phone || !email || !city || !address){ msg.classList.add('show'); msg.textContent='Please fill all required fields.'; return; }
    if(!quote){ msg.classList.add('show'); msg.textContent='Please check delivery options for your city before placing the order.'; return; }
    if(!selectedPayment){ msg.classList.add('show'); msg.textContent='Please select a payment method.'; return; }

    const btn = s.qs('#placeOrderBtn');
    btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Placing order...';
    try{
      const payload = {
        customer: { fullName, phone, email },
        shippingAddress: { fullName, phone, email, province, city, area, address, instructions },
        paymentMethod: selectedPayment,
        items: cart.items.map(it => ({ productId: it.productId, quantity: it.quantity }))
      };
      const r = await s.post('/api/orders', payload);
      const order = r.data.order;
      s.refreshCartBadge();
      if(selectedPayment === 'online'){
        // initiate payment
        const pr = await s.post('/api/payments/initiate', { orderId: order._id });
        const payUrl = pr.data?.payUrl;
        if(payUrl){ window.location.href = payUrl; return; }
        window.location.href = `${s.basePath}pages/order-success.html?orderId=${encodeURIComponent(order.orderId)}&id=${encodeURIComponent(order._id)}`;
        return;
      }
      window.location.href = `${s.basePath}pages/order-success.html?orderId=${encodeURIComponent(order.orderId)}&id=${encodeURIComponent(order._id)}`;
    }catch(e){
      msg.classList.add('show'); msg.textContent = e.message || 'Could not place order.';
      btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-lock"></i> Place Order';
    }
  }

  s.qs('#checkDeliveryBtn').addEventListener('click', checkDelivery);
  s.qs('#city').addEventListener('change', ()=>{ quote=null; selectedPayment=''; s.qs('#paymentOptions').innerHTML='<p style="color:var(--ink-muted)">City changed. Please check delivery options again.</p>'; updateTotals(); });
  s.qs('#placeOrderBtn').addEventListener('click', placeOrder);

  // Prefill from logged-in user
  try{
    const me = await s.get('/api/auth/me');
    const user = me.data.user;
    if(user){
      s.qs('#fullName').value = user.name || '';
      s.qs('#email').value = user.email || '';
      s.qs('#phone').value = user.phone || '';
      const def = (user.addresses||[]).find(a=>a.isDefault) || (user.addresses||[])[0];
      if(def){
        s.qs('#fullName').value = def.fullName || user.name || '';
        s.qs('#phone').value = def.phone || user.phone || '';
        s.qs('#province').value = def.province || '';
        s.qs('#city').value = def.city || '';
        s.qs('#area').value = def.area || '';
        s.qs('#address').value = def.address || '';
      }
    }
  }catch(e){}

  await loadCart();
})();
