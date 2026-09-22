// ============================================================
// Firebase Web Config untuk Jago EYD Reviewer
// Project: puebi-dev
// ============================================================

const firebaseConfig = {
  apiKey: "AIzaSyBrpofq5b2-_Cu6wbuI0wtBhEgoNCwcGnA",
  authDomain: "puebi-dev.firebaseapp.com",
  projectId: "puebi-dev",
  storageBucket: "puebi-dev.appspot.com",
  messagingSenderId: "1043289716670",
  appId: "1:1043289716670:web:7382f763a3e76037eeabef",
  measurementId: "G-ERJRK2P2LP"
};

// Inisialisasi Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
