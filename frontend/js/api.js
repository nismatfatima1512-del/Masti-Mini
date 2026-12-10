const API_BASE = '';

async function api(path, options = {}) {
  const res = await fetch(API_BASE + path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    credentials: 'include',
    ...options,
  });
  const data = await res.json().catch(() => ({ success: false, message: 'Invalid server response' }));
  if (!res.ok || data.success === false) {
    const err = new Error(data.message || 'Request failed');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

const get = (path) => api(path);
const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body || {}) });
const put = (path, body) => api(path, { method: 'PUT', body: JSON.stringify(body || {}) });
const del = (path) => api(path, { method: 'DELETE' });

function qs(sel, root=document){ return root.querySelector(sel); }
function qsa(sel, root=document){ return [...root.querySelectorAll(sel)]; }
function esc(str=''){ return String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
function fmtPrice(n){ return 'Rs. ' + Number(n||0).toLocaleString('en-PK'); }
function imgUrl(src, fallback=''){
  if (!src) return fallback || 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=800&q=80&auto=format&fit=crop';
  if (/^https?:\/\//i.test(src)) return src;
  return src.startsWith('/') ? src : '/' + src;
}
function getParam(name){ return new URLSearchParams(location.search).get(name); }
function toast(msg, type='success'){
  let wrap = qs('.toast-wrap');
  if(!wrap){ wrap = document.createElement('div'); wrap.className='toast-wrap'; document.body.appendChild(wrap); }
  const t = document.createElement('div'); t.className = `toast toast-${type}`; t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(()=>{ t.classList.add('show'); }, 10);
  setTimeout(()=>{ t.classList.remove('show'); setTimeout(()=>t.remove(), 300); }, 2800);
}

function getCartSession(){ return localStorage.getItem('mm_cart_session') || ''; }
function setCartSession(id){ if(id) localStorage.setItem('mm_cart_session', id); }
function cartHeaders(){ const s = getCartSession(); return s ? { 'x-cart-session': s } : {}; }
async function apiCart(path, options={}){
  const res = await fetch(API_BASE + path, { headers: { 'Content-Type': 'application/json', ...cartHeaders(), ...(options.headers||{}) }, credentials:'include', ...options });
  const data = await res.json().catch(()=>({success:false,message:'Invalid server response'}));
  if(!res.ok || data.success===false){ const e=new Error(data.message||'Request failed'); e.data=data; throw e; }
  if(data.data?.sessionId) setCartSession(data.data.sessionId);
  return data;
}

const CartAPI = {
  get: () => apiCart('/api/cart'),
  add: (productId, quantity=1) => apiCart('/api/cart/items', { method:'POST', body: JSON.stringify({productId, quantity}) }),
  update: (productId, quantity) => apiCart(`/api/cart/items/${productId}`, { method:'PUT', body: JSON.stringify({quantity}) }),
  remove: (productId) => apiCart(`/api/cart/items/${productId}`, { method:'DELETE' }),
  clear: () => apiCart('/api/cart', { method:'DELETE' }),
};

async function refreshCartBadge(){
  try{
    const d = await CartAPI.get();
    const count = d.data?.cart?.count || 0;
    qsa('[data-cart-count]').forEach(el => { el.textContent = count; el.style.display = count>0 ? '' : 'none'; });
    return d.data.cart;
  }catch(e){ /* ignore */ }
}

async function refreshWishlistBadge(){
  try{
    const d = await get('/api/wishlist');
    const count = (d.data?.items || []).length;
    qsa('[data-wish-count]').forEach(el => { el.textContent = count; el.style.display = count>0 ? '' : 'none'; });
  }catch(e){ /* not logged in */ }
}

function setYear(){ const y = qs('[data-year]'); if(y) y.textContent = new Date().getFullYear(); }

function renderStars(rating=0){
  const r = Math.round(Number(rating)||0);
  let out=''; for(let i=1;i<=5;i++) out += `<i class="fa-${i<=r?'solid':'regular'} fa-star"></i>`;
  return out;
}

function getBasePath(){
  // Works both when served by Express (root=/) and when opened as local files.
  const p = (location.pathname || '/').replace(/\\/g, '/');
  // If page is inside /pages/ or /admin/, base is everything before that folder.
  const pagesIdx = p.indexOf('/pages/');
  if (pagesIdx !== -1) return p.slice(0, pagesIdx + 1);
  const adminIdx = p.indexOf('/admin/');
  if (adminIdx !== -1) return p.slice(0, adminIdx + 1);
  // Otherwise we're at the frontend root (index.html or /).
  if (p.endsWith('/')) return p;
  return p.replace(/[^/]*$/, '');
}

const basePath = getBasePath();

function pageUrl(path){
  if (!path) return basePath;
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('mailto:') || path.startsWith('tel:') || path.startsWith('#')) return path;
  // normalize absolute local paths like /pages/shop.html to work in file:// and server modes
  if (path.startsWith('/')) return basePath + path.replace(/^\//, '');
  return path;
}
window.MM = { api, get, post, put, del, qs, qsa, esc, fmtPrice, imgUrl, getParam, toast, CartAPI, refreshCartBadge, refreshWishlistBadge, setYear, renderStars, getCartSession, basePath, getBasePath, pageUrl };
