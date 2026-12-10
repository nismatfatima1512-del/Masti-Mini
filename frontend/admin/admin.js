const MM = window.MM;
const api = (path, opts={}) => MM.api(path, opts);
const $ = (id) => document.getElementById(id);
const esc = MM.esc;
const fmt = MM.fmtPrice;

let adminUser = null;
let socket = null;

function showLogin(msg=''){
  $('adminLoginView').style.display = 'flex';
  $('adminApp').style.display = 'none';
  if(msg){ const el=$('adminLoginError'); el.textContent=msg; el.classList.add('show'); }
}
function showApp(){
  $('adminLoginView').style.display = 'none';
  $('adminApp').style.display = 'grid';
  $('adminUserLabel').textContent = adminUser ? `${adminUser.name} (${adminUser.role})` : '';
}

async function adminLogin(){
  const email = $('adminEmail').value.trim();
  const password = $('adminPassword').value;
  const err = $('adminLoginError'); err.classList.remove('show'); err.textContent='';
  try{
    const r = await api('/api/auth/admin/login', {method:'POST', body: JSON.stringify({email,password})});
    adminUser = r.data.user;
    showApp();
    initApp();
  }catch(e){ err.textContent = e.message || 'Login failed.'; err.classList.add('show'); }
}

async function checkSession(){
  try{
    const r = await api('/api/auth/admin/me');
    adminUser = r.data.user;
    showApp();
    initApp();
  }catch(e){ showLogin(); }
}

function viewName(v){ return ({dashboard:'Dashboard',products:'Products',categories:'Categories','age-groups':'Age Groups','price-ranges':'Budget Ranges',collections:'Collections',orders:'Orders',customers:'Customers',payments:'Payments',delivery:'Delivery & Payment',reviews:'Reviews',homepage:'Homepage & Banners',content:'Website Content',inquiries:'Inquiries',settings:'Settings'})[v] || v; }

function switchView(v){
  document.querySelectorAll('.admin-view').forEach(el=>el.classList.remove('active'));
  const el = $('view-'+v); if(el) el.classList.add('active');
  document.querySelectorAll('#adminNav [data-view]').forEach(a=>a.classList.toggle('active', a.dataset.view===v));
  $('viewTitle').textContent = viewName(v);
  $('viewSubtitle').textContent = ({
    dashboard:'Overview of your store performance.',
    products:'Manage educational toy products.',
    categories:'Manage product categories.',
    'age-groups':'Manage age-based shopping groups.',
    'price-ranges':'Manage Smart Play for Every Budget ranges.',
    collections:'Manage curated collections.',
    orders:'View and manage customer orders.',
    customers:'View registered customers.',
    payments:'Track COD and online payments.',
    delivery:'Control delivery zones, shipping charges, and payment availability.',
    reviews:'Moderate customer reviews.',
    homepage:'Edit hero section and banners.',
    content:'Edit policies and website content.',
    inquiries:'Customer contact messages.',
    settings:'Store settings and payment configuration.'
  })[v] || '';
  location.hash = '#'+v;
  loadView(v);
}

function openModal(title, html){
  $('modalTitle').textContent = title;
  $('modalBody').innerHTML = html;
  $('modal').classList.add('open');
}
function closeModal(){ $('modal').classList.remove('open'); }

async function loadView(v){
  try{
    if(v==='dashboard') return loadDashboard();
    if(v==='products') return loadProducts();
    if(v==='categories') return loadCategories();
    if(v==='age-groups') return loadAgeGroups();
    if(v==='price-ranges') return loadPriceRanges();
    if(v==='collections') return loadCollections();
    if(v==='orders') return loadOrders();
    if(v==='customers') return loadCustomers();
    if(v==='payments') return loadPayments();
    if(v==='delivery') return loadDelivery();
    if(v==='reviews') return loadReviews();
    if(v==='homepage') return loadHomepage();
    if(v==='content') return loadContent();
    if(v==='inquiries') return loadInquiries();
    if(v==='settings') return loadSettings();
  }catch(e){ console.error(e); MM.toast(e.message||'Failed to load','error'); }
}

async function loadDashboard(){
  const r = await api('/api/admin/stats');
  const s = r.data.stats;
  const cards = [
    ['Total Products', s.totalProducts], ['Active Products', s.activeProducts], ['Total Orders', s.totalOrders],
    ['Pending Orders', s.pendingOrders], ['Delivered Orders', s.deliveredOrders], ['Total Customers', s.totalCustomers],
    ['Total Revenue', fmt(s.totalRevenue)], ['Pending Payments', s.pendingPayments], ['COD Orders', s.codOrders],
    ['Online Paid', s.onlinePaidOrders], ['Low Stock', s.lowStockProducts], ['Unread Alerts', s.unreadNotifications],
    ['Pending Reviews', s.pendingReviews], ['New Inquiries', s.newInquiries], ['Completed Orders', s.deliveredOrders]
  ];
  $('statsGrid').innerHTML = cards.map(([l,v])=>`<div class="stat-card"><div class="label">${esc(l)}</div><div class="value">${esc(String(v))}</div></div>`).join('');
  const orders = r.data.recentOrders || [];
  $('recentOrdersBody').innerHTML = orders.map(o=>`<tr>
    <td><strong>${esc(o.orderId)}</strong></td><td>${esc(o.customerName||'')}</td><td>${fmt(o.total)}</td>
    <td>${esc(o.paymentMethod?.toUpperCase())} / ${pill(o.paymentStatus)}</td><td>${pill(o.orderStatus)}</td>
    <td>${new Date(o.createdAt).toLocaleString()}</td></tr>`).join('') || '<tr><td colspan="6" class="small">No orders yet.</td></tr>';
  updateNotifBadge(s.unreadNotifications);
}

function pill(v){
  const val = String(v||'').toLowerCase();
  let cls='pill';
  if(['paid','delivered'].includes(val)) cls+=' green';
  else if(['failed','cancelled','returned','rejected'].includes(val)) cls+=' red';
  else if(['pending','unpaid'].includes(val)) cls+=' ';
  else if(['confirmed','processing','packed','shipped','out for delivery'].includes(val)) cls+=' blue';
  else cls+=' gray';
  return `<span class="${cls}">${esc(v||'-')}</span>`;
}

function updateNotifBadge(n){
  const b=$('notifBadge'); if(!b) return; b.textContent=n; b.style.display = n>0 ? 'inline-flex':'none';
}

