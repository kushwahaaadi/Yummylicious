import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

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

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
