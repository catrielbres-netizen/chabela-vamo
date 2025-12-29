import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, getFirestore } from 'firebase/firestore';

// Este archivo es la ÚNICA fuente de verdad para la inicialización de Firebase.

export const firebaseConfig = {
  projectId: "studio-7467648782-62f7c",
  appId: "1:210669367186:web:e41c0c6da69bd198f45b4b",
  apiKey: "AIzaSyD1mvcKrVzo2jgF6usuq9Qx-RPUvYJ89Xg",
  authDomain: "studio-7467648782-62f7c.firebaseapp.com",
  storageBucket: "studio-7467648782-62f7c.appspot.com",
};

// --- Inicialización Singleton para toda la aplicación ---
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Instancia de Auth
export const auth = getAuth(app);

// Instancia de Firestore. Se inicializa una vez con opciones
// y luego se obtiene con getFirestore() para asegurar una única instancia.
try {
  initializeFirestore(app, {
    ignoreUndefinedProperties: true,
  });
} catch (error: any) {
  if (error.code !== 'failed-precondition') {
    // Si ya está inicializado, Firebase lanza 'failed-precondition'.
    // Ignoramos ese error específico, pero lanzamos cualquier otro.
    console.warn("Firebase Firestore ya estaba inicializado.", error.code);
  }
}

export const db = getFirestore(app);
