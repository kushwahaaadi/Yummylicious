import { state } from './state.js';
import { foodCourts } from './data.js';
import { addToCart, removeFromCart } from './cart.js';
import { checkout } from './api.js';

const PLACEHOLDER = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=70';

// ── TOAST NOTIFICATIONS ──
export function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  const msgEl = document.getElementById('toastMsg');
  const icon = document.getElementById('toastIcon');

  msgEl.textContent = msg;
  icon.textContent = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';

  toast.classList.remove('show');
  void toast.offsetWidth;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3200);
}

// ── Ripple Effect ──
export function addRipple(e) {
  const btn = e.currentTarget;
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2;
  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.style.width = ripple.style.height = size + 'px';
  ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
  ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
  btn.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove());
}

// ── Update Token Displays ──
export function updateTokenDisplays() {
  document.querySelectorAll('.token-balance-display').forEach((el) => {
    el.textContent = state.userTokens;
  });

  const cartBal = document.getElementById('cartBalanceDisplay');
  if (cartBal) {
    cartBal.textContent = state.userTokens + ' tokens';
  }
}

// ── Promo Banner ──
export function updatePromoBanner(isLoggedIn) {
  const banner = document.getElementById('promoBanner');
  if (banner) {
    banner.style.display = isLoggedIn ? 'none' : '';
  }
}

// ── Sync Cart Counts ──
export function syncCartCounts() {
  const total = state.cart.reduce((s, i) => s + i.qty, 0);
  document.querySelectorAll('.cart-count-display').forEach((el) => {
    el.textContent = total;
  });
}

// ── Time Slots ──
export function generateTimeSlots() {
  const slots = [];
  function fmt12(h, m) {
    const ampm = h < 12 ? 'AM' : 'PM';
    const hh = h % 12 || 12;
    return `${hh}:${m.toString().padStart(2, '0')} ${ampm}`;
  }
  for (let h = 8; h < 22; h++) {
    for (let m = 0; m < 60; m += 15) {
      const start = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
      const endM = m + 15;
      const endH = endM >= 60 ? h + 1 : h;
      const end = `${endH.toString().padStart(2, '0')}:${(endM % 60).toString().padStart(2, '0')}`;
      const label = `${fmt12(h, m)} – ${fmt12(endH, endM % 60)}`;
      slots.push({ value: start, label });
    }
  }
  return slots;
}

export function renderTimeSlots() {
  const grid = document.getElementById('timeslotGrid');
  const slots = generateTimeSlots();
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  grid.innerHTML = '';

  slots.forEach((slot) => {
    const [sh, sm] = slot.value.split(':').map(Number);
    const slotMins = sh * 60 + sm;
    const isPast = slotMins <= nowMins;

    const btn = document.createElement('button');
    btn.className = 'slot-btn'
      + (isPast ? ' slot-past' : '')
      + (state.selectedSlot === slot.value ? ' slot-active' : '');
    btn.textContent = slot.label;
    btn.disabled = isPast;

    btn.onclick = () => {
      state.selectedSlot = slot.value;
      document.getElementById('noSlotMsg').style.display = 'none';
      renderTimeSlots();
    };

    grid.appendChild(btn);
  });

  const firstActive = grid.querySelector('.slot-btn:not(.slot-past)');
  if (firstActive) {
    firstActive.scrollIntoView({ block: 'nearest', inline: 'start' });
  }
}

