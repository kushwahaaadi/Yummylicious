import { foodCourts } from './data.js';
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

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
const db = getFirestore(app);

async function migrateData() {
  const log = document.getElementById('log');
  log.innerHTML += 'Starting migration...\n';
  
  try {
    for (const [courtName, courtData] of Object.entries(foodCourts)) {
      log.innerHTML += `Migrating ${courtName}...\n`;
      // Use the court name as the document ID for easy querying
      const courtRef = doc(db, 'foodCourts', courtName);
      await setDoc(courtRef, {
        name: courtName,
        cuisine: courtData.cuisine,
        dishes: courtData.dishes
      });
      log.innerHTML += `Success: ${courtName}\n`;
    }
    log.innerHTML += 'Migration complete!\n';
  } catch (error) {
    log.innerHTML += `Error: ${error.message}\n`;
    console.error(error);
  }
}

document.getElementById('startBtn').addEventListener('click', migrateData);
