'use client';

import { useState } from 'react';
import { MessageCircle, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Link from 'next/link';

export default function DriverDocsBot({ user }: { user: any }) {
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <Button
        className="fixed bottom-6 right-6 rounded-full h-14 w-14 shadow-lg z-50"
        onClick={() => setOpen(true)}
      >
        <MessageCircle />
      </Button>
    );
  }

  const deadline = user.docsDeadline?.toDate().toLocaleDateString('es-AR', {
      day: 'numeric',
      month: 'long',
  }) || 'pronto';

  return (
    <Card className="fixed bottom-6 right-6 w-80 shadow-xl border z-50">
      <div className="flex justify-between items-center p-3 border-b">
        <p className="font-bold">Asistente VamO</p>
        <Button size="icon" variant="ghost" onClick={() => setOpen(false)}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="p-4 space-y-3 text-sm">
        <p>
          👋 Hola <strong>{user.nombreCompleto?.split(' ')[0]}</strong>
        </p>

        <p>
          Para mantener tu cuenta activa necesitás subir tu documentación a través de nuestro WhatsApp.
        </p>

        <p className="text-xs text-muted-foreground">
          Tenés tiempo hasta el <strong>{deadline}</strong> para completar la validación y evitar la suspensión.
        </p>

        <Button
          className="w-full mt-2 font-bold"
          asChild
        >
          <Link href="/driver/documents">
            <Upload className="w-4 h-4 mr-2" />
            Iniciar validación
          </Link>
        </Button>
      </div>
    </Card>
  );
}