// ── Cart UI ──
export function renderCart() {
  const scroll = document.getElementById('cartItemsScroll');
  scroll.innerHTML = '';
  let total = 0;

  if (state.cart.length === 0) {
    scroll.innerHTML = `
      <div class="empty-cart-msg">
        <div class="icon" style="font-size: 56px; margin-bottom: 16px; opacity: 0.5;">🛍️</div>
        <div style="font-size: 18px; font-weight: 700; color: var(--text); margin-bottom: 8px;">
          Your cart is empty
        </div>
        <span style="font-size:14px;color:var(--muted)">
          Looks like you haven't added anything yet. <br>Add something delicious!
        </span>
      </div>`;
    document.getElementById('grandTotal').textContent = '🪙 0';
    document.getElementById('subtotalVal').textContent = '₹ 0';
    document.getElementById('timeslotSection').style.display = 'none';
    document.getElementById('checkoutBtn').disabled = false;
    document.getElementById('insufficientMsg').style.display = 'none';
    return;
  }

  document.getElementById('timeslotSection').style.display = 'block';

  const byCourt = {};
  state.cart.forEach((item) => {
    if (!byCourt[item.court]) byCourt[item.court] = [];
    byCourt[item.court].push(item);
  });

  Object.entries(byCourt).forEach(([court, items]) => {
    const courtLabel = document.createElement('div');
    courtLabel.className = 'cart-court-label';
    courtLabel.textContent = '📍 ' + court;
    scroll.appendChild(courtLabel);

    items.forEach((item) => {
      const globalIdx = state.cart.indexOf(item);
      const itemTotal = item.price * item.qty;
      total += itemTotal;

      const row = document.createElement('div');
      row.className = 'cart-item-row';
      row.innerHTML = `
        <span class="cart-item-name">${item.name}</span>
        <span class="cart-item-price">₹${item.price}</span>
        <span class="cart-item-qty">×${item.qty}</span>
        <span class="cart-item-total">₹${itemTotal}</span>
        <span class="cart-item-remove" data-idx="${globalIdx}" aria-label="Remove item">✕</span>`;
      
      row.querySelector('.cart-item-remove').onclick = () => {
        removeFromCart(globalIdx, () => {
          syncCartCounts();
          renderCart();
          renderTimeSlots();
          renderDishes();
        });
      };
      scroll.appendChild(row);
    });
  });

  document.getElementById('subtotalVal').textContent = '₹ ' + total;
  document.getElementById('grandTotal').textContent = '🪙 ' + total;
  document.getElementById('cartBalanceDisplay').textContent = state.userTokens + ' tokens';

  if (state.currentUser && state.userTokens < total) {
    document.getElementById('insufficientMsg').style.display = 'block';
    document.getElementById('checkoutBtn').disabled = true;
    document.getElementById('checkoutBtn').textContent = 'Not Enough Tokens';
  } else {
    document.getElementById('insufficientMsg').style.display = 'none';
    document.getElementById('checkoutBtn').disabled = false;
    document.getElementById('checkoutBtn').textContent = state.currentUser
      ? 'Pay with Tokens'
      : 'Login to Order';
  }
}

export function openCart() {
  renderCart();
  renderTimeSlots();
  document.getElementById('cartPopup').classList.add('open');
}

export function closeCart() {
  const cartBox = document.querySelector('.cart-box');
  cartBox.style.transition = 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s';
  cartBox.style.transform = 'translateX(100%)';
  cartBox.style.opacity = '0';

  setTimeout(() => {
    document.getElementById('cartPopup').classList.remove('open');
    cartBox.style.transform = '';
    cartBox.style.opacity = '';
    cartBox.style.transition = '';
  }, 300);
}

