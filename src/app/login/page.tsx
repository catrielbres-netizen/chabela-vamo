
"use client";

import { signInWithEmailAndPassword } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/firebase";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { Icons } from "@/components/icons";

// ATENCIÓN: Reemplazá estos datos con tus usuarios de prueba reales de Firebase Auth.
const USERS = {
  passenger: {
    email: "pasajero@vamo.com",
    password: "123456",
    redirect: "/dashboard",
  },
  driver: {
    email: "driver@vamo.com",
    password: "123456",
    redirect: "/driver",
  },
  admin: {
    email: "admin@vamo.com",
    password: "123456",
    redirect: "/admin",
  },
};

export default function LoginPage() {
  const auth = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loginAs = async (role: keyof typeof USERS) => {
    if (!auth) {
        setError("Firebase Auth no está disponible.");
        return;
    }

    setError(null);
    setLoading(role);

    try {
      const { email, password, redirect } = USERS[role];

      await signInWithEmailAndPassword(auth, email, password);

      router.replace(redirect);
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError(`Error: El usuario de prueba '${role}' no existe o la contraseña es incorrecta. Verificá tus credenciales en Firebase Auth.`);
      } else if (err.code?.includes('auth/requests-from-referer')) {
        setError("Error de configuración: Este dominio no está autorizado. Agregalo en Firebase Console > Authentication > Settings > Authorized domains.");
      }
      else {
        setError("Ocurrió un error inesperado al iniciar sesión.");
      }
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40">
      <div className="w-full max-w-sm rounded-lg border bg-card p-6 shadow-lg">
        <div className="flex flex-col items-center justify-center text-center">
            <Icons.logo className="mb-4 h-12 w-12 text-primary" />
            <h1 className="mb-2 text-2xl font-bold font-headline">Ingreso de Desarrollo</h1>
            <p className="text-sm text-muted-foreground mb-6">Seleccioná un rol para continuar.</p>
        </div>

        <div className="flex flex-col gap-3">
          <Button onClick={() => loginAs("passenger")} disabled={!!loading} size="lg" className="font-bold">
            {loading === "passenger" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Ingresar como Pasajero
          </Button>

          <Button onClick={() => loginAs("driver")} disabled={!!loading} variant="secondary" size="lg" className="font-bold">
            {loading === "driver" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Ingresar como Conductor
          </Button>

          <Button onClick={() => loginAs("admin")} disabled={!!loading} variant="destructive" size="lg" className="font-bold">
            {loading === "admin" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Ingresar como Admin
          </Button>
        </div>

        {error && (
          <p className="mt-4 text-center text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
