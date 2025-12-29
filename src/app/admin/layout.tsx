
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, Map, Users, FileCheck, DollarSign, BarChart3, Bell, ShieldCheck, Settings, Power } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useUser } from "@/firebase";
import { auth } from "@/firebase/config";
import { Loader2 } from "lucide-react";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";

const navItems = [
    { href: "/admin", icon: Home, label: "Dashboard" },
    { href: "/admin/live-map", icon: Map, label: "Mapa en Vivo" },
    { href: "/admin/drivers", icon: Users, label: "Conductores" },
    { href: "/admin/documents", icon: FileCheck, label: "Documentos" },
    { href: "/admin/finances", icon: DollarSign, label: "Finanzas" },
    { href: "/admin/notifications", icon: Bell, label: "Notificaciones" },
    { href: "/admin/pricing", icon: BarChart3, label: "Tarifas" },
    { href: "/admin/audit-log", icon: ShieldCheck, label: "Auditoría" },
    { href: "/admin/settings", icon: Settings, label: "Ajustes" },
];


export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const userState = useUser();
  
  const handleSignOut = () => {
    auth.signOut().then(() => {
      router.push('/login');
    });
  };
  
  if (userState.status === 'loading') {
      return (
        <div className="flex h-screen w-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="ml-2">Cargando sesión de Administrador...</p>
        </div>
      );
  }

  if (userState.status === 'unauthenticated') {
      router.replace('/login');
      return null;
  }

  const { user } = userState;
  
  if (user.role !== 'admin') {
      return (
        <div className="flex h-screen w-full items-center justify-center flex-col gap-4 text-center">
            <Card className="p-8">
                <CardTitle className="text-destructive text-2xl mb-4">Acceso No Autorizado</CardTitle>
                <CardDescription>
                   Esta sección es solo para administradores.
                </CardDescription>
                <Button onClick={() => router.push('/login')} className="mt-6">Ir al Login</Button>
            </Card>
        </div>
      )
  }

  return (
      <div className="flex min-h-screen w-full">
        <nav className="hidden md:flex h-screen flex-col border-r bg-card text-card-foreground w-64">
            <div className="flex h-16 items-center px-6 border-b">
            <h1 className="text-xl font-bold font-headline">VamO Admin</h1>
            </div>
            <div className="flex-1 overflow-auto py-2">
            <nav className="grid items-start px-4 text-sm font-medium">
                {navItems.map((item) => (
                <Link
                    key={item.label}
                    href={item.href}
                    className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-3 text-muted-foreground transition-all hover:text-primary",
                    (item.href !== "/admin" && (pathname || '').startsWith(item.href)) || (pathname || '') === item.href ? "bg-muted text-primary" : ""
                    )}
                >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                </Link>
                ))}
            </nav>
            </div>
             <div className="mt-auto p-4">
                <Button variant="outline" className="w-full" onClick={handleSignOut}>
                    <Power className="mr-2 h-4 w-4" />
                    Cerrar Sesión
                </Button>
            </div>
        </nav>
        <div className="flex flex-col flex-1">
            <header className="sticky top-0 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6 justify-end">
             {/* Header can be used for user menu on mobile or notifications */}
            </header>
            <main className="flex-1 flex-col gap-4 bg-muted/40 p-4 md:gap-8 md:p-10 overflow-auto">
            {children}
            </main>
        </div>
        </div>
  );
}
