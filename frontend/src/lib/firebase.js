import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let auth = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
  } catch (err) {
    console.warn('[Firebase] Initialization skipped:', err.message);
  }
}

export async function loginAsGuest() {
  if (!auth) {
    // Local fallback when Firebase env vars aren't pasted yet
    return { uid: 'guest-local', isAnonymous: true, displayName: 'Guest Engineer' };
  }
  const res = await signInAnonymously(auth);
  return res.user;
}

export async function loginWithGoogle() {
  if (!auth || !googleProvider) {
    throw new Error('Add VITE_FIREBASE_* keys in frontend/.env to enable Google login.');
  }
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function loginWithEmail(email, password, isSignUp = false) {
  if (!auth) {
    throw new Error('Add VITE_FIREBASE_* keys in frontend/.env to enable Email login.');
  }
  const fn = isSignUp ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
  const res = await fn(auth, email, password);
  return res.user;
}

export async function logoutFirebase() {
  if (auth) await signOut(auth);
}

export function subscribeToAuth(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
