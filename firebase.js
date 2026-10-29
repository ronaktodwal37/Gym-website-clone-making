
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDh7OS7vC06LErhTCezVrdEK1JZNDAgEt8",
  authDomain: "gym-website-791de.firebaseapp.com",
  projectId: "gym-website-791de",
  storageBucket: "gym-website-791de.firebasestorage.app",
  messagingSenderId: "91038658884",
  appId: "1:91038658884:web:a502b938c061b89a8a6711"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication
const auth = getAuth(app);

// Configure Google Sign-In
const googleProvider = new GoogleAuthProvider();

// Initialize Firestore Database
const db = getFirestore(app);

export { app, auth, googleProvider, db };
