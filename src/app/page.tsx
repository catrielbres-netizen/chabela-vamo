'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { Loader2 } from 'lucide-react';

export default function Home() {
  const userState = useUser();
  const router = useRouter();

  useEffect(() => {
    if (userState.status === 'loading') {
      // Still waiting for auth and profile state to resolve.
      return;
    }

    if (userState.status === 'unauthenticated') {
      // User is definitively not logged in.
      router.replace('/login');
      return;
    }

    // User is authenticated, now route based on role and profile completion.
    if (userState.status === 'authenticated') {
        const { user } = userState;

        if (!user.role) {
          // If for some reason the role is not defined, wait or redirect to login.
          // This prevents crashes, but should be handled by robust registration.
          router.replace('/login');
          return;
        }

        if (!user.profileCompleted) {
          if (user.role === 'driver') {
            router.replace('/driver/complete-profile');
          } else if (user.role === 'passenger') {
            router.replace('/dashboard/complete-profile');
          } else {
             // Admins are assumed to have complete profiles.
             router.replace('/admin');
          }
          return;
        }

        // Profile is complete, redirect to the correct dashboard.
        switch (user.role) {
          case 'admin':
            router.replace('/admin');
            break;
          case 'driver':
            router.replace('/driver');
            break;
          case 'passenger':
            router.replace('/dashboard');
            break;
          default:
            // Fallback for an unknown role, though the useUser hook should prevent this.
            router.replace('/login');
            break;
        }
    }
  }, [userState, router]);

  return (
    <div className="flex h-screen items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin" />
      <p className="p-4 text-muted-foreground">Cargando…</p>
    </div>
  );
}
