"use client";

import Link from "next/link";
import {
  History,
  Menu,
  PanelLeft,
  DollarSign,
  User,
  FileText,
  CreditCard,
  Trophy,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Icons } from "@/components/icons";
import { useUser } from "@/firebase";
import DriverDocsBot from "./driver-docs-bot";

export default function DriverLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user } = useUser();

  const navItems = [
    { href: '/driver', icon: PanelLeft, label: 'Panel' },
    { href: '/driver/documents', icon: FileText, label: 'Documentos' },
    { href: '/driver/commissions', icon: CreditCard, label: 'Comisiones' },
    { href: '/driver/history', icon: History, label: 'Historial' },
    { href: '/driver/earnings', icon: Trophy, label: 'Recompensas' },
    { href: '/driver/profile', icon: User, label: 'Perfil' },
  ];

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-card md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/driver" className="flex items-center gap-2 font-semibold font-headline text-lg">
              <Icons.logo className="h-8 w-8 text-primary" />
              <span className="mt-1">VamO Conductor</span>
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
                    (pathname === item.href || (item.href !== '/driver' && pathname.startsWith(item.href))) && "bg-muted text-primary"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6">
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
                  <SheetTitle className="sr-only">Menú de Navegación del Conductor</SheetTitle>
                </SheetHeader>
              <nav className="grid gap-2 text-lg font-medium">
                <Link
                  href="/driver"
                  className="flex items-center gap-2 text-lg font-semibold mb-4"
                >
                  <Icons.logo className="h-8 w-8 text-primary" />
                  <span className="font-headline mt-1">VamO Conductor</span>
                </Link>
                {navItems.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={cn(
                      "mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground",
                       (pathname === item.href || (item.href !== '/driver' && pathname.startsWith(item.href))) && "bg-muted text-foreground"
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1" />
          {/* The driver doesn't have a user session, so the user menu is removed for now. */}
        </header>
        <main className="flex flex-1 flex-col bg-background relative">
          {children}
          {user?.driverStatus === 'pending_docs' && <DriverDocsBot user={user} />}
        </main>
      </div>
    </div>
  );
}