// Products
let categoriesCache=[], ageGroupsCache=[], collectionsCache=[];
async function loadCatalogCaches(){
  if(!categoriesCache.length) categoriesCache = (await api('/api/categories')).data.items || [];
  if(!ageGroupsCache.length) ageGroupsCache = (await api('/api/age-groups')).data.items || [];
  if(!collectionsCache.length) collectionsCache = (await api('/api/collections')).data.items || [];
}
async function loadProducts(){
  await loadCatalogCaches();
  const q = $('productSearch').value.trim();
  const r = await api('/api/products?includeInactive=true&limit=100' + (q?`&search=${encodeURIComponent(q)}`:''));
  const items = r.data.items || [];
  $('productsBody').innerHTML = items.map(p=>`<tr>
    <td><div style="display:flex;gap:10px;align-items:center"><img src="${esc(MM.imgUrl((p.images||[])[0]))}" style="width:46px;height:46px;object-fit:cover;border-radius:8px;background:#f7f3ea"><div><strong>${esc(p.name)}</strong><div class="small">${esc(p.sku||'')}</div></div></div></td>
    <td>${esc(p.category?.name||'-')}</td><td>${fmt(p.price)}</td><td>${p.stockQuantity}</td>
    <td>${p.isActive?pill('active'):pill('inactive')} ${p.isFeatured?pill('featured'):''}</td>
    <td>${p.isFeatured ? (p.featuredOrder ?? 0) : '-'}</td>
    <td class="table-actions"><button class="btn-xs" onclick="editProduct('${p._id}')">Edit</button><button class="btn-xs danger" onclick="deleteProduct('${p._id}')">Delete</button></td>
  </tr>`).join('') || '<tr><td colspan="7">No products found.</td></tr>';
}

window.editProduct = async function(id){
  await loadCatalogCaches();
  const r = await api(`/api/products/${id}`);
  const p = r.data.product;
  openModal('Edit Product', productForm(p));
  bindProductForm(p);
};
window.deleteProduct = async function(id){
  if(!confirm('Delete this product?')) return;
  await api(`/api/products/${id}`, {method:'DELETE'});
  MM.toast('Product deleted.'); loadProducts();
};

function productForm(p={}){
  const catOpts = categoriesCache.map(c=>`<option value="${c._id}" ${String(p.category?._id||p.category)===String(c._id)?'selected':''}>${esc(c.name)}</option>`).join('');
  const ageOpts = `<option value="">None</option>` + ageGroupsCache.map(a=>`<option value="${a._id}" ${String(p.ageGroup?._id||p.ageGroup)===String(a._id)?'selected':''}>${esc(a.label)}</option>`).join('');
  return `<div class="form-grid">
    <div class="field"><label>Name *</label><input id="pName" value="${esc(p.name||'')}"></div>
    <div class="field"><label>SKU</label><input id="pSku" value="${esc(p.sku||'')}"></div>
    <div class="field"><label>Price (PKR) *</label><input id="pPrice" type="number" min="0" value="${p.price ?? ''}"></div>
    <div class="field"><label>Original Price (optional)</label><input id="pOriginal" type="number" min="0" value="${p.originalPrice ?? ''}"></div>
    <div class="field"><label>Category *</label><select id="pCategory">${catOpts}</select></div>
    <div class="field"><label>Age Group</label><select id="pAge">${ageOpts}</select></div>
    <div class="field"><label>Stock Quantity</label><input id="pStock" type="number" min="0" value="${p.stockQuantity ?? 0}"></div>
    <div class="field"><label>Status</label><select id="pActive"><option value="true" ${p.isActive!==false?'selected':''}>Active</option><option value="false" ${p.isActive===false?'selected':''}>Inactive</option></select></div>
    <div class="field"><label>Featured</label><select id="pFeatured"><option value="false" ${!p.isFeatured?'selected':''}>No</option><option value="true" ${p.isFeatured?'selected':''}>Yes</option></select></div>
    <div class="field"><label>Best Seller</label><select id="pBest"><option value="false" ${!p.isBestSeller?'selected':''}>No</option><option value="true" ${p.isBestSeller?'selected':''}>Yes</option></select></div>
    <div class="field"><label>Featured Home Order</label><input id="pFeaturedOrder" type="number" min="0" value="${p.featuredOrder ?? 0}"><div class="small">Lower number appears first on homepage (featured products only).</div></div>
    <div class="field full"><label>Short Description</label><textarea id="pShort">${esc(p.shortDescription||'')}</textarea></div>
    <div class="field full"><label>Full Description</label><textarea id="pDesc" style="min-height:140px">${esc(p.description||'')}</textarea></div>
    <div class="field full"><label>Image URLs (one per line) — you can also upload below</label><textarea id="pImages" style="min-height:90px">${esc((p.images||[]).join('\n'))}</textarea></div>
    <div class="field full"><label>Upload Images</label><input id="pImageFiles" type="file" accept="image/*" multiple><button class="btn btn-outline btn-sm" type="button" id="uploadProductImages" style="margin-top:10px">Upload Selected Images</button><div class="small" id="uploadStatus" style="margin-top:8px"></div></div>
    <div class="field full"><label>Learning Benefits (one per line)</label><textarea id="pBenefits">${esc((p.learningBenefits||[]).join('\n'))}</textarea></div>
    <div class="field full"><label>Skills Developed (one per line)</label><textarea id="pSkills">${esc((p.skillsDeveloped||[]).join('\n'))}</textarea></div>
  </div>
  <div style="display:flex;gap:10px;margin-top:18px"><button class="btn btn-primary" id="saveProductBtn">Save Product</button></div>`;
}

