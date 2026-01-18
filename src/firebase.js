// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyCUXFWdG1184paMBCC0HO2NN8yU3kHnlcg",
  authDomain: "h2o-5b306.firebaseapp.com",
  projectId: "h2o-5b306",
  storageBucket: "h2o-5b306.firebasestorage.app",
  messagingSenderId: "107230808808",
  appId: "1:107230808808:web:51302a73564415bb20c9fd"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
export const db = getFirestore(app);
export const auth = getAuth(app);
export const messaging = getMessaging(app);

// Your VAPID key from Firebase Console
export const VAPID_KEY = "YOUR_VAPID_KEY_HERE"; // Replace with your actual key