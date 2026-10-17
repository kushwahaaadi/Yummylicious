import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore, doc, getDoc, updateDoc, addDoc,
  collection, query, where, orderBy, getDocs,
  serverTimestamp, increment, runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ── Firebase Config ──
const firebaseConfig = {
  apiKey: "AIzaSyCaXRtutZ8oJbJIME8mfUf3lFyIcyq5vzo",
  authDomain: "yummylicious-b58c8.firebaseapp.com",
  projectId: "yummylicious-b58c8",
  storageBucket: "yummylicious-b58c8.firebasestorage.app",
  messagingSenderId: "18438308478",
  appId: "1:18438308478:web:245ac251940787ee888e2f",
  measurementId: "G-EVGNQ9T4LT",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ── App State ──
let currentUser = null;
let userTokens = 0;
let cart = [];
let currentFilter = 'all';
let currentCourt = null;
let selectedSlot = null;
let foodCourts = {};

async function fetchMenus() {
  try {
    const snap = await getDocs(collection(db, 'foodCourts'));
    snap.forEach(doc => {
      foodCourts[doc.id] = doc.data();
    });
  } catch(e) {
    console.error("Failed to fetch menus from Firestore", e);
  }

  // Fallback: if Firestore returned nothing, use local data
  if (Object.keys(foodCourts).length === 0) {
    try {
      const { foodCourts: localData } = await import('./data.js');
      Object.assign(foodCourts, localData);
      console.info("Using local menu data as fallback");
    } catch(e2) {
      console.error("Failed to load local menu data", e2);
    }
  }
}

const PLACEHOLDER = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=70';

// ══════════════════════════════════════════
//  INTERSECTION OBSERVER — Scroll Reveals
// ══════════════════════════════════════════

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// ══════════════════════════════════════════
//  HERO FLOATING PARTICLES
// ══════════════════════════════════════════

(function initHeroParticles() {
  const canvas = document.getElementById('heroParticles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const emojis = ['🍛', '🍔', '🥢', '☕', '🧃', '🍜', '🍕', '🧇', '🥤', '🍟'];

  let particles = [];

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
  }

  function createParticle() {
    return {
      x: Math.random() * canvas.width,
      y: canvas.height + 20,
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
      size: 16 + Math.random() * 14,
      speed: 0.3 + Math.random() * 0.6,
      drift: (Math.random() - 0.5) * 0.4,
      opacity: 0.15 + Math.random() * 0.2,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 1,
    };
  }

  function init() {
    resize();
    particles = [];
    for (let i = 0; i < 12; i++) {
      const p = createParticle();
      p.y = Math.random() * canvas.height; // spread initially
      particles.push(p);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = p.opacity;
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.font = `${p.size}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.emoji, 0, 0);
      ctx.restore();

      p.y -= p.speed;
      p.x += p.drift;
      p.rotation += p.rotSpeed;

      if (p.y < -30) {
        Object.assign(p, createParticle());
      }
    });
    requestAnimationFrame(draw);
  }

  init();
  draw();
  window.addEventListener('resize', () => {
    resize();
  });
})();

// ══════════════════════════════════════════
//  CURSOR GLOW (Desktop Only)
// ══════════════════════════════════════════

(function initCursorGlow() {
  const glow = document.getElementById('cursorGlow');
  if (!glow || window.matchMedia('(pointer: coarse)').matches) return;

  let mouseX = 0, mouseY = 0;
  let glowX = 0, glowY = 0;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (!glow.classList.contains('active')) glow.classList.add('active');
  });

  document.addEventListener('mouseleave', () => {
    glow.classList.remove('active');
  });

  function animate() {
    glowX += (mouseX - glowX) * 0.12;
    glowY += (mouseY - glowY) * 0.12;
    glow.style.left = glowX + 'px';
    glow.style.top = glowY + 'px';
    requestAnimationFrame(animate);
  }
  animate();
})();

// ══════════════════════════════════════════
//  ANIMATED COUNTER — Hero Stats
// ══════════════════════════════════════════

function animateCounter(el, target, duration = 1200) {
  const start = 0;
  const startTime = performance.now();
  const suffix = el.textContent.replace(/[0-9]/g, '');

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // Ease out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(start + (target - start) * eased);
    el.textContent = current + suffix;

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

// Observe hero stats for counter animation
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const count = parseInt(el.dataset.count);
      if (!isNaN(count) && count > 0) {
        animateCounter(el, count);
      }
      counterObserver.unobserve(el);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('[data-count]').forEach((el) => counterObserver.observe(el));

// ══════════════════════════════════════════
//  RIPPLE EFFECT — Buttons
// ══════════════════════════════════════════

function addRipple(e) {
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

// Apply ripple to primary buttons
document.querySelectorAll('.card-btn, .checkout-btn, .submit-btn, .promo-btn').forEach((btn) => {
  btn.classList.add('ripple-container');
  btn.addEventListener('click', addRipple);
});

// ══════════════════════════════════════════
//  PROMO BANNER — Hide when logged in
// ══════════════════════════════════════════

function updatePromoBanner(isLoggedIn) {
  const banner = document.getElementById('promoBanner');
  if (banner) {
    banner.style.display = isLoggedIn ? 'none' : '';
  }
}

// ══════════════════════════════════════════
//  TIME SLOT GENERATOR (8 AM – 10 PM, 15-min blocks)
// ══════════════════════════════════════════

function fmt12(h, m) {
  const ampm = h < 12 ? 'AM' : 'PM';
  const hh = h % 12 || 12;
  return `${hh}:${m.toString().padStart(2, '0')} ${ampm}`;
}

function generateTimeSlots() {
  const slots = [];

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

// ══════════════════════════════════════════
//  AUTH STATE
// ══════════════════════════════════════════

onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;
    const snap = await getDoc(doc(db, 'users', user.uid));

    if (snap.exists()) {
      const data = snap.data();
      userTokens = data.tokens ?? 0;
      const name = data.name || user.email;
      const initials = name.charAt(0).toUpperCase();

      document.getElementById('loginNavBtn').style.display = 'none';
      document.querySelectorAll('.token-pill').forEach((el) => {
        el.style.display = 'flex';
      });
      document.getElementById('userMenuBtn').style.display = 'flex';
      document.getElementById('userAvatar').textContent = initials;
      document.getElementById('userName').textContent = name.split(' ')[0];
      updateTokenDisplays();
      document.getElementById('balanceRow').style.display = 'flex';
      updatePromoBanner(true);
    }
  } else {
    currentUser = null;
    userTokens = 0;

    document.getElementById('loginNavBtn').style.display = '';
    document.querySelectorAll('.token-pill').forEach((el) => {
      el.style.display = 'none';
    });
    document.getElementById('userMenuBtn').style.display = 'none';
    document.getElementById('balanceRow').style.display = 'none';
    updatePromoBanner(false);
  }
});

function updateTokenDisplays() {
  document.querySelectorAll('.token-balance-display').forEach((el) => {
    el.textContent = userTokens;
  });

  const cartBal = document.getElementById('cartBalanceDisplay');
  if (cartBal) {
    cartBal.textContent = userTokens + ' tokens';
  }
}

// ══════════════════════════════════════════
//  TOAST NOTIFICATIONS
// ══════════════════════════════════════════

function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  const msgEl = document.getElementById('toastMsg');
  const icon = document.getElementById('toastIcon');

  msgEl.textContent = msg;
  icon.textContent = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';

  // Reset animation
  toast.classList.remove('show');
  void toast.offsetWidth;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3200);
}

// ══════════════════════════════════════════
//  MOBILE MENU
// ══════════════════════════════════════════

window.toggleMobileMenu = function () {
  document.getElementById('mobileNav').classList.toggle('open');
};

// ══════════════════════════════════════════
//  NAVIGATION — Smooth Page Transitions
// ══════════════════════════════════════════

window.showOrderPage = async function (courtName) {
  if (Object.keys(foodCourts).length === 0) {
    await fetchMenus();
  }

  // Guard: if court data is still missing, show an error instead of crashing
  if (!foodCourts[courtName]) {
    console.error(`Menu data for "${courtName}" not found.`);
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMsg');
    const toastIcon = document.getElementById('toastIcon');
    if (toast && toastMsg) {
      toastIcon.textContent = '⚠️';
      toastMsg.textContent = `Could not load menu for ${courtName}. Please try again.`;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 3500);
    }
    return;
  }
  
  currentCourt = courtName;
  currentFilter = 'all';
  selectedSlot = null;

  const mainPage = document.getElementById('mainPage');
  const orderPage = document.getElementById('orderPage');

  // Fade out main page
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

    // Clean up animation class
    setTimeout(() => orderPage.classList.remove('page-fade-in'), 500);
  }, 250);
};

window.showMainPage = function () {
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
};

// ══════════════════════════════════════════
//  DISHES — Filtering & Rendering
// ══════════════════════════════════════════

window.filterDishes = function () {
  renderDishes();
};

function renderDishes() {
  const searchQuery = document.getElementById('searchInput').value.toLowerCase();
  const dishes = foodCourts[currentCourt].dishes;
  const container = document.getElementById('dishesContainer');
  container.innerHTML = '';

  const filtered = dishes.filter((d) => {
    const matchesSearch = d.name.toLowerCase().includes(searchQuery);
    if (currentFilter === 'veg') return matchesSearch && d.veg === true;
    if (currentFilter === 'nonveg') return matchesSearch && d.veg === false;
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
    card.className = `dish-card fade-up delay-${delay}`;

    // Show "in cart" badge if this dish is already in cart
    const cartItem = cart.find((i) => i.name === dish.name);
    const badgeHtml = cartItem
      ? `<div class="in-cart-badge">${cartItem.qty} in cart</div>`
      : '';

    card.innerHTML = `
      <div class="dish-img-wrap skeleton">
        <img src="${dish.image || PLACEHOLDER}" alt="${dish.name}" loading="lazy"
             onload="this.parentElement.classList.remove('skeleton')">
        ${badgeHtml}
      </div>
      <div class="dish-body">
        <div class="dish-type-dot" style="background:${dotColor};border-color:${dotColor};"></div>
        <div class="dish-name">${dish.name}</div>
        <div class="dish-price">
          ₹ ${dish.price}
          <span style="font-size:11px;color:var(--muted);font-weight:400;">· 🪙 ${dish.price}</span>
        </div>
        <div class="qty-row">
          <button class="qty-btn minus" aria-label="Decrease quantity">−</button>
          <span class="qty-num">1</span>
          <button class="qty-btn plus" aria-label="Increase quantity">+</button>
        </div>
        <button class="add-btn">Add to Cart</button>
      </div>`;

    // Quantity controls
    const minus = card.querySelector('.minus');
    const plus = card.querySelector('.plus');
    const qtyEl = card.querySelector('.qty-num');
    const addBtn = card.querySelector('.add-btn');

    minus.addEventListener('click', () => {
      const currentQty = parseInt(qtyEl.textContent);
      if (currentQty > 1) {
        qtyEl.textContent = currentQty - 1;
        qtyEl.classList.remove('bump');
        void qtyEl.offsetWidth;
        qtyEl.classList.add('bump');
      }
    });

    plus.addEventListener('click', () => {
      qtyEl.textContent = parseInt(qtyEl.textContent) + 1;
      qtyEl.classList.remove('bump');
      void qtyEl.offsetWidth;
      qtyEl.classList.add('bump');
    });

    addBtn.addEventListener('click', (e) => {
      const added = addToCart(dish.name, dish.price, parseInt(qtyEl.textContent));
      
      if (added) {
        addBtn.textContent = '✓ Added!';
        addBtn.classList.add('added');

        // Ripple on add
        addRipple(e);

        setTimeout(() => {
          addBtn.textContent = 'Add to Cart';
          addBtn.classList.remove('added');
          qtyEl.textContent = 1;
          renderDishes(); // Re-render to update the in-cart badge
        }, 1000);
      } else {
        // Ripple on add (even if failed, for feedback)
        addRipple(e);
      }
    });

    container.appendChild(card);
  });
}

// ── Filter UI ──

window.setFilter = function (f) {
  currentFilter = f;
  setFilterUI(f);
  renderDishes();
};

function setFilterUI(f) {
  document.getElementById('filterAll').className =
    'filter-btn' + (f === 'all' ? ' active-all' : '');
  document.getElementById('filterVeg').className =
    'filter-btn' + (f === 'veg' ? ' active-veg' : '');
  document.getElementById('filterNonveg').className =
    'filter-btn' + (f === 'nonveg' ? ' active-nonveg' : '');
}

// ══════════════════════════════════════════
//  CART
// ══════════════════════════════════════════

function addToCart(name, price, qty) {
  // Check if cart already has items from a different food court
  if (cart.length > 0 && cart[0].court !== currentCourt) {
    showToast('You can only order from one food court at a time. Please clear your cart to switch.', 'error');
    return false;
  }

  const existing = cart.find((i) => i.name === name);

  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ name, price, qty, court: currentCourt });
  }

  syncCartCounts();
  showToast(`${name} added! 🛒`, 'success');

  // Trigger jiggle + pulse animation on all cart pills
  document.querySelectorAll('.cart-pill').forEach((el) => {
    el.classList.remove('jiggle', 'pulse-glow');
    void el.offsetWidth; // trigger reflow
    el.classList.add('jiggle', 'pulse-glow');
  });

  return true;
}

function syncCartCounts() {
  const total = cart.reduce((s, i) => s + i.qty, 0);
  document.querySelectorAll('.cart-count-display').forEach((el) => {
    el.textContent = total;
  });
}

// ══════════════════════════════════════════
//  TIME SLOTS
// ══════════════════════════════════════════

function renderTimeSlots() {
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
      + (selectedSlot === slot.value ? ' slot-active' : '');
    btn.textContent = slot.label;
    btn.disabled = isPast;

    btn.onclick = () => {
      selectedSlot = slot.value;
      document.getElementById('noSlotMsg').style.display = 'none';
      renderTimeSlots();
    };

    grid.appendChild(btn);
  });

  // Scroll first available slot into view
  const firstActive = grid.querySelector('.slot-btn:not(.slot-past)');
  if (firstActive) {
    firstActive.scrollIntoView({ block: 'nearest', inline: 'start' });
  }
}

// ── Cart Popup Controls ──

window.openCart = function () {
  renderCart();
  renderTimeSlots();
  document.getElementById('cartPopup').classList.add('open');
};

window.closeCart = function () {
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
};

// Close cart by clicking backdrop
document.getElementById('cartPopup')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('cartPopup')) {
    closeCart();
  }
});

// ══════════════════════════════════════════
//  CART — Rendering
// ══════════════════════════════════════════

function renderCart() {
  const scroll = document.getElementById('cartItemsScroll');
  scroll.innerHTML = '';
  let total = 0;

  // Empty state
  if (cart.length === 0) {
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

  // Group items by food court
  const byCourt = {};
  cart.forEach((item) => {
    if (!byCourt[item.court]) byCourt[item.court] = [];
    byCourt[item.court].push(item);
  });

  Object.entries(byCourt).forEach(([court, items]) => {
    const courtLabel = document.createElement('div');
    courtLabel.className = 'cart-court-label';
    courtLabel.textContent = '📍 ' + court;
    scroll.appendChild(courtLabel);

    items.forEach((item) => {
      const globalIdx = cart.indexOf(item);
      const itemTotal = item.price * item.qty;
      total += itemTotal;

      const row = document.createElement('div');
      row.className = 'cart-item-row';
      row.innerHTML = `
        <span class="cart-item-name">${item.name}</span>
        <span class="cart-item-price">₹${item.price}</span>
        <span class="cart-item-qty">×${item.qty}</span>
        <span class="cart-item-total">₹${itemTotal}</span>
        <span class="cart-item-remove" onclick="removeFromCart(${globalIdx})" aria-label="Remove item">✕</span>`;

      scroll.appendChild(row);
    });
  });

  // Update totals
  document.getElementById('subtotalVal').textContent = '₹ ' + total;
  document.getElementById('grandTotal').textContent = '🪙 ' + total;
  document.getElementById('cartBalanceDisplay').textContent = userTokens + ' tokens';

  // Check token sufficiency
  if (currentUser && userTokens < total) {
    document.getElementById('insufficientMsg').style.display = 'block';
    document.getElementById('checkoutBtn').disabled = true;
    document.getElementById('checkoutBtn').textContent = 'Not Enough Tokens';
  } else {
    document.getElementById('insufficientMsg').style.display = 'none';
    document.getElementById('checkoutBtn').disabled = false;
    document.getElementById('checkoutBtn').textContent = currentUser
      ? 'Pay with Tokens'
      : 'Login to Order';
  }
}

window.removeFromCart = function (i) {
  cart.splice(i, 1);
  syncCartCounts();
  renderCart();
  renderTimeSlots();
  renderDishes();
};

// ══════════════════════════════════════════
//  CHECKOUT
// ══════════════════════════════════════════

window.checkout = async function () {
  if (!currentUser) {
    closeCart();
    window.location.href = 'login.html';
    return;
  }

  if (cart.length === 0) {
    showToast('Your cart is empty!');
    return;
  }

  if (!selectedSlot) {
    document.getElementById('noSlotMsg').style.display = 'block';
    document.getElementById('timeslotSection').scrollIntoView({ behavior: 'smooth' });
    return;
  }

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  if (userTokens < total) {
    showToast('Not enough tokens!');
    return;
  }

  const btn = document.getElementById('checkoutBtn');
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner"></div> Placing order…';

  try {
    // SECURITY TODO: This should be handled by a Cloud Function!
    await updateDoc(doc(db, 'users', currentUser.uid), {
      tokens: increment(-total),
    });

    const slots = generateTimeSlots();
    const slotObj = slots.find((s) => s.value === selectedSlot);
    const slotLabel = slotObj ? slotObj.label : selectedSlot;
    const courts = [...new Set(cart.map((i) => i.court))];

    const orderRef = await addDoc(collection(db, 'orders'), {
      userId: currentUser.uid,
      userEmail: currentUser.email,
      items: cart.map((i) => ({
        name: i.name,
        price: i.price,
        qty: i.qty,
        court: i.court,
      })),
      total,
      tokensUsed: total,
      foodCourt: courts.join(', '),
      pickupSlot: selectedSlot,
      pickupSlotLabel: slotLabel,
      status: 'pending',
      createdAt: serverTimestamp(),
    });

    const shortId = orderRef.id.slice(-6).toUpperCase();
    userTokens -= total;
    updateTokenDisplays();
    closeCart();
    showConfirmation(shortId, slotLabel, cart, total);

    cart = [];
    selectedSlot = null;
    syncCartCounts();
    renderDishes();
  } catch (e) {
    showToast('Something went wrong. Please try again.', 'error');
    btn.disabled = false;
    btn.textContent = 'Pay with Tokens';
  }
};

// ── Order Confirmation ──

function showConfirmation(orderId, slot, items, total) {
  document.getElementById('confirmOrderId').textContent = '#' + orderId;
  document.getElementById('confirmSlot').innerHTML =
    `⏱️ Pickup slot: <strong>${slot}</strong>`;
  document.getElementById('confirmItems').innerHTML =
    items.map((i) => `<span>${i.name} ×${i.qty}</span>`).join('');
  document.getElementById('confirmTotal').innerHTML =
    `🪙 ${total} tokens used`;
  document.getElementById('confirmPopup').classList.add('open');

  // Confetti burst
  spawnConfetti();
}

function spawnConfetti() {
  const icon = document.querySelector('.confirm-icon');
  if (!icon) return;
  const colors = ['#FF6B00', '#FFAD42', '#8B5CF6', '#22c55e', '#facc15', '#ef4444', '#3b82f6'];
  for (let i = 0; i < 24; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    const angle = (Math.random() * 360) * (Math.PI / 180);
    const dist = 40 + Math.random() * 80;
    piece.style.setProperty('--cx', `${Math.cos(angle) * dist}px`);
    piece.style.setProperty('--cy', `${Math.sin(angle) * dist}px`);
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDelay = (Math.random() * 0.3) + 's';
    piece.style.left = '50%';
    piece.style.top = '50%';
    piece.style.width = (5 + Math.random() * 6) + 'px';
    piece.style.height = (5 + Math.random() * 6) + 'px';
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    icon.appendChild(piece);
    setTimeout(() => piece.remove(), 1500);
  }
}

window.closeConfirm = function () {
  document.getElementById('confirmPopup').classList.remove('open');
};

// ══════════════════════════════════════════
//  WALLET
// ══════════════════════════════════════════

window.openWallet = async function () {
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }

  const snap = await getDoc(doc(db, 'users', currentUser.uid));
  if (snap.exists()) {
    userTokens = snap.data().tokens ?? 0;
    document.getElementById('walletUserName').textContent =
      snap.data().name || currentUser.email;
    updateTokenDisplays();
  }

  await loadOrderHistory();
  document.getElementById('walletPopup').classList.add('open');
};

window.closeWallet = function () {
  document.getElementById('walletPopup').classList.remove('open');
};

window.logoutUser = async function () {
  await signOut(auth);
  closeWallet();
  window.location.reload();
};

// ── Order History ──

const STATUS_CONFIG = {
  pending:   { label: '🟡 Pending',   cls: 'status-pending' },
  preparing: { label: '🟠 Preparing', cls: 'status-preparing' },
  ready:     { label: '✅ Ready!',     cls: 'status-ready' },
};

async function loadOrderHistory() {
  const list = document.getElementById('orderHistoryList');
  list.innerHTML = '<div style="color:var(--muted);font-size:14px;padding:10px 0;">Loading…</div>';

  try {
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', currentUser.uid),
      orderBy('createdAt', 'desc'),
    );
    const snap = await getDocs(q);

    const orders = [];
    snap.forEach((d) => orders.push({ id: d.id, ...d.data() }));

    if (orders.length === 0) {
      list.innerHTML = `
        <div class="empty-cart-msg" style="padding: 30px 20px;">
          <div class="icon" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;">📜</div>
          <div style="font-size: 16px; font-weight: 700; color: var(--text);">No orders yet</div>
          <div style="font-size: 13px; color: var(--muted); margin-top: 6px;">
            Start exploring and order your favourite meals.
          </div>
        </div>`;
      return;
    }

    list.innerHTML = orders.map((o) => {
      const sc = STATUS_CONFIG[o.status] || STATUS_CONFIG.pending;
      const itemsSummary = (o.items || []).map((i) => `${i.name} ×${i.qty}`).join(' · ');
      const dateStr = o.createdAt
        ? new Date(o.createdAt.seconds * 1000).toLocaleString('en-IN')
        : '—';

      return `
        <div class="order-history-item">
          <div class="oh-top">
            <span style="font-size:13px;color:var(--muted);">${o.foodCourt || '—'}</span>
            <span class="order-status-badge ${sc.cls}">${sc.label}</span>
          </div>
          <div class="oh-items">${itemsSummary}</div>
          ${o.pickupSlotLabel ? `<div class="oh-slot">⏱️ ${o.pickupSlotLabel}</div>` : ''}
          <div class="oh-bottom">
            <span class="oh-total">🪙 ${o.tokensUsed}</span>
            <span class="oh-date">${dateStr}</span>
          </div>
          <div class="oh-id">Order #${o.id.slice(-6).toUpperCase()}</div>
        </div>`;
    }).join('');
  } catch (e) {
    list.innerHTML = '<div style="color:var(--muted);font-size:14px;">Could not load orders.</div>';
  }
}

// ══════════════════════════════════════════
//  VOUCHER REDEMPTION
// ══════════════════════════════════════════

function showVoucherMsg(msg, type) {
  const el = document.getElementById('redeemMsg');
  el.textContent = msg;
  el.className = 'msg ' + type;
}

window.redeemVoucher = async function () {
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }

  const code = document.getElementById('voucherInput').value.trim().toUpperCase();
  if (!code) {
    showVoucherMsg('Enter a voucher code.', 'error');
    return;
  }

  try {
    // SECURITY TODO: This should be handled by a Cloud Function!
    const snap = await getDocs(collection(db, 'vouchers'));
    let voucherDoc = null;

    snap.forEach((d) => {
      if (d.data().code === code && !d.data().usedBy) {
        voucherDoc = { id: d.id, ...d.data() };
      }
    });

    if (!voucherDoc) {
      showVoucherMsg('Invalid or already used code.', 'error');
      return;
    }

    await updateDoc(doc(db, 'vouchers', voucherDoc.id), {
      usedBy: currentUser.uid,
      usedByEmail: currentUser.email,
    });
    await updateDoc(doc(db, 'users', currentUser.uid), {
      tokens: increment(voucherDoc.value),
    });

    userTokens += voucherDoc.value;
    updateTokenDisplays();
    document.getElementById('voucherInput').value = '';
    showVoucherMsg(`🎉 Redeemed! +${voucherDoc.value} tokens added.`, 'success');
  } catch (e) {
    showVoucherMsg('Something went wrong. Try again.', 'error');
  }
};

// ══════════════════════════════════════════
//  PEER-TO-PEER TRANSFER
// ══════════════════════════════════════════
window.transferTokens = async function () {
  const email = document.getElementById('transferEmail').value.trim().toLowerCase();
  const amount = parseInt(document.getElementById('transferAmount').value, 10);
  const msgEl = document.getElementById('transferMsg');
  
  if (!email || !amount || amount <= 0) {
    msgEl.innerHTML = '<span style="color:var(--danger);">⚠️ Enter valid email and amount.</span>';
    return;
  }
  
  if (!currentUser) {
    msgEl.innerHTML = '<span style="color:var(--danger);">⚠️ Please log in.</span>';
    return;
  }
  
  if (email === currentUser.email) {
    msgEl.innerHTML = '<span style="color:var(--danger);">⚠️ Cannot transfer to yourself.</span>';
    return;
  }

  if (amount > userTokens) {
    msgEl.innerHTML = '<span style="color:var(--danger);">⚠️ Insufficient tokens.</span>';
    return;
  }

  try {
    msgEl.innerHTML = '<span style="color:var(--primary);">Processing...</span>';
    
    // Find the receiver user
    const q = query(collection(db, 'users'), where('email', '==', email));
    const snap = await getDocs(q);
    
    if (snap.empty) {
      msgEl.innerHTML = '<span style="color:var(--danger);">⚠️ User not found.</span>';
      return;
    }
    
    const receiverDoc = snap.docs[0];
    const receiverRef = receiverDoc.ref;
    const senderRef = doc(db, 'users', currentUser.uid);

    await runTransaction(db, async (transaction) => {
      const senderDoc = await transaction.get(senderRef);
      if (!senderDoc.exists()) throw new Error("Sender does not exist!");
      
      const currentTokens = senderDoc.data().tokens || 0;
      if (currentTokens < amount) throw new Error("Insufficient tokens.");
      
      transaction.update(senderRef, { tokens: currentTokens - amount });
      transaction.update(receiverRef, { tokens: increment(amount) });
    });

    msgEl.innerHTML = `<span style="color:var(--success);">✅ Successfully transferred ${amount} tokens to ${email}.</span>`;
    document.getElementById('transferEmail').value = '';
    document.getElementById('transferAmount').value = '';
    
    // Update local state and UI
    userTokens -= amount;
    updateTokenDisplays();
    document.getElementById('walletBalance').textContent = userTokens;

  } catch(e) {
    console.error(e);
    msgEl.innerHTML = `<span style="color:var(--danger);">⚠️ ${e.message}</span>`;
  }
};

// ══════════════════════════════════════════
//  CONTACT POPUP
// ══════════════════════════════════════════

window.closeContact = function () {
  document.getElementById('contactPopup').classList.remove('open');
};

document.getElementById('contact-link')?.addEventListener('click', () => {
  document.getElementById('contactPopup').classList.add('open');
});

document.getElementById('mobile-contact-link')?.addEventListener('click', () => {
  document.getElementById('contactPopup').classList.add('open');
});

document.getElementById('footer-contact-link')?.addEventListener('click', () => {
  document.getElementById('contactPopup').classList.add('open');
});

// Close overlays on backdrop click
['contactPopup', 'walletPopup', 'confirmPopup'].forEach((id) => {
  document.getElementById(id)?.addEventListener('click', (e) => {
    if (e.target.id === id) {
      e.target.classList.remove('open');
    }
  });
});

// ══════════════════════════════════════════
//  SCROLL TO TOP
// ══════════════════════════════════════════

window.addEventListener('scroll', () => {
  const btn = document.getElementById('scrollTopBtn');
  if (window.scrollY > 300) {
    btn.classList.add('visible');
  } else {
    btn.classList.remove('visible');
  }
});

// ══════════════════════════════════════════
//  GLOBAL SEARCH
// ══════════════════════════════════════════
document.getElementById('globalSearchInput')?.addEventListener('input', async (e) => {
  const query = e.target.value.toLowerCase();
  const searchSection = document.getElementById('globalSearchSection');
  const courtsSection = document.getElementById('courtsSection');
  const resultsContainer = document.getElementById('globalSearchResults');
  
  if (!searchSection || !courtsSection || !resultsContainer) return;
  
  if (query.length < 2) {
    searchSection.style.display = 'none';
    courtsSection.style.display = 'block';
    return;
  }
  
  if (Object.keys(foodCourts).length === 0) {
    await fetchMenus();
  }
  
  searchSection.style.display = 'block';
  courtsSection.style.display = 'none';
  resultsContainer.innerHTML = '';
  
  let found = 0;
  for (const [courtName, court] of Object.entries(foodCourts)) {
    court.dishes.forEach((dish) => {
      if (dish.name.toLowerCase().includes(query)) {
        found++;
        const dotColor = dish.veg ? 'var(--veg)' : 'var(--nonveg)';
        const delay = (found % 10) + 1;
        
        const card = document.createElement('div');
        card.className = `dish-card fade-up delay-${delay}`;
        card.style.cursor = 'pointer';
        card.onclick = () => {
          document.getElementById('globalSearchInput').value = '';
          searchSection.style.display = 'none';
          courtsSection.style.display = 'block';
          showOrderPage(courtName).then(() => {
            const localSearch = document.getElementById('searchInput');
            localSearch.value = dish.name;
            filterDishes();
          });
        };
        
        card.innerHTML = `
          <div class="dish-img-wrap skeleton">
            <img src="${dish.image || PLACEHOLDER}" alt="${dish.name}" loading="lazy" onload="this.parentElement.classList.remove('skeleton')">
          </div>
          <div class="dish-body">
            <div class="dish-type-dot" style="background:${dotColor};border-color:${dotColor};"></div>
            <div class="dish-name">${dish.name}</div>
            <div class="dish-price">₹ ${dish.price}</div>
            <div style="font-size:12px; color:var(--primary); margin-top:10px;">Available at ${courtName} →</div>
          </div>
        `;
        resultsContainer.appendChild(card);
      }
    });
  }
  
  if (found === 0) {
    resultsContainer.innerHTML = '<div style="color: #fff; opacity: 0.7; grid-column: 1/-1;">No dishes found. Try another search.</div>';
  }
});
