const { initializeApp } = require('firebase/app');
const { getFirestore } = require('firebase/firestore');
const { getAuth } = require('firebase/auth');

// Your Firebase configuration
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "AIzaSyDiSov9uRYxxASEeduSL_VLPh10aExfsQ0",
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || "qr-gen-5409e.firebaseapp.com",
  projectId: process.env.FIREBASE_PROJECT_ID || "qr-gen-5409e",
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "qr-gen-5409e.firebasestorage.app",
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "926177020164",
  appId: process.env.FIREBASE_APP_ID || "1:926177020164:web:9b7b0193f137cf486b2851",
  measurementId: process.env.FIREBASE_MEASUREMENT_ID || "G-XZ0ZCS0JMT"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
const db = getFirestore(app);

// Initialize Auth (optional for now)
let auth;
try {
  auth = getAuth(app);
} catch (error) {
  console.log('Firebase Auth not configured, continuing without authentication');
  auth = null;
}

module.exports = {
  app,
  db,
  auth
}; 