import { auth, db } from './firebase-config.js';
import { state } from './state.js';
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { updateTokenDisplays, updatePromoBanner } from './ui.js';
import { loadOrderHistory } from './api.js';

export function initializeAuth() {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      state.currentUser = user;
      const snap = await getDoc(doc(db, 'users', user.uid));

      if (snap.exists()) {
        const data = snap.data();
        state.userTokens = data.tokens ?? 0;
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
      state.currentUser = null;
      state.userTokens = 0;

      document.getElementById('loginNavBtn').style.display = '';
      document.querySelectorAll('.token-pill').forEach((el) => {
        el.style.display = 'none';
      });
      document.getElementById('userMenuBtn').style.display = 'none';
      document.getElementById('balanceRow').style.display = 'none';
      updatePromoBanner(false);
    }
  });
}

export async function logoutUser() {
  await signOut(auth);
  document.getElementById('walletPopup').classList.remove('open');
  window.location.reload();
}

export async function openWallet() {
  if (!state.currentUser) {
    window.location.href = 'login.html';
    return;
  }

  const snap = await getDoc(doc(db, 'users', state.currentUser.uid));
  if (snap.exists()) {
    state.userTokens = snap.data().tokens ?? 0;
    document.getElementById('walletUserName').textContent =
      snap.data().name || state.currentUser.email;
    updateTokenDisplays();
  }

  await loadOrderHistory();
  document.getElementById('walletPopup').classList.add('open');
}

export function closeWallet() {
  document.getElementById('walletPopup').classList.remove('open');
}