// ── Dishes UI ──
export function renderDishes() {
  if (!state.currentCourt) return;
  const searchQuery = document.getElementById('searchInput').value.toLowerCase();
  const dishes = foodCourts[state.currentCourt].dishes;
  const container = document.getElementById('dishesContainer');
  container.innerHTML = '';

  const filtered = dishes.filter((d) => {
    const matchesSearch = d.name.toLowerCase().includes(searchQuery);
    if (state.currentFilter === 'veg') return matchesSearch && d.veg === true;
    if (state.currentFilter === 'nonveg') return matchesSearch && d.veg === false;
    return matchesSearch;
  });

  document.getElementById('resultsCount').innerHTML =
    `Showing <span>${filtered.length}</span> of ${dishes.length} items`;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="no-results">
        <h3>No items found</h3>
        <p>Try a different search or filter.</p>
      </div>`;
    return;
  }

  filtered.forEach((dish, idx) => {
    const dotColor = dish.veg ? 'var(--veg)' : 'var(--nonveg)';
    const delay = (idx % 10) + 1;
    const card = document.createElement('div');
    card.className = \`dish-card fade-up delay-\${delay}\`;

    const cartItem = state.cart.find((i) => i.name === dish.name);
    const badgeHtml = cartItem
      ? \`<div class="in-cart-badge">\${cartItem.qty} in cart</div>\`
      : '';

    card.innerHTML = \`
      <div class="dish-img-wrap skeleton">
        <img src="\${dish.image || PLACEHOLDER}" alt="\${dish.name}" loading="lazy"
             onload="this.parentElement.classList.remove('skeleton')">
        \${badgeHtml}
      </div>
      <div class="dish-body">
        <div class="dish-type-dot" style="background:\${dotColor};border-color:\${dotColor};"></div>
        <div class="dish-name">\${dish.name}</div>
        <div class="dish-price">
          ₹ \${dish.price}
          <span style="font-size:11px;color:var(--muted);font-weight:400;">· 🪙 \${dish.price}</span>
        </div>
        <div class="qty-row">
          <button class="qty-btn minus" aria-label="Decrease quantity">−</button>
          <span class="qty-num">1</span>
          <button class="qty-btn plus" aria-label="Increase quantity">+</button>
        </div>
        <button class="add-btn">Add to Cart</button>
      </div>\`;

    const minus = card.querySelector('.minus');
    const plus = card.querySelector('.plus');
    const qtyEl = card.querySelector('.qty-num');
    const addBtn = card.querySelector('.add-btn');

    minus.addEventListener('click', () => {
      const currentQty = parseInt(qtyEl.textContent);
      if (currentQty > 1) qtyEl.textContent = currentQty - 1;
    });

    plus.addEventListener('click', () => {
      qtyEl.textContent = parseInt(qtyEl.textContent) + 1;
    });

    addBtn.addEventListener('click', (e) => {
      addToCart(dish.name, dish.price, parseInt(qtyEl.textContent), state.currentCourt, () => {
        syncCartCounts();
        document.querySelectorAll('.cart-pill').forEach((el) => {
          el.classList.remove('jiggle');
          void el.offsetWidth;
          el.classList.add('jiggle');
        });
      });
      addBtn.textContent = '✓ Added!';
      addBtn.classList.add('added');
      addRipple(e);

      setTimeout(() => {
        addBtn.textContent = 'Add to Cart';
        addBtn.classList.remove('added');
        qtyEl.textContent = 1;
        renderDishes();
      }, 1000);
    });

    container.appendChild(card);
  });
}

export function setFilterUI(f) {
  document.getElementById('filterAll').className =
    'filter-btn' + (f === 'all' ? ' active-all' : '');
  document.getElementById('filterVeg').className =
    'filter-btn' + (f === 'veg' ? ' active-veg' : '');
  document.getElementById('filterNonveg').className =
    'filter-btn' + (f === 'nonveg' ? ' active-nonveg' : '');
}

export function showOrderPage(courtName) {
  state.currentCourt = courtName;
  state.currentFilter = 'all';
  state.selectedSlot = null;

  const mainPage = document.getElementById('mainPage');
  const orderPage = document.getElementById('orderPage');

  mainPage.style.opacity = '0';
  mainPage.style.transform = 'translateY(-10px)';
  mainPage.style.transition = 'opacity 0.3s, transform 0.3s';

  setTimeout(() => {
    mainPage.style.display = 'none';
    orderPage.style.display = 'block';
    orderPage.classList.add('page-fade-in');

    document.getElementById('orderTitle').textContent = courtName;
    document.getElementById('orderCuisineLabel').textContent = foodCourts[courtName].cuisine;
    document.getElementById('searchInput').value = '';

    setFilterUI('all');
    renderDishes();
    window.scrollTo(0, 0);
    syncCartCounts();

    setTimeout(() => orderPage.classList.remove('page-fade-in'), 500);
  }, 250);
}

export function showMainPage() {
  const mainPage = document.getElementById('mainPage');
  const orderPage = document.getElementById('orderPage');

  orderPage.style.opacity = '0';
  orderPage.style.transform = 'translateY(-10px)';
  orderPage.style.transition = 'opacity 0.3s, transform 0.3s';

  setTimeout(() => {
    orderPage.style.display = 'none';
    orderPage.style.opacity = '';
    orderPage.style.transform = '';

    mainPage.style.display = 'block';
    mainPage.style.opacity = '';
    mainPage.style.transform = '';
    mainPage.classList.add('page-fade-in');

    window.scrollTo(0, 0);
    setTimeout(() => mainPage.classList.remove('page-fade-in'), 500);
  }, 250);
}

export function showConfirmation(orderId, slot, items, total) {
  document.getElementById('confirmOrderId').textContent = '#' + orderId;
  document.getElementById('confirmSlot').innerHTML =
    \`⏱️ Pickup slot: <strong>\${slot}</strong>\`;
  document.getElementById('confirmItems').innerHTML =
    items.map((i) => \`<span>\${i.name} ×\${i.qty}</span>\`).join('');
  document.getElementById('confirmTotal').innerHTML =
    \`🪙 \${total} tokens used\`;
  document.getElementById('confirmPopup').classList.add('open');
}
