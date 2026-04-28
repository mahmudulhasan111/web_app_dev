import { initializeApp } from "firebase/app";
import { indexedDBLocalPersistence, initializeAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
   apiKey: "AIzaSyDuF2X45cJcEC3qVAB8hLTenQuYBBIWSdM",
  authDomain: "smartsafezone-e1ce0.firebaseapp.com",
  databaseURL: "https://smartsafezone-e1ce0-default-rtdb.firebaseio.com",
  projectId: "smartsafezone-e1ce0",
  storageBucket: "smartsafezone-e1ce0.firebasestorage.app",
  messagingSenderId: "835972416732",
  appId: "1:835972416732:web:d5fbc3e266fa79c145a019",
  measurementId: "G-V4J8TY9Y3D"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Auth with IndexedDB persistence for React Native
export const auth = initializeAuth(app, {
  persistence: indexedDBLocalPersistence
});

// Initialize Services
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