function lines(v){ return String(v||'').split(/\n+/).map(s=>s.trim()).filter(Boolean); }
function bindProductForm(p={}){
  $('uploadProductImages').onclick = async ()=>{
    const files = $('pImageFiles').files;
    if(!files.length) return;
    const fd = new FormData(); [...files].forEach(f=>fd.append('images', f));
    $('uploadStatus').textContent = 'Uploading...';
    const res = await fetch('/api/uploads/product', { method:'POST', body: fd, credentials:'include' });
    const data = await res.json();
    if(!res.ok || !data.success){ $('uploadStatus').textContent = data.message || 'Upload failed'; return; }
    const urls = (data.data.files||[]).map(f=>f.url);
    const existing = lines($('pImages').value);
    $('pImages').value = [...existing, ...urls].join('\n');
    $('uploadStatus').textContent = `Uploaded ${urls.length} image(s).`;
  };
  $('saveProductBtn').onclick = async ()=>{
    const payload = {
      name: $('pName').value.trim(),
      sku: $('pSku').value.trim(),
      price: Number($('pPrice').value||0),
      originalPrice: $('pOriginal').value ? Number($('pOriginal').value) : null,
      category: $('pCategory').value,
      ageGroup: $('pAge').value || null,
      stockQuantity: Number($('pStock').value||0),
      isActive: $('pActive').value === 'true',
      isFeatured: $('pFeatured').value === 'true',
      isBestSeller: $('pBest').value === 'true',
      featuredOrder: Number($('pFeaturedOrder').value||0),
      shortDescription: $('pShort').value.trim(),
      description: $('pDesc').value.trim(),
      images: lines($('pImages').value),
      learningBenefits: lines($('pBenefits').value),
      skillsDeveloped: lines($('pSkills').value),
    };
    try{
      if(p._id) await api(`/api/products/${p._id}`, {method:'PUT', body: JSON.stringify(payload)});
      else await api('/api/products', {method:'POST', body: JSON.stringify(payload)});
      MM.toast('Product saved.'); closeModal(); loadProducts(); loadDashboard();
    }catch(e){ MM.toast(e.message||'Save failed','error'); }
  };
}
// Categories
async function loadCategories(){
  const r = await api('/api/categories');
  const items = r.data.items || [];
  $('categoriesBody').innerHTML = items.map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.slug)}</td><td>${pill(c.isActive?'active':'inactive')}</td><td>${c.showOnHome?'Yes':'No'}</td><td class="table-actions"><button class="btn-xs" onclick="editCategory('${c._id}')">Edit</button><button class="btn-xs danger" onclick="deleteCategory('${c._id}')">Delete</button></td></tr>`).join('') || '<tr><td colspan="5">No categories.</td></tr>';
}
window.editCategory = async (id)=>{ const r=await api(`/api/categories/${id}`); const c=r.data.item; openModal('Edit Category', simpleForm([{id:'cName',label:'Name',value:c.name},{id:'cDesc',label:'Description',value:c.description,textarea:true},{id:'cImage',label:'Image URL',value:c.image},{id:'cActive',label:'Active (true/false)',value:String(c.isActive)},{id:'cHome',label:'Show on home (true/false)',value:String(c.showOnHome)}], 'saveCategoryBtn')); $('saveCategoryBtn').onclick=async()=>{ await api(`/api/categories/${id}`,{method:'PUT',body:JSON.stringify({name:$('cName').value,description:$('cDesc').value,image:$('cImage').value,isActive:$('cActive').value==='true',showOnHome:$('cHome').value==='true'})}); MM.toast('Saved'); closeModal(); loadCategories(); categoriesCache=[]; }; };
window.deleteCategory = async (id)=>{ if(!confirm('Delete category?')) return; await api(`/api/categories/${id}`,{method:'DELETE'}); MM.toast('Deleted'); loadCategories(); categoriesCache=[]; };

// Age groups
async function loadAgeGroups(){
  const r = await api('/api/age-groups'); const items=r.data.items||[];
  $('ageGroupsBody').innerHTML = items.map(a=>`<tr><td>${esc(a.label)}</td><td>${a.minAge} - ${a.maxAge}</td><td>${pill(a.isActive?'active':'inactive')}</td><td class="table-actions"><button class="btn-xs" onclick="editAge('${a._id}')">Edit</button><button class="btn-xs danger" onclick="deleteAge('${a._id}')">Delete</button></td></tr>`).join('') || '<tr><td colspan="4">No age groups.</td></tr>';
}

// Budget / Price ranges
async function loadPriceRanges(){
  const r = await api('/api/price-ranges'); const items=r.data.items||[];
  $('priceRangesBody').innerHTML = items.map(p=>`<tr><td>${esc(p.label)}</td><td>Rs. ${Number(p.min||0).toLocaleString('en-PK')}</td><td>${p.max===null||p.max===undefined?'No limit':'Rs. '+Number(p.max).toLocaleString('en-PK')}</td><td>${pill(p.isActive?'active':'inactive')}</td><td>${p.showOnHome?'Yes':'No'}</td><td>${p.sortOrder ?? 0}</td><td class="table-actions"><button class="btn-xs" onclick="editPriceRange('${p._id}')">Edit</button><button class="btn-xs danger" onclick="deletePriceRange('${p._id}')">Delete</button></td></tr>`).join('') || '<tr><td colspan="7">No budget ranges.</td></tr>';
}
window.editPriceRange = async (id)=>{ const r=await api('/api/price-ranges'); const p=(r.data.items||[]).find(x=>x._id===id); if(!p) return; openModal('Edit Budget Range', simpleForm([{id:'prLabel',label:'Label (e.g. Under Rs. 1,500)',value:p.label},{id:'prMin',label:'Min Price',value:p.min},{id:'prMax',label:'Max Price (leave blank for no limit)',value:p.max ?? ''},{id:'prColor',label:'Color (hex, optional)',value:p.color||''},{id:'prSort',label:'Sort Order',value:p.sortOrder ?? 0},{id:'prActive',label:'Active (true/false)',value:String(p.isActive)},{id:'prHome',label:'Show on home (true/false)',value:String(p.showOnHome)}],'savePrBtn')); $('savePrBtn').onclick=async()=>{ await api('/api/price-ranges/'+id,{method:'PUT',body:JSON.stringify({label:$('prLabel').value,min:Number($('prMin').value||0),max:$('prMax').value===''?null:Number($('prMax').value),color:$('prColor').value,sortOrder:Number($('prSort').value||0),isActive:$('prActive').value==='true',showOnHome:$('prHome').value==='true'})}); MM.toast('Saved'); closeModal(); loadPriceRanges(); }; };
window.deletePriceRange = async (id)=>{ if(!confirm('Delete budget range?')) return; await api('/api/price-ranges/'+id,{method:'DELETE'}); MM.toast('Deleted'); loadPriceRanges(); };
window.editAge = async (id)=>{ const r=await api(`/api/age-groups/${id}`); const a=r.data.item; openModal('Edit Age Group', simpleForm([{id:'aLabel',label:'Label',value:a.label},{id:'aMin',label:'Min Age',value:a.minAge},{id:'aMax',label:'Max Age',value:a.maxAge},{id:'aDesc',label:'Description',value:a.description,textarea:true},{id:'aImage',label:'Image URL',value:a.image},{id:'aActive',label:'Active (true/false)',value:String(a.isActive)}],'saveAgeBtn')); $('saveAgeBtn').onclick=async()=>{ await api(`/api/age-groups/${id}`,{method:'PUT',body:JSON.stringify({label:$('aLabel').value,minAge:Number($('aMin').value),maxAge:Number($('aMax').value),description:$('aDesc').value,image:$('aImage').value,isActive:$('aActive').value==='true'})}); MM.toast('Saved'); closeModal(); loadAgeGroups(); ageGroupsCache=[]; }; };
window.deleteAge = async (id)=>{ if(!confirm('Delete age group?')) return; await api(`/api/age-groups/${id}`,{method:'DELETE'}); MM.toast('Deleted'); loadAgeGroups(); ageGroupsCache=[]; };

// Collections / Instagram-style stories
async function loadCollections(){
  const r = await api('/api/collections'); const items=r.data.items||[];
  $('collectionsBody').innerHTML = items.map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.slug)}</td><td>${pill(c.isActive?'active':'inactive')}</td><td>${c.showOnHome?'Yes':'No'}</td><td>${c.sortOrder ?? 0}</td><td class="table-actions"><button class="btn-xs" onclick="editCollection('${c._id}')">Edit</button><button class="btn-xs danger" onclick="deleteCollection('${c._id}')">Delete</button></td></tr>`).join('') || '<tr><td colspan="6">No stories/collections yet. Add one to show the homepage story strip.</td></tr>';
}
window.editCollection = async (id)=>{ const r=await api(`/api/collections/${id}`); const c=r.data.item; openModal('Edit Story/Collection', simpleForm([{id:'coName',label:'Story Heading / Name',value:c.name},{id:'coDesc',label:'Description (optional)',value:c.description,textarea:true},{id:'coImage',label:'Thumbnail Image URL',value:c.image},{id:'coSort',label:'Display Order (sort number)',value:c.sortOrder ?? 0},{id:'coActive',label:'Active (true/false)',value:String(c.isActive)},{id:'coHome',label:'Show on homepage (true/false)',value:String(c.showOnHome)}],'saveColBtn')); $('saveColBtn').onclick=async()=>{ await api(`/api/collections/${id}`,{method:'PUT',body:JSON.stringify({name:$('coName').value,description:$('coDesc').value,image:$('coImage').value,sortOrder:Number($('coSort').value||0),isActive:$('coActive').value==='true',showOnHome:$('coHome').value==='true'})}); MM.toast('Saved'); closeModal(); loadCollections(); collectionsCache=[]; }; };
window.deleteCollection = async (id)=>{ if(!confirm('Delete this story/collection?')) return; await api(`/api/collections/${id}`,{method:'DELETE'}); MM.toast('Deleted'); loadCollections(); collectionsCache=[]; };

function simpleForm(fields, btnId){
  return `<div class="form-grid">${fields.map(f=>`<div class="field ${f.textarea?'full':''}"><label>${esc(f.label)}</label>${f.textarea?`<textarea id="${f.id}">${esc(f.value??'')}</textarea>`:`<input id="${f.id}" value="${esc(String(f.value??''))}">`}</div>`).join('')}</div><div style="margin-top:16px"><button class="btn btn-primary" id="${btnId}">Save</button></div>`;
}

// Orders
async function loadOrders(){
  const status = $('orderStatusFilter').value;
  const r = await api('/api/orders/admin/all?limit=50' + (status?`&status=${encodeURIComponent(status)}`:''));
  const items = r.data.items || [];
  $('ordersBody').innerHTML = items.map(o=>`<tr>
    <td><strong>${esc(o.orderId)}</strong><div class="small">${esc(o._id)}</div></td>
    <td>${esc(o.customerName)}<div class="small">${esc(o.phone)}</div></td>
    <td>${fmt(o.total)}</td><td>${esc(o.paymentMethod?.toUpperCase())}</td>
    <td>${pill(o.paymentStatus)}</td><td>${pill(o.orderStatus)}</td><td>${new Date(o.createdAt).toLocaleString()}</td>
    <td class="table-actions"><button class="btn-xs" onclick="viewOrder('${o._id}')">View/Update</button></td>
  </tr>`).join('') || '<tr><td colspan="8">No orders.</td></tr>';
}
window.viewOrder = async (id)=>{
  const r = await api(`/api/orders/admin/${id}`); const o=r.data.order; const pmt=r.data.payment;
  openModal(`Order ${o.orderId}`, `
    <div class="form-grid">
      <div class="field"><label>Order Status</label><select id="oStatus">${['Pending','Confirmed','Processing','Packed','Shipped','Out for Delivery','Delivered','Cancelled','Returned'].map(s=>`<option ${o.orderStatus===s?'selected':''}>${s}</option>`).join('')}</select></div>
      <div class="field"><label>Payment Status</label><select id="oPayStatus">${['unpaid','pending','paid','failed','refunded','cancelled'].map(s=>`<option ${o.paymentStatus===s?'selected':''}>${s}</option>`).join('')}</select></div>
      <div class="field"><label>Courier</label><input id="oCourier" value="${esc(o.courier||'')}"></div>
      <div class="field"><label>Tracking Number</label><input id="oTracking" value="${esc(o.trackingNumber||'')}"></div>
      <div class="field full"><label>Admin Note / Status Note</label><textarea id="oNote"></textarea></div>
    </div>
    <div style="margin-top:14px"><label style="font-weight:700"><input type="checkbox" id="oMarkPaid" ${o.paymentMethod==='cod'?'':'disabled'}> Mark COD as paid (if delivered/collected)</label></div>
    <div style="margin-top:16px" class="small"><strong>Customer:</strong> ${esc(o.customerName)} | ${esc(o.phone)} | ${esc(o.email)}<br><strong>Address:</strong> ${esc([o.shippingAddress?.address,o.shippingAddress?.area,o.shippingAddress?.city,o.shippingAddress?.province].filter(Boolean).join(', '))}<br><strong>Payment:</strong> ${esc(o.paymentMethod)} / ${esc(o.paymentStatus)} ${pmt?.transactionRef?` | Ref: ${esc(pmt.transactionRef)}`:''}</div>
    <div style="margin-top:16px"><strong>Items</strong><div class="small" style="margin-top:8px">${(o.items||[]).map(i=>`${esc(i.name)} × ${i.quantity} — ${fmt(i.lineTotal)}`).join('<br>')}</div></div>
    <div style="margin-top:16px"><strong>Total:</strong> ${fmt(o.total)} <span class="small">(Subtotal ${fmt(o.subtotal)} + Shipping ${fmt(o.shippingCharge)})</span></div>
    <div style="margin-top:18px"><button class="btn btn-primary" id="saveOrderBtn">Save Order</button></div>
  `);
  $('saveOrderBtn').onclick = async ()=>{
    await api(`/api/orders/admin/${id}`, {method:'PUT', body: JSON.stringify({ orderStatus:$('oStatus').value, paymentStatus:$('oPayStatus').value, courier:$('oCourier').value, trackingNumber:$('oTracking').value, statusNote:$('oNote').value, markCodPaid:$('oMarkPaid').checked })});
    MM.toast('Order updated.'); closeModal(); loadOrders(); loadDashboard();
  };
};

