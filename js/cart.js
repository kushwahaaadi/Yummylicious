import { state } from './state.js';
import { showToast } from './ui.js';

export function addToCart(name, price, qty, court, onAddedCallback) {
  const existing = state.cart.find((i) => i.name === name);

  if (existing) {
    existing.qty += qty;
  } else {
    state.cart.push({ name, price, qty, court });
  }

  showToast(`${name} added! 🛒`, 'success');
  if (onAddedCallback) {
    onAddedCallback();
  }
}

export function removeFromCart(index, onRemovedCallback) {
  state.cart.splice(index, 1);
  if (onRemovedCallback) {
    onRemovedCallback();
  }
}

export function getCartTotal() {
  return state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}

export function clearCart() {
  state.cart = [];
}
