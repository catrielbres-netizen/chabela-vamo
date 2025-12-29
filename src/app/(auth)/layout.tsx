"use client";

import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useUser();
  const router = useRouter();

  if (user) {
      if(user.role) {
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
            router.replace('/login'); // Fallback
            break;
        }
      }
      return (
        <div className="flex h-screen w-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
  }
  
  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/40 p-4">
    {children}
    </div>
  );
}
