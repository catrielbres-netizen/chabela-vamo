
'use client';

import {
  createContext,
  ReactNode,
  useContext,
} from 'react';
import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import { auth, db } from './config'; // Importamos las instancias singleton
import { getApp } from 'firebase/app';

interface FirebaseContextValue {
  firebaseApp: FirebaseApp | null;
  auth: Auth | null;
  firestore: Firestore | null;
}

const FirebaseContext = createContext<FirebaseContextValue>({
  firebaseApp: null,
  auth: null,
  firestore: null,
});

export const FirebaseProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  // Las instancias ahora vienen directamente de config.ts, no de props.
  return (
    <FirebaseContext.Provider value={{ firebaseApp: getApp(), auth, firestore: db }}>
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebaseApp = () => {
  const { firebaseApp } = useContext(FirebaseContext);
  if (!firebaseApp) {
    throw new Error('useFirebaseApp must be used within a FirebaseProvider');
  }
  return firebaseApp;
};

// Hook modificado para devolver la instancia del contexto. Aún útil para componentes.
export const useAuth = () => {
  const { auth } = useContext(FirebaseContext);
  if (!auth) {
    throw new Error('useAuth must be used within a FirebaseProvider');
  }
  return auth;
};

// Hook modificado para devolver la instancia del contexto. Aún útil para componentes.
export const useFirestore = () => {
  const { firestore } = useContext(FirebaseContext);
  if (!firestore) {
    throw new Error('useFirestore must be used within a FirebaseProvider');
  }
  return firestore;
};

// Alias para useFirestore
export const useDb = useFirestore;
