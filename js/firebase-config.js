import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDinZJbrVnxpWZRmkqk1d18foQjx_jXNcU",
  authDomain: "mvp-zapateria.firebaseapp.com",
  projectId: "mvp-zapateria",
  storageBucket: "mvp-zapateria.firebasestorage.app",
  messagingSenderId: "1026127083656",
  appId: "1:1026127083656:web:5b652f48a6758335c7873d",
  measurementId: "G-JLYDG96FCY"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };
