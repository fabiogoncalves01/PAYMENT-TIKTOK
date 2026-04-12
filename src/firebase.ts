import { initializeApp, FirebaseApp } from "firebase/app";
import { getFirestore, Firestore } from "firebase/firestore";
import { getAuth, Auth } from "firebase/auth";
import firebaseConfig from "../firebase-applet-config.json";

let app: FirebaseApp | undefined;
let db: Firestore | undefined;
let auth: Auth | undefined;
let isFirebaseConfigured = false;

if (firebaseConfig.apiKey && firebaseConfig.apiKey.length > 5) {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  auth = getAuth(app);
  isFirebaseConfigured = true;
}

export { app, db, auth, isFirebaseConfigured };
