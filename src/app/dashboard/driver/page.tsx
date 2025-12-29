
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { cn } from '@/lib/utils';
import { AlertCircle, Power, PowerOff } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const mapImage = PlaceHolderImages.find((img) => img.id === 'map-background');

export default function DriverDashboardPage() {
  const [isOnline, setIsOnline] = useState(false);

  return (
    <div className="relative w-full h-full min-h-[calc(100vh-108px)] -m-6 overflow-hidden">
      {mapImage && (
        <Image
          src={mapImage.imageUrl}
          alt="Map background"
          fill
          quality={100}
          style={{ objectFit: 'cover' }}
          className={cn('z-0 transition-opacity duration-1000', isOnline ? 'opacity-20' : 'opacity-5 grayscale')}
          data-ai-hint={mapImage.imageHint}
        />
      )}
      <div
        className={cn(
          'absolute inset-0 bg-gradient-to-t from-background via-background/90 to-transparent z-10'
        )}
      />

      <div className="absolute top-0 left-0 right-0 p-4 z-20 flex justify-center">
         <div className="flex items-center space-x-3 bg-card p-3 rounded-full border border-border/50 shadow-lg">
            <Label htmlFor="online-switch" className={cn("text-lg font-bold transition-colors", isOnline ? "text-primary" : "text-muted-foreground")}>
                {isOnline ? 'Online' : 'Offline'}
            </Label>
            <Switch id="online-switch" checked={isOnline} onCheckedChange={setIsOnline} aria-label="Estado Online" />
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-4 z-20">
        {isOnline ? (
           <Card className="bg-card/95 backdrop-blur-sm border-border/50 text-center">
             <CardContent className="p-8">
                  <h2 className="font-headline text-3xl mb-2">Buscando Viajes...</h2>
                  <p className="text-muted-foreground mb-6">Te notificaremos cuando recibas una nueva solicitud. ¡Mantenete atento!</p>
                  <Button size="lg" variant="destructive" className="w-full font-bold text-lg h-14" onClick={() => setIsOnline(false)}>
                      <PowerOff className="mr-2"/>
                      Desconectarse
                  </Button>
             </CardContent>
           </Card>
        ) : (
            <Card className="bg-card/95 backdrop-blur-sm border-border/50 text-center">
                <CardHeader>
                    <CardTitle className="font-headline text-4xl">Listo para conducir</CardTitle>
                    <CardDescription>Cuando te conectes, empezarás a recibir solicitudes de viaje.</CardDescription>
                </CardHeader>
                <CardContent>
                     <Button size="lg" className="w-full font-bold text-lg h-14" onClick={() => setIsOnline(true)}>
                        <Power className="mr-2"/>
                        Conectarse
                     </Button>
                </CardContent>
            </Card>
        )}
      </div>
    </div>
  );
}
