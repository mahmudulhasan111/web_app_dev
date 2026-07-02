// firebase/config.ts
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyAr70PnWfszOMGyU9t17-9vtnkuMnJinjw",
  authDomain: "my-expo-app-f6aba.firebaseapp.com",
  projectId: "my-expo-app-f6aba",
  storageBucket: "my-expo-app-f6aba.firebasestorage.app",
  messagingSenderId: "91278284390",
  appId: "1:91278284390:web:c89df0021ba41fe4de3fa7",
  measurementId: "G-5ZQ2R29MQM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;