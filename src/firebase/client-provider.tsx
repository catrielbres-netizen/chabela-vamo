
'use client';
import { ReactNode } from 'react';
import { FirebaseProvider } from '@/firebase/provider';
// No se necesitan más importaciones de inicialización aquí.

export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  // El provider ahora es más simple, solo envuelve a los children.
  // Las instancias se gestionan centralmente.
  return (
    <FirebaseProvider>
      {children}
    </FirebaseProvider>
  );
}
