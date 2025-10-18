// /js/firebase.js
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js';
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, serverTimestamp,
  collection, getDocs, query, where, orderBy
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, setPersistence, browserLocalPersistence
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';

// 🔁 Pega aquí tu configuración (la misma que ya usas)
export
const firebaseConfig = {
  apiKey: "AIzaSyC2X3DfD2E8D67YeAwS3VfIkVDNAzGOyWE",
  authDomain: "xvcokies.firebaseapp.com",
  projectId: "xvcokies",
  storageBucket: "xvcokies.firebasestorage.app",
  messagingSenderId: "828416221984",
  appId: "1:828416221984:web:d4a4f383eabf577113ad45",
  measurementId: "G-3D9CEPLJGW"
};

const app   = initializeApp(firebaseConfig);
export const db   = getFirestore(app);
export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch(()=>{});

// Exports que usan tus pantallas (incluye collection/getDocs para admin)
export {
  doc, getDoc, setDoc, updateDoc, serverTimestamp,
  collection, getDocs, query, where, orderBy,
  signInWithEmailAndPassword, onAuthStateChanged, signOut
};


