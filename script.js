// 상태
const state = {
  products: [],
  category: 'all',
  sort: 'popular',
  keyword: '',
  cart: JSON.parse(localStorage.getItem('cart') || '[]'),
  favorites: JSON.parse(localStorage.getItem('favorites') || '[]'),
};

// 유틸
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('ko-KR') + '원';
function saveCart()      { localStorage.setItem('cart', JSON.stringify(state.cart)); }
function saveFavorites() { localStorage.setItem('favorites', JSON.stringify(state.favorites)); }

// 필터·검색·정렬
function getFiltered() {
  let list = state.products.filter(p => {
    if (state.category !== 'all' && p.category !== state.category) return false;
    if (state.keyword) {
      const k = state.keyword.toLowerCase();
      if (!(p.name + p.description).toLowerCase().includes(k)) return false;
    }
    return true;
  });

  switch (state.sort) {
    case 'price-asc':  list.sort((a,b) => a.price - b.price); break;
    case 'price-desc': list.sort((a,b) => b.price - a.price); break;
    case 'name':       list.sort((a,b) => a.name.localeCompare(b.name)); break;
    default:           list.sort((a,b) => b.popular - a.popular);
  }
  return list;
}

// ── 상품 카드 렌더링 ────────────────────────
function renderProducts() {
  const list = getFiltered();
  const grid = $('productGrid');
  $('emptyMsg').hidden = list.length > 0;

  grid.innerHTML = list.map(p => {
    const fav = state.favorites.includes(p.id);
    return `
      <article class="product-card">
        <img class="product-img" src="${p.image}" alt="${p.name}">
        <div class="product-body">
          <h3 class="product-name">${p.name}</h3>
          <p class="product-desc">${p.description}</p>
          <div class="product-foot">
            <span class="product-price">${fmt(p.price)}</span>
            <div class="product-actions">
              <button class="btn-fav ${fav ? 'active' : ''}"
                      data-action="fav" data-id="${p.id}"
                      aria-label="찜하기">
                <i class="fa-${fav ? 'solid' : 'regular'} fa-heart"></i>
              </button>
              <button class="btn-add" data-action="add" data-id="${p.id}">담기</button>
            </div>
          </div>
        </div>
      </article>`;
  }).join('');
}

// ── 장바구니 CRUD ───────────────────────────
function addToCart(id) {
  const exist = state.cart.find(i => i.id === id);
  if (exist) exist.qty++;
  else state.cart.push({ id, qty: 1 });
  saveCart();
  renderCart();
  showToast('장바구니에 담았습니다');
}
function changeQty(id, delta) {
  const item = state.cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) state.cart = state.cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}
function toggleFavorite(id) {
  if (state.favorites.includes(id)) {
    state.favorites = state.favorites.filter(f => f !== id);
  } else {
    state.favorites.push(id);
  }
  saveFavorites();
  renderProducts();
}

// ── 장바구니 렌더링 ─────────────────────────
function renderCart() {
  const list = $('cartList');
  let total = 0;
  let count = 0;

  list.innerHTML = state.cart.map(item => {
    const p = state.products.find(x => x.id === item.id);
    if (!p) return '';
    total += p.price * item.qty;
    count += item.qty;
    return `
      <li class="cart-item">
        <img src="${p.image}" alt="${p.name}">
        <div style="flex:1">
          <div>${p.name}</div>
          <div style="color:#666;font-size:0.85rem">${fmt(p.price)}</div>
          <div class="qty-btns">
            <button data-action="dec" data-id="${p.id}">−</button>
            <span>${item.qty}</span>
            <button data-action="inc" data-id="${p.id}">+</button>
            <button data-action="remove" data-id="${p.id}" style="margin-left:8px">✕</button>
          </div>
        </div>
      </li>`;
  }).join('') || '<p style="text-align:center;color:#999;padding:40px 0">장바구니가 비었습니다</p>';

  $('cartTotal').textContent = total.toLocaleString('ko-KR');
  $('cartCount').textContent = count;
}

// ── Toast 알림 ──────────────────────────────
let toastTimer;
function showToast(msg) {
  const toast = $('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}

// ── 패널 열기·닫기 ──────────────────────────
function openCart()  { $('cartPanel').classList.add('open'); $('overlay').classList.add('show'); }
function closeCart() { $('cartPanel').classList.remove('open'); $('overlay').classList.remove('show'); }

// ── 이벤트 위임 ────────────────────────────
$('productGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  if (btn.dataset.action === 'add') addToCart(id);
  if (btn.dataset.action === 'fav') toggleFavorite(id);
});

$('cartList').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  if (btn.dataset.action === 'inc') changeQty(id, +1);
  if (btn.dataset.action === 'dec') changeQty(id, -1);
  if (btn.dataset.action === 'remove') {
    state.cart = state.cart.filter(i => i.id !== id);
    saveCart(); renderCart();
  }
});

document.querySelector('.categories').addEventListener('click', (e) => {
  const btn = e.target.closest('.cat-btn');
  if (!btn) return;
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  state.category = btn.dataset.category;
  renderProducts();
});

$('sortSelect').addEventListener('change', (e) => {
  state.sort = e.target.value;
  renderProducts();
});

// 검색 (디바운스)
let searchTimer;
$('searchInput').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.keyword = e.target.value.trim();
    renderProducts();
  }, 300);
});

$('cartBtn').addEventListener('click', openCart);
$('closeCart').addEventListener('click', closeCart);
$('overlay').addEventListener('click', closeCart);
$('checkoutBtn').addEventListener('click', () => {
  if (state.cart.length === 0) return showToast('장바구니가 비었습니다');
  showToast('주문이 완료되었습니다 🎉');
  state.cart = [];
  saveCart();
  renderCart();
  closeCart();
});

// 데이터 로드
async function init() {
  const res = await fetch('products.json');
  state.products = await res.json();
  renderProducts();
  renderCart();
}

init();
