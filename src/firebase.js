import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDt1lmrDCmyOBlSnuloeRhM17Z6x7NjXuU",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "gitamw-ac0e3.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "gitamw-ac0e3",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "gitamw-ac0e3.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "98045857231",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:98045857231:web:c99f52833c4a54ad39d6ba",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-KFBV4E3KGS"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize and export Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
