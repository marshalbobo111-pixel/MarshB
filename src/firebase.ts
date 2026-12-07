import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyCP03REd1SnlIKKWdUd6HNaH0BpEmaOG80",
  authDomain: "mukoma-rent.firebaseapp.com",
  projectId: "mukoma-rent",
  storageBucket: "mukoma-rent.firebasestorage.app",
  messagingSenderId: "740558198997",
  appId: "1:740558198997:web:7ef0895166f6cfb9c2aa5c"
};

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
})