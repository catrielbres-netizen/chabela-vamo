
"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  History,
  Home,
  Menu,
  TicketPercent,
  User,
  Power,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Icons } from "@/components/icons";
import { useUser } from "@/firebase";
import { auth } from "@/firebase/config";
import { Loader2 } from "lucide-react";


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const userState = useUser();
  
  const isProfileCompletionPage = pathname === '/dashboard/complete-profile';

  const navItems = [
    { href: "/dashboard", icon: Home, label: "Viaje" },
    { href: "/dashboard/history", icon: History, label: "Historial" },
    { href: "/dashboard/promotions", icon: TicketPercent, label: "Promociones" },
    { href: "/dashboard/profile", icon: User, label: "Perfil" },
  ];

  const handleSignOut = () => {
    auth.signOut().then(() => {
      router.push('/login');
    });
  };
  
  if (userState.status === 'loading') {
      return (
        <div className="flex h-screen w-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="ml-2">Cargando sesión de Pasajero...</p>
        </div>
      );
  }

  if (userState.status === 'unauthenticated') {
      router.replace('/login');
      return null;
  }
  
  const { user } = userState;
  
  if (user.role && user.role !== 'passenger') {
      return (
        <div className="flex h-screen w-full items-center justify-center flex-col gap-4 text-center">
            <Card className="p-8">
                <CardTitle className="text-destructive text-2xl mb-4">Acceso No Autorizado</CardTitle>
                <CardDescription>
                    Esta sección es solo para pasajeros.
                </CardDescription>
                <Button onClick={() => router.push('/login')} className="mt-6">Ir al Login</Button>
            </Card>
        </div>
      )
  }
  
  // Perfil incompleto
  if (user.role && !user.profileCompleted && !isProfileCompletionPage) {
    router.replace('/dashboard/complete-profile');
    return (
        <div className="flex h-screen w-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="ml-2">Redirigiendo...</p>
        </div>
    );
  }


  return (
    <div className={cn("grid min-h-screen w-full", !isProfileCompletionPage && "md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]")}>
      {!isProfileCompletionPage && (
        <div className="hidden border-r bg-card md:block">
          <div className="flex h-full max-h-screen flex-col gap-2">
            <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
              <Link href="/dashboard" className="flex items-center gap-2 font-semibold font-headline text-lg">
                <Icons.logo className="h-8 w-8 text-primary" />
                <span className="mt-1">VamO</span>
              </Link>
            </div>
            <div className="flex-1">
              <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
                {navItems.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-3 text-muted-foreground transition-all hover:text-primary",
                      (pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))) && "bg-muted text-primary"
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="mt-auto p-4">
              <Card className="bg-muted">
                <CardHeader className="p-4">
                  <CardTitle className="font-headline">¿Querés conducir?</CardTitle>
                  <CardDescription>
                    Ganá dinero en tu propio horario.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <Button size="sm" className="w-full font-bold" asChild>
                    <Link href="/driver-register">
                      Registrate como Conductor
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6">
          {!isProfileCompletionPage && (
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="shrink-0 md:hidden"
                >
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Alternar menú de navegación</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex flex-col">
                <SheetHeader>
                  <SheetTitle className="sr-only">Menú de Navegación</SheetTitle>
                </SheetHeader>
                <nav className="grid gap-2 text-lg font-medium">
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-2 text-lg font-semibold mb-4"
                  >
                    <Icons.logo className="h-8 w-8 text-primary" />
                    <span className="font-headline mt-1">VamO</span>
                  </Link>
                  {navItems.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={cn(
                        "mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground",
                        (pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))) && "bg-muted text-foreground"
                      )}
                    >
                      <item.icon className="h-5 w-5" />
                      {item.label}
                    </Link>
                  ))}
                </nav>
                <div className="mt-auto">
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-headline">¿Querés conducir?</CardTitle>
                      <CardDescription>
                        Ganá dinero en tu horario.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button size="sm" className="w-full font-bold" asChild>
                        <Link href="/driver-register">
                            Registrate como Conductor
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </SheetContent>
            </Sheet>
          )}

          {isProfileCompletionPage && (
            <div className="flex h-14 items-center px-4 lg:h-[60px] lg:px-6">
                <Link href="/" className="flex items-center gap-2 font-semibold font-headline text-lg">
                  <Icons.logo className="h-8 w-8 text-primary" />
                  <span className="mt-1">VamO</span>
                </Link>
              </div>
          )}

          <div className="w-full flex-1" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="icon" className="rounded-full">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.photoURL} alt="User avatar" />
                  <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                    {user.nombreCompleto ? user.nombreCompleto.charAt(0) : 'U'}
                  </AvatarFallback>
                </Avatar>
                <span className="sr-only">Alternar menú de usuario</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link href="/dashboard/profile">Perfil</Link></DropdownMenuItem>
              <DropdownMenuItem>Soporte</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                <Power className="mr-2 h-4 w-4"/>
                Cerrar Sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className={cn("flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6", !isProfileCompletionPage && "bg-background")}>
          {children}
        </main>
      </div>
    </div>
  );
}
