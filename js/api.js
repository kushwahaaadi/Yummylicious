import { db } from './firebase-config.js';
import { state } from './state.js';
import { 
  collection, doc, getDoc, getDocs, updateDoc, addDoc, 
  query, where, orderBy, serverTimestamp, increment 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { showToast, showConfirmation, generateTimeSlots, updateTokenDisplays, closeCart } from './ui.js';
import { clearCart, syncCartCounts } from './cart.js';
import { renderDishes } from './ui.js';

export async function checkout() {
  if (!state.currentUser) {
    closeCart();
    window.location.href = 'login.html';
    return;
  }

  if (state.cart.length === 0) {
    showToast('Your cart is empty!');
    return;
  }

  if (!state.selectedSlot) {
    document.getElementById('noSlotMsg').style.display = 'block';
    document.getElementById('timeslotSection').scrollIntoView({ behavior: 'smooth' });
    return;
  }

  const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);

  if (state.userTokens < total) {
    showToast('Not enough tokens!');
    return;
  }

  const btn = document.getElementById('checkoutBtn');
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner"></div> Placing order…';

  try {
    // SECURITY TODO: This should be handled by a Cloud Function!
    await updateDoc(doc(db, 'users', state.currentUser.uid), {
      tokens: increment(-total),
    });

    const slots = generateTimeSlots();
    const slotObj = slots.find((s) => s.value === state.selectedSlot);
    const slotLabel = slotObj ? slotObj.label : state.selectedSlot;
    const courts = [...new Set(state.cart.map((i) => i.court))];

    const orderRef = await addDoc(collection(db, 'orders'), {
      userId: state.currentUser.uid,
      userEmail: state.currentUser.email,
      items: state.cart.map((i) => ({
        name: i.name,
        price: i.price,
        qty: i.qty,
        court: i.court,
      })),
      total,
      tokensUsed: total,
      foodCourt: courts.join(', '),
      pickupSlot: state.selectedSlot,
      pickupSlotLabel: slotLabel,
      status: 'pending',
      createdAt: serverTimestamp(),
    });

    const shortId = orderRef.id.slice(-6).toUpperCase();
    state.userTokens -= total;
    updateTokenDisplays();
    closeCart();
    showConfirmation(shortId, slotLabel, state.cart, total);

    clearCart();
    state.selectedSlot = null;
    syncCartCounts();
    renderDishes();
  } catch (e) {
    showToast('Something went wrong. Please try again.', 'error');
    btn.disabled = false;
    btn.textContent = 'Pay with Tokens';
  }
}

const STATUS_CONFIG = {
  pending:   { label: '🟡 Pending',   cls: 'status-pending' },
  preparing: { label: '🟠 Preparing', cls: 'status-preparing' },
  ready:     { label: '✅ Ready!',     cls: 'status-ready' },
};

export async function loadOrderHistory() {
  const list = document.getElementById('orderHistoryList');
  list.innerHTML = '<div style="color:var(--muted);font-size:14px;padding:10px 0;">Loading…</div>';

  try {
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', state.currentUser.uid),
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
      const itemsSummary = (o.items || []).map((i) => \`\${i.name} ×\${i.qty}\`).join(' · ');
      const dateStr = o.createdAt
        ? new Date(o.createdAt.seconds * 1000).toLocaleString('en-IN')
        : '—';

      return `
        <div class="order-history-item">
          <div class="oh-top">
            <span style="font-size:13px;color:var(--muted);">\${o.foodCourt || '—'}</span>
            <span class="order-status-badge \${sc.cls}">\${sc.label}</span>
          </div>
          <div class="oh-items">\${itemsSummary}</div>
          \${o.pickupSlotLabel ? \`<div class="oh-slot">⏱️ \${o.pickupSlotLabel}</div>\` : ''}
          <div class="oh-bottom">
            <span class="oh-total">🪙 \${o.tokensUsed}</span>
            <span class="oh-date">\${dateStr}</span>
          </div>
          <div class="oh-id">Order #\${o.id.slice(-6).toUpperCase()}</div>
        </div>`;
    }).join('');
  } catch (e) {
    list.innerHTML = '<div style="color:var(--muted);font-size:14px;">Could not load orders.</div>';
  }
}

export async function redeemVoucherCode(code) {
  try {
    const snap = await getDocs(collection(db, 'vouchers'));
    let voucherDoc = null;

    snap.forEach((d) => {
      if (d.data().code === code && !d.data().usedBy) {
        voucherDoc = { id: d.id, ...d.data() };
      }
    });

    if (!voucherDoc) {
      return { success: false, msg: 'Invalid or already used code.' };
    }

    await updateDoc(doc(db, 'vouchers', voucherDoc.id), {
      usedBy: state.currentUser.uid,
      usedByEmail: state.currentUser.email,
    });
    await updateDoc(doc(db, 'users', state.currentUser.uid), {
      tokens: increment(voucherDoc.value),
    });

    state.userTokens += voucherDoc.value;
    updateTokenDisplays();
    return { success: true, msg: \`🎉 Redeemed! +\${voucherDoc.value} tokens added.\` };
  } catch (e) {
    return { success: false, msg: 'Something went wrong. Try again.' };
  }
}
