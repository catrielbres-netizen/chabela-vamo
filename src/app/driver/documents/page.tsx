
'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { useUser } from '@/firebase';
import { BotMessageSquare, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function StatusAlert({ status, docsDeadline }: { status: string | undefined, docsDeadline: any }) {
    if (!status) return null;

    if (status === 'suspended') {
        return (
            <Alert variant="destructive" className="mb-6">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Cuenta Suspendida</AlertTitle>
                <AlertDescription>
                   Tu cuenta fue suspendida, probablemente por no haber completado la validación a tiempo. Contactá a soporte para más información.
                </AlertDescription>
            </Alert>
        )
    }
    
    if (status === 'under_review') {
         return (
            <Alert className="mb-6 border-blue-500/50 text-blue-300">
                <Clock className="h-4 w-4" />
                <AlertTitle>Documentación en Revisión</AlertTitle>
                <AlertDescription>
                   Recibimos tus documentos. Nuestro equipo los revisará y te notificaremos cuando tu cuenta esté activa. ¡Gracias por tu paciencia!
                </AlertDescription>
            </Alert>
        )
    }

    if (status === 'pending_docs' && docsDeadline) {
         const deadline = docsDeadline.toDate().toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
         return (
            <Alert className="mb-6 border-yellow-500/50 text-yellow-300">
                <Clock className="h-4 w-4" />
                <AlertTitle>¡Acción Requerida!</AlertTitle>
                <AlertDescription>
                   Para activar tu cuenta y empezar a recibir viajes, tenés que validar tu documentación. Tenés tiempo hasta el <strong>{deadline}</strong>.
                </AlertDescription>
            </Alert>
        )
    }


    if (status === 'active') {
         return (
            <Alert className="mb-6 border-green-500/50 text-green-300">
                <CheckCircle className="h-4 w-4" />
                <AlertTitle>¡Cuenta Activa!</AlertTitle>
                <AlertDescription>
                   ¡Felicitaciones! Tu cuenta fue aprobada y ya podés recibir viajes.
                </AlertDescription>
            </Alert>
        )
    }

    return null;
}


export default function DriverDocumentsPage() {
  const { user } = useUser();

  const openWhatsApp = () => {
    const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_CONTACT_NUMBER || '5491123456789'; 
    const message = `Hola VamO, quiero validar mis documentos. Mi ID de conductor es: ${user?.uid || 'no-disponible'}`;
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-background flex items-center justify-center">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-headline text-2xl">
            <BotMessageSquare className="text-primary"/>
            Validación de Documentos
          </CardTitle>
          <CardDescription>
            Este es el último paso para poder empezar a conducir con VamO.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">

          <StatusAlert status={user?.driverStatus} docsDeadline={user?.docsDeadline} />

          {user?.driverStatus === 'pending_docs' && (
            <>
                <p className="text-sm text-muted-foreground">
                    Para garantizar la seguridad y confianza en nuestra plataforma, todo el proceso de validación se realiza a través de nuestro bot de WhatsApp verificado.
                </p>
                <p className="text-sm text-muted-foreground">
                    Es un proceso simple y rápido. Nuestro asistente te guiará paso a paso para que subas fotos de tu DNI, licencia de conducir y la documentación de tu vehículo.
                </p>
                 <Button onClick={openWhatsApp} className="w-full font-bold" size="lg">
                    Iniciar Validación en WhatsApp
                </Button>
            </>
          )}

          {user?.driverStatus === 'under_review' && (
              <p className="text-sm text-center text-muted-foreground">
                No necesitás hacer nada más por ahora. Podés cerrar esta pantalla. Te enviaremos una notificación cuando el proceso finalice.
              </p>
          )}

           {user?.driverStatus === 'active' && (
                <Button asChild className="w-full font-bold" size="lg">
                    <a href="/driver">Ir al Panel de Conductor</a>
                </Button>
           )}
          
        </CardContent>
         <CardFooter className="flex-col items-center gap-2 text-xs text-muted-foreground">
              <p>Si tenés algún problema, podés contactar a soporte.</p>
         </CardFooter>
      </Card>
    </div>
  );
}
