"use client";

import { useUser } from "@/firebase/auth/use-user";
import { Loader2 } from "lucide-react";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const userState = useUser();

  if (userState.status === 'loading') {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="animate-spin h-6 w-6" />
      </div>
    );
  }

  return <>{children}</>;
}