// Customers
async function loadCustomers(){
  const r = await api('/api/admin/customers?limit=100'); const items=r.data.items||[];
  $('customersBody').innerHTML = items.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.phone||'-')}</td><td>${new Date(u.createdAt).toLocaleDateString()}</td></tr>`).join('') || '<tr><td colspan="4">No customers yet.</td></tr>';
}

// Payments
async function loadPayments(){
  const r = await api('/api/payments'); const items=r.data.items||[];
  $('paymentsBody').innerHTML = items.map(p=>`<tr><td>${esc(p.order?.orderId||'-')}</td><td>${esc(p.method)}</td><td>${esc(p.provider)}</td><td>${fmt(p.amount)}</td><td>${pill(p.status)}</td><td class="small">${esc(p.transactionRef||'-')}</td><td>${new Date(p.createdAt).toLocaleString()}</td></tr>`).join('') || '<tr><td colspan="7">No payments yet.</td></tr>';
}
// Delivery
async function loadDelivery(){
  const zr = await api('/api/delivery/zones'); const zones = zr.data.items||[];
  $('zonesBody').innerHTML = zones.map(z=>`<tr><td><strong>${esc(z.city)}</strong>${z.area?`<div class="small">${esc(z.area)}</div>`:''}<div class="small">${esc(z.province||'')}</div></td><td>${fmt(z.shippingCharge)}</td><td>${z.codAvailable?'Yes':'No'}</td><td>${z.onlinePaymentAvailable?'Yes':'No'}</td><td>${pill(z.isActive?'active':'inactive')}</td><td>${z.estimatedMinDays}-${z.estimatedMaxDays} days</td><td class="table-actions"><button class="btn-xs" onclick="editZone('${z._id}')">Edit</button><button class="btn-xs danger" onclick="deleteZone('${z._id}')">Delete</button></td></tr>`).join('') || '<tr><td colspan="7">No delivery zones.</td></tr>';
  const cr = await api('/api/delivery/couriers'); const couriers = cr.data.items||[];
  $('couriersBody').innerHTML = couriers.map(c=>`<tr><td>${esc(c.name)}</td><td>${c.supportsCOD?'Yes':'No'}</td><td>${c.supportsTracking?'Yes':'No'}</td><td>${pill(c.isActive?'active':'inactive')}</td><td class="table-actions"><button class="btn-xs" onclick="editCourier('${c._id}')">Edit</button><button class="btn-xs danger" onclick="deleteCourier('${c._id}')">Delete</button></td></tr>`).join('') || '<tr><td colspan="5">No couriers.</td></tr>';
}
window.editZone = async (id)=>{
  const r=await api('/api/delivery/zones'); const z=(r.data.items||[]).find(x=>x._id===id); if(!z) return;
  openModal('Edit Delivery Zone', simpleForm([
    {id:'zProv',label:'Province',value:z.province},{id:'zCity',label:'City',value:z.city},{id:'zArea',label:'Area (blank = whole city)',value:z.area},
    {id:'zShip',label:'Shipping Charge',value:z.shippingCharge},{id:'zMin',label:'Min Days',value:z.estimatedMinDays},{id:'zMax',label:'Max Days',value:z.estimatedMaxDays},
    {id:'zCod',label:'COD Available (true/false)',value:String(z.codAvailable)},{id:'zOnline',label:'Online Available (true/false)',value:String(z.onlinePaymentAvailable)},
    {id:'zActive',label:'Active (true/false)',value:String(z.isActive)},{id:'zDelivery',label:'Delivery Available (true/false)',value:String(z.deliveryAvailable)},
    {id:'zNotes',label:'Notes',value:z.notes,textarea:true}
  ], 'saveZoneBtn'));
  $('saveZoneBtn').onclick = async ()=>{ await api(`/api/delivery/zones/${id}`,{method:'PUT',body:JSON.stringify({province:$('zProv').value,city:$('zCity').value,area:$('zArea').value,shippingCharge:Number($('zShip').value||0),estimatedMinDays:Number($('zMin').value||0),estimatedMaxDays:Number($('zMax').value||0),codAvailable:$('zCod').value==='true',onlinePaymentAvailable:$('zOnline').value==='true',isActive:$('zActive').value==='true',deliveryAvailable:$('zDelivery').value==='true',notes:$('zNotes').value})}); MM.toast('Saved'); closeModal(); loadDelivery(); };
};
window.deleteZone = async (id)=>{ if(!confirm('Delete zone?')) return; await api(`/api/delivery/zones/${id}`,{method:'DELETE'}); MM.toast('Deleted'); loadDelivery(); };
window.editCourier = async (id)=>{
  const r=await api('/api/delivery/couriers'); const c=(r.data.items||[]).find(x=>x._id===id); if(!c) return;
  openModal('Edit Courier', simpleForm([{id:'cName',label:'Name',value:c.name},{id:'cCod',label:'Supports COD (true/false)',value:String(c.supportsCOD)},{id:'cTrack',label:'Supports Tracking (true/false)',value:String(c.supportsTracking)},{id:'cUrl',label:'Tracking URL Template',value:c.trackingUrlTemplate},{id:'cActive',label:'Active (true/false)',value:String(c.isActive)}],'saveCourierBtn'));
  $('saveCourierBtn').onclick = async ()=>{ await api(`/api/delivery/couriers/${id}`,{method:'PUT',body:JSON.stringify({name:$('cName').value,supportsCOD:$('cCod').value==='true',supportsTracking:$('cTrack').value==='true',trackingUrlTemplate:$('cUrl').value,isActive:$('cActive').value==='true'})}); MM.toast('Saved'); closeModal(); loadDelivery(); };
};
window.deleteCourier = async (id)=>{ if(!confirm('Delete courier?')) return; await api(`/api/delivery/couriers/${id}`,{method:'DELETE'}); MM.toast('Deleted'); loadDelivery(); };

// Reviews
async function loadReviews(){
  const r = await api('/api/reviews'); const items=r.data.items||[];
  $('reviewsBody').innerHTML = items.map(rv=>`<tr><td>${esc(rv.product?.name||'-')}</td><td>${esc(rv.customerName||rv.user?.name||'-')}</td><td>${rv.rating}/5</td><td class="small">${esc((rv.comment||'').slice(0,80))}</td><td>${pill(rv.status)}</td><td>${rv.isFeaturedOnHome?'Yes':'No'}</td><td class="table-actions"><button class="btn-xs" onclick="moderateReview('${rv._id}','approved')">Approve</button><button class="btn-xs" onclick="moderateReview('${rv._id}','rejected')">Reject</button><button class="btn-xs" onclick="featureReview('${rv._id}', ${!rv.isFeaturedOnHome})">${rv.isFeaturedOnHome?'Unfeature':'Feature'}</button></td></tr>`).join('') || '<tr><td colspan="7">No reviews.</td></tr>';
}
window.moderateReview = async (id,status)=>{ await api(`/api/reviews/${id}`,{method:'PUT',body:JSON.stringify({status})}); MM.toast('Review updated'); loadReviews(); loadDashboard(); };
window.featureReview = async (id,val)=>{ await api(`/api/reviews/${id}`,{method:'PUT',body:JSON.stringify({isFeaturedOnHome:val})}); MM.toast('Review updated'); loadReviews(); };

// Homepage / content / settings
async function loadHomepage(){
  const hr = await api('/api/homepage/hero').catch(()=>({data:{item:{}}}));
  const h = hr.data.item || {};
  $('heroTitle').value=h.title||''; $('heroSubtitle').value=h.subtitle||''; $('heroBody').value=h.body||''; $('heroBtnText').value=h.buttonText||''; $('heroBtnLink').value=h.buttonLink||''; $('heroBtn2Text').value=h.secondaryButtonText||''; $('heroBtn2Link').value=h.secondaryButtonLink||''; $('heroImage').value=h.image||'';
  const br = await api('/api/banners'); const banners=br.data.items||[];
  $('bannersBody').innerHTML = banners.map(b=>`<tr><td>${esc(b.title||'-')}</td><td>${esc(b.placement)}</td><td>${pill(b.isActive?'active':'inactive')}</td><td class="small">${esc((b.image||'').slice(0,50))}</td><td class="table-actions"><button class="btn-xs" onclick="editBanner('${b._id}')">Edit</button><button class="btn-xs danger" onclick="deleteBanner('${b._id}')">Delete</button></td></tr>`).join('') || '<tr><td colspan="5">No banners.</td></tr>';
}
window.editBanner = async (id)=>{ const r=await api('/api/banners'); const b=(r.data.items||[]).find(x=>x._id===id); if(!b) return; openModal('Edit Banner', simpleForm([{id:'bTitle',label:'Title',value:b.title},{id:'bSub',label:'Subtitle/Description',value:b.subtitle,textarea:true},{id:'bImage',label:'Image URL',value:b.image},{id:'bText',label:'Primary Button Text',value:b.buttonText},{id:'bLink',label:'Primary Button Link',value:b.buttonLink},{id:'b2Text',label:'Secondary Button Text',value:b.secondaryButtonText||''},{id:'b2Link',label:'Secondary Button Link',value:b.secondaryButtonLink||''},{id:'bPlace',label:'Placement (hero/promo/category/collection)',value:b.placement},{id:'bOrder',label:'Sort Order',value:b.sortOrder ?? 0},{id:'bActive',label:'Active (true/false)',value:String(b.isActive)}],'saveBannerBtn')); $('saveBannerBtn').onclick=async()=>{ await api(`/api/banners/${id}`,{method:'PUT',body:JSON.stringify({title:$('bTitle').value,subtitle:$('bSub').value,image:$('bImage').value,buttonText:$('bText').value,buttonLink:$('bLink').value,secondaryButtonText:$('b2Text').value,secondaryButtonLink:$('b2Link').value,placement:$('bPlace').value,sortOrder:Number($('bOrder').value||0),isActive:$('bActive').value==='true'})}); MM.toast('Saved'); closeModal(); loadHomepage(); }; };
window.deleteBanner = async (id)=>{ if(!confirm('Delete banner?')) return; await api(`/api/banners/${id}`,{method:'DELETE'}); MM.toast('Deleted'); loadHomepage(); };

async function loadContent(){
  const r = await api('/api/settings'); const s=r.data.settings||{};
  $('contentAbout').value=s.aboutUs||''; $('contentShipping').value=s.shippingPolicy||''; $('contentReturn').value=s.returnPolicy||''; $('contentPrivacy').value=s.privacyPolicy||''; $('contentTerms').value=s.termsAndConditions||'';
}
async function loadSettings(){
  const r = await api('/api/settings'); const s=r.data.settings||{};
  $('setBrandName').value=s.brandName||''; $('setTagline').value=s.tagline||''; $('setEmail').value=s.contactEmail||''; $('setPhone').value=s.contactPhone||''; $('setWhatsapp').value=s.whatsappNumber||''; $('setBusinessCity').value=s.businessCity||''; $('setAddress').value=s.address||''; $('setShip').value=s.defaultShippingCharge??200; $('setFreeShip').value=s.freeShippingThreshold??0; $('setCod').value=String(s.codEnabledGlobal!==false); $('setOnline').value=String(s.onlinePaymentEnabledGlobal!==false); $('setProvider').value=s.paymentProvider||'sandbox'; $('setPayMode').value=s.paymentMode||'sandbox'; $('setFooterAbout').value=s.footerAbout||''; $('setAnnouncement').value=s.announcementBar||'';
  $('adminAccountInfo').innerHTML = `<strong>Name:</strong> ${esc(adminUser?.name||'')}<br><strong>Email:</strong> ${esc(adminUser?.email||'')}<br><strong>Role:</strong> ${esc(adminUser?.role||'')}<br><strong>Status:</strong> Permanent super admin account (protected from ordinary deletion).`;
}

async function loadInquiries(){
  const r = await api('/api/contact'); const items=r.data.items||[];
  $('inquiriesBody').innerHTML = items.map(i=>`<tr><td>${esc(i.name)}</td><td class="small">${esc(i.email)}<br>${esc(i.phone||'')}</td><td>${esc(i.subject||'-')}</td><td class="small">${esc((i.message||'').slice(0,120))}</td><td>${pill(i.status)}</td><td>${new Date(i.createdAt).toLocaleString()}</td></tr>`).join('') || '<tr><td colspan="6">No inquiries.</td></tr>';
}

// Notifications
async function openNotifications(){
  const r = await api('/api/notifications/admin'); const items=r.data.items||[]; updateNotifBadge(r.data.unreadCount||0);
  openModal('Notifications', `<div style="display:flex;justify-content:flex-end;margin-bottom:10px"><button class="btn-xs" id="markAllReadBtn">Mark all read</button></div>` + (items.map(n=>`<div class="notif-item ${n.isRead?'':'unread'}"><div style="font-weight:800">${esc(n.title)}</div><div class="small" style="margin:4px 0">${esc(n.message)}</div><div class="small">${new Date(n.createdAt).toLocaleString()}</div></div>`).join('') || '<p class="small">No notifications.</p>'));
  $('markAllReadBtn').onclick = async ()=>{ await api('/api/notifications/admin/read-all',{method:'PUT'}); MM.toast('Marked as read'); openNotifications(); loadDashboard(); };
}

function connectSocket(){
  try{
    socket = io({ withCredentials: true });
    socket.on('connect', ()=>{ socket.emit('admin:join'); });
    socket.on('order:new', (data)=>{
      MM.toast(`New order: ${data.orderId} (${fmt(data.total)})`);
      playNotifSound();
      loadDashboard();
      if(location.hash==='#orders') loadOrders();
    });
  }catch(e){ console.warn('Socket unavailable', e); }
}

function playNotifSound(){
  try{
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination); o.type='sine'; o.frequency.value=880; g.gain.value=0.04;
    o.start(); setTimeout(()=>{ o.stop(); ctx.close(); }, 180);
  }catch(e){}
}

// New/create handlers
function bindCreates(){
  $('newProductBtn').onclick = async ()=>{ await loadCatalogCaches(); openModal('Add Product', productForm({})); bindProductForm({}); };
  $('newCategoryBtn').onclick = ()=>{ openModal('Add Category', simpleForm([{id:'cName',label:'Name',value:''},{id:'cDesc',label:'Description',value:'',textarea:true},{id:'cImage',label:'Image URL',value:''},{id:'cActive',label:'Active (true/false)',value:'true'},{id:'cHome',label:'Show on home (true/false)',value:'true'}],'saveCategoryBtn')); $('saveCategoryBtn').onclick=async()=>{ await api('/api/categories',{method:'POST',body:JSON.stringify({name:$('cName').value,description:$('cDesc').value,image:$('cImage').value,isActive:$('cActive').value==='true',showOnHome:$('cHome').value==='true'})}); MM.toast('Created'); closeModal(); loadCategories(); categoriesCache=[]; }; };
  $('newAgeBtn').onclick = ()=>{ openModal('Add Age Group', simpleForm([{id:'aLabel',label:'Label (e.g. 0-1 Years)',value:''},{id:'aMin',label:'Min Age',value:'0'},{id:'aMax',label:'Max Age',value:'1'},{id:'aDesc',label:'Short label/description',value:'',textarea:true},{id:'aImage',label:'Image URL (optional)',value:''},{id:'aColor',label:'Color (hex, optional)',value:'#F45D48'},{id:'aSort',label:'Sort Order',value:'0'},{id:'aActive',label:'Active (true/false)',value:'true'}],'saveAgeBtn')); $('saveAgeBtn').onclick=async()=>{ await api('/api/age-groups',{method:'POST',body:JSON.stringify({label:$('aLabel').value,minAge:Number($('aMin').value),maxAge:Number($('aMax').value),description:$('aDesc').value,image:$('aImage').value,color:$('aColor').value,sortOrder:Number($('aSort').value||0),isActive:$('aActive').value==='true'})}); MM.toast('Created'); closeModal(); loadAgeGroups(); ageGroupsCache=[]; }; };
  $('newPriceRangeBtn').onclick = ()=>{ openModal('Add Budget Range', simpleForm([{id:'prLabel',label:'Label (e.g. Under Rs. 1,500)',value:''},{id:'prMin',label:'Min Price',value:'0'},{id:'prMax',label:'Max Price (leave blank for no limit)',value:''},{id:'prColor',label:'Color (hex, optional)',value:'#35B978'},{id:'prSort',label:'Sort Order',value:'0'},{id:'prActive',label:'Active (true/false)',value:'true'},{id:'prHome',label:'Show on home (true/false)',value:'true'}],'savePrBtn')); $('savePrBtn').onclick=async()=>{ await api('/api/price-ranges',{method:'POST',body:JSON.stringify({label:$('prLabel').value,min:Number($('prMin').value||0),max:$('prMax').value===''?null:Number($('prMax').value),color:$('prColor').value,sortOrder:Number($('prSort').value||0),isActive:$('prActive').value==='true',showOnHome:$('prHome').value==='true'})}); MM.toast('Created'); closeModal(); loadPriceRanges(); }; };
  $('newCollectionBtn').onclick = ()=>{ openModal('Add Story/Collection', simpleForm([{id:'coName',label:'Story Heading / Name',value:''},{id:'coDesc',label:'Description (optional)',value:'',textarea:true},{id:'coImage',label:'Thumbnail Image URL (upload via banner/category image field or paste URL)',value:''},{id:'coSort',label:'Display Order (sort number)',value:'0'},{id:'coActive',label:'Active (true/false)',value:'true'},{id:'coHome',label:'Show on homepage (true/false)',value:'true'}],'saveColBtn')); $('saveColBtn').onclick=async()=>{ await api('/api/collections',{method:'POST',body:JSON.stringify({name:$('coName').value,description:$('coDesc').value,image:$('coImage').value,sortOrder:Number($('coSort').value||0),isActive:$('coActive').value==='true',showOnHome:$('coHome').value==='true'})}); MM.toast('Created'); closeModal(); loadCollections(); collectionsCache=[]; }; };
  $('newZoneBtn').onclick = ()=>{ openModal('Add Delivery Zone', simpleForm([{id:'zProv',label:'Province',value:'Punjab'},{id:'zCity',label:'City',value:''},{id:'zArea',label:'Area (blank=whole city)',value:''},{id:'zShip',label:'Shipping Charge',value:'200'},{id:'zMin',label:'Min Days',value:'2'},{id:'zMax',label:'Max Days',value:'5'},{id:'zCod',label:'COD Available (true/false)',value:'true'},{id:'zOnline',label:'Online Available (true/false)',value:'true'},{id:'zActive',label:'Active (true/false)',value:'true'},{id:'zDelivery',label:'Delivery Available (true/false)',value:'true'},{id:'zNotes',label:'Notes',value:'',textarea:true}],'saveZoneBtn')); $('saveZoneBtn').onclick=async()=>{ await api('/api/delivery/zones',{method:'POST',body:JSON.stringify({province:$('zProv').value,city:$('zCity').value,area:$('zArea').value,shippingCharge:Number($('zShip').value||0),estimatedMinDays:Number($('zMin').value||0),estimatedMaxDays:Number($('zMax').value||0),codAvailable:$('zCod').value==='true',onlinePaymentAvailable:$('zOnline').value==='true',isActive:$('zActive').value==='true',deliveryAvailable:$('zDelivery').value==='true',notes:$('zNotes').value})}); MM.toast('Created'); closeModal(); loadDelivery(); }; };
  $('newCourierBtn').onclick = ()=>{ openModal('Add Courier', simpleForm([{id:'cName',label:'Name',value:''},{id:'cCod',label:'Supports COD (true/false)',value:'true'},{id:'cTrack',label:'Supports Tracking (true/false)',value:'true'},{id:'cUrl',label:'Tracking URL Template',value:''},{id:'cActive',label:'Active (true/false)',value:'true'}],'saveCourierBtn')); $('saveCourierBtn').onclick=async()=>{ await api('/api/delivery/couriers',{method:'POST',body:JSON.stringify({name:$('cName').value,supportsCOD:$('cCod').value==='true',supportsTracking:$('cTrack').value==='true',trackingUrlTemplate:$('cUrl').value,isActive:$('cActive').value==='true'})}); MM.toast('Created'); closeModal(); loadDelivery(); }; };
  $('newBannerBtn').onclick = ()=>{ openModal('Add Banner', simpleForm([{id:'bTitle',label:'Title',value:''},{id:'bSub',label:'Subtitle/Description',value:'',textarea:true},{id:'bImage',label:'Image URL',value:''},{id:'bText',label:'Primary Button Text',value:'Shop Now'},{id:'bLink',label:'Primary Button Link',value:'/pages/shop.html'},{id:'b2Text',label:'Secondary Button Text',value:'Shop by Age'},{id:'b2Link',label:'Secondary Button Link',value:'/pages/shop-by-age.html'},{id:'bPlace',label:'Placement (hero/promo)',value:'hero'},{id:'bOrder',label:'Sort Order',value:'0'},{id:'bActive',label:'Active (true/false)',value:'true'}],'saveBannerBtn')); $('saveBannerBtn').onclick=async()=>{ await api('/api/banners',{method:'POST',body:JSON.stringify({title:$('bTitle').value,subtitle:$('bSub').value,image:$('bImage').value,buttonText:$('bText').value,buttonLink:$('bLink').value,secondaryButtonText:$('b2Text').value,secondaryButtonLink:$('b2Link').value,placement:$('bPlace').value,sortOrder:Number($('bOrder').value||0),isActive:$('bActive').value==='true'})}); MM.toast('Created'); closeModal(); loadHomepage(); }; };
}

function bindActions(){
  $('adminLoginBtn').addEventListener('click', adminLogin);
  $('adminPassword').addEventListener('keydown', (e)=>{ if(e.key==='Enter') adminLogin(); });
  $('adminLogoutBtn').addEventListener('click', async ()=>{ await api('/api/auth/admin/logout',{method:'POST'}); adminUser=null; showLogin(); });
  $('modalClose').addEventListener('click', closeModal);
  $('modal').addEventListener('click', (e)=>{ if(e.target.id==='modal') closeModal(); });
  document.querySelectorAll('[data-view]').forEach(a=>a.addEventListener('click', (e)=>{ e.preventDefault(); switchView(a.dataset.view); }));
  document.querySelectorAll('[data-view-link]').forEach(a=>a.addEventListener('click',(e)=>{ e.preventDefault(); switchView(a.dataset.viewLink); }));
  $('refreshProducts').onclick=loadProducts; $('productSearch').addEventListener('keydown',(e)=>{ if(e.key==='Enter') loadProducts(); });
  $('refreshOrders').onclick=loadOrders; $('orderStatusFilter').onchange=loadOrders;
  $('refreshCustomers').onclick=loadCustomers; $('refreshPayments').onclick=loadPayments; $('refreshReviews').onclick=loadReviews; $('refreshInquiries').onclick=loadInquiries;
  $('notifBtn').onclick=openNotifications;
  $('saveHeroBtn').onclick = async ()=>{ await api('/api/homepage/hero',{method:'PUT',body:JSON.stringify({key:'hero',title:$('heroTitle').value,subtitle:$('heroSubtitle').value,body:$('heroBody').value,buttonText:$('heroBtnText').value,buttonLink:$('heroBtnLink').value,secondaryButtonText:$('heroBtn2Text').value,secondaryButtonLink:$('heroBtn2Link').value,image:$('heroImage').value,isActive:true})}); MM.toast('Hero saved'); };
  $('saveContentBtn').onclick = async ()=>{ await api('/api/settings',{method:'PUT',body:JSON.stringify({aboutUs:$('contentAbout').value,shippingPolicy:$('contentShipping').value,returnPolicy:$('contentReturn').value,privacyPolicy:$('contentPrivacy').value,termsAndConditions:$('contentTerms').value})}); MM.toast('Content saved'); };
  $('saveSettingsBtn').onclick = async ()=>{ await api('/api/settings',{method:'PUT',body:JSON.stringify({brandName:$('setBrandName').value,tagline:$('setTagline').value,contactEmail:$('setEmail').value,contactPhone:$('setPhone').value,whatsappNumber:$('setWhatsapp').value,businessCity:$('setBusinessCity').value,address:$('setAddress').value,defaultShippingCharge:Number($('setShip').value||0),freeShippingThreshold:Number($('setFreeShip').value||0),codEnabledGlobal:$('setCod').value==='true',onlinePaymentEnabledGlobal:$('setOnline').value==='true',paymentProvider:$('setProvider').value,paymentMode:$('setPayMode').value,footerAbout:$('setFooterAbout').value,announcementBar:$('setAnnouncement').value})}); MM.toast('Settings saved'); };
  bindCreates();
}

function initApp(){
  bindActionsOnce();
  connectSocket();
  const initial = (location.hash||'#dashboard').replace('#','');
  switchView(initial);
}
let actionsBound=false;
function bindActionsOnce(){ if(actionsBound) return; actionsBound=true; bindActions(); }

checkSession();
