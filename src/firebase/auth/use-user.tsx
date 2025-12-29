'use client';

import { useEffect, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/firebase/config';

export type AppRole = 'passenger' | 'driver' | 'admin' | null;

export interface AppUser extends FirebaseUser {
  role: AppRole;
  [key: string]: any;
}

type UserState =
  | { status: 'loading' }
  | { status: 'unauthenticated' }
  | { status: 'authenticated'; user: AppUser };

export function useUser(): UserState {
  const [userState, setUserState] = useState<UserState>({ status: 'loading' });

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        
        const unsubscribeDoc = onSnapshot(userDocRef, (docSnap) => {
          // If the user doc exists and has a role, we have a fully hydrated user.
          if (docSnap.exists() && docSnap.data().role) {
            setUserState({
              status: 'authenticated',
              user: { ...firebaseUser, ...docSnap.data() } as AppUser,
            });
          } else {
            // The user is authenticated in Firebase, but their Firestore doc is missing or incomplete.
            // We still consider them "authenticated" but with a null role.
            // The UI layouts will handle redirecting them to complete their profile.
            // This prevents the "unauthorized" flicker.
            setUserState({
              status: 'authenticated',
              user: { ...firebaseUser, role: null } as AppUser,
            });
          }
        }, (error) => {
          // If there's an error fetching the document, we treat it as an issue
          // but don't log the user out. We'll return the base user.
          console.error("Error fetching user document:", error);
          setUserState({
            status: 'authenticated',
            user: { ...firebaseUser, role: null } as AppUser,
          });
        });

        // Return the doc listener's unsubscribe function.
        return () => unsubscribeDoc();
      } else {
        // No Firebase user, definitively unauthenticated.
        setUserState({ status: 'unauthenticated' });
      }
    });

    // Return the auth listener's unsubscribe function.
    return () => unsubscribeAuth();
  }, []);

  return userState;
}
