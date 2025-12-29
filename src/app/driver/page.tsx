
'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Power, PowerOff, Loader2, Clock, AlertTriangle } from 'lucide-react';
import { useUser, useFirestore } from '@/firebase';
import { updateDriverStatus } from '@/lib/driver';
import { doc, onSnapshot, updateDoc, serverTimestamp, Timestamp, increment } from 'firebase/firestore';
import { useRide } from '@/hooks/useRide';
import { respondToRideOffer } from '@/lib/rides';
import { db } from '@/firebase/config';
import { finishRide } from '@/ai/flows/finish-ride-flow';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// --- TARIFFS ---
const TARIFFS = {
    DAY: { pricePerMin: 220 },
    NIGHT: { pricePerMin: 277 }
};
function isNightTime(): boolean {
    const now = new Date();
    const hour = new Date(now.toLocaleString("en-US", { timeZone: "America/Argentina/Buenos_Aires" })).getHours();
    return hour >= 22 || hour < 6;
}
const currentWaitTariff = isNightTime() ? TARIFFS.NIGHT.pricePerMin : TARIFFS.DAY.pricePerMin;

// --- PAUSED VIEW ---
function PausedRideView({ ride }: { ride: any }) {
    const [elapsedSeconds, setElapsedSeconds] = useState(0);

    useEffect(() => {
        if (ride?.status !== 'paused' || !ride.pausedAt) {
            setElapsedSeconds(0);
            return;
        }
        
        const pausedTime = ride.pausedAt.toDate();

        const interval = setInterval(() => {
            const now = new Date();
            const seconds = Math.floor((now.getTime() - pausedTime.getTime()) / 1000);
            setElapsedSeconds(seconds);
        }, 1000);

        return () => clearInterval(interval);

    }, [ride?.status, ride?.pausedAt]);

    const formatTime = (totalSeconds: number) => {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    };
    
    const currentPauseCost = (elapsedSeconds / 60) * currentWaitTariff;

    return (
        <Card className="w-full max-w-lg bg-orange-950/80 border-orange-500/50 text-center">
            <CardHeader>
                <CardTitle className="flex items-center justify-center gap-2 font-headline text-2xl text-orange-400">
                    <Clock className="animate-pulse" />
                    Viaje en Espera
                </CardTitle>
                 <CardDescription>El tiempo de espera se suma a la tarifa final.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-around items-center">
                <div className="text-center">
                    <p className="text-sm text-muted-foreground">Tiempo de espera</p>
                    <p className="text-4xl font-bold font-mono">{formatTime(elapsedSeconds)}</p>
                </div>
                <div className="text-center">
                    <p className="text-sm text-muted-foreground">Costo de espera actual</p>
                    <p className="text-4xl font-bold font-mono">${currentPauseCost.toFixed(2)}</p>
                </div>
            </CardContent>
        </Card>
    )
}


// --- RIDE OFFER CARD ---
function RideOfferCard({ ride, onRespond }: { ride: any, onRespond: (response: 'accepted' | 'rejected') => void }) {
    const [isResponding, setIsResponding] = useState(false);
    const [timeLeft, setTimeLeft] = useState(30);

    useEffect(() => {
        if (!ride?.offerExpiresAt) return;
        
        const interval = setInterval(() => {
            const expires = ride.offerExpiresAt.toMillis();
            const now = Date.now();
            const secondsLeft = Math.max(0, Math.floor((expires - now) / 1000));
            setTimeLeft(secondsLeft);

            if (secondsLeft === 0) {
                clearInterval(interval);
            }
        }, 1000);
        
        return () => clearInterval(interval);
    }, [ride?.offerExpiresAt]);


    const handleResponse = async (response: 'accepted' | 'rejected') => {
        setIsResponding(true);
        await onRespond(response);
    };

    if (!ride) {
        return (
            <Card className="w-full max-w-lg bg-card/95 backdrop-blur-sm border-border/50 text-center">
                <CardContent className="p-8">
                    <CardTitle className="font-headline text-3xl mb-2 flex items-center justify-center gap-2">
                        <Loader2 className="animate-spin" /> Cargando solicitud...
                    </CardTitle>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="w-full max-w-lg bg-card/95 backdrop-blur-sm border-primary/50 shadow-lg shadow-primary/20">
            <CardHeader>
                <CardTitle className="font-headline text-3xl">Nueva Solicitud de Viaje</CardTitle>
                <CardDescription>Respondé antes de que se acabe el tiempo.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="relative w-full h-2 bg-muted rounded-full overflow-hidden">
                     <div className="absolute top-0 left-0 h-full bg-primary transition-all duration-1000 linear" style={{ width: `${(timeLeft / 30) * 100}%`}} />
                 </div>
                 <p className="text-center font-mono text-xl font-bold">Tiempo restante: {timeLeft}s</p>

                 <div className="text-left w-full text-sm border-t border-b py-4">
                    <p><strong>Origen:</strong> {ride.origin}</p>
                    <p><strong>Destino:</strong> {ride.destination}</p>
                    <p className="mt-2"><strong>Ganancia estimada:</strong> <span className="font-bold text-lg">${(ride.fareOriginal * 0.92).toFixed(2)}</span></p>
                </div>
                <div className="flex gap-4 w-full">
                    <Button
                        size="lg"
                        variant="destructive"
                        className="w-full font-bold text-lg h-14"
                        onClick={() => handleResponse('rejected')}
                        disabled={isResponding || timeLeft === 0}
                    >
                        {isResponding ? <Loader2 className="animate-spin" /> : 'Rechazar'}
                    </Button>
                    <Button
                        size="lg"
                        className="w-full font-bold text-lg h-14 bg-green-500 hover:bg-green-600 text-white"
                        onClick={() => handleResponse('accepted')}
                        disabled={isResponding || timeLeft === 0}
                    >
                         {isResponding ? <Loader2 className="animate-spin" /> : 'Aceptar'}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

// --- ACTIVE RIDE CARD ---
type RideStatus = 'arrived' | 'started' | 'paused' | 'finished';

function ActiveRideCard({ ride, isOnline, toggleOnlineStatus, clearActiveRide }: { ride: any, isOnline: boolean, toggleOnlineStatus: () => void, clearActiveRide: () => void }) {
    
    const [isFinishing, setIsFinishing] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (ride.status === 'cancelled') {
            toast({
                variant: 'destructive',
                title: "Viaje Cancelado",
                description: "El pasajero ha cancelado el viaje. Volviendo al modo de búsqueda."
            });
            clearActiveRide();
        }
    }, [ride.status, clearActiveRide, toast]);


    const updateRideStatus = async (newStatus: RideStatus) => {
        if (!ride?.id) return;
        
        let updateData: any = {
            status: newStatus,
            updatedAt: serverTimestamp(),
        };

        if (newStatus === 'paused') {
            updateData.pausedAt = serverTimestamp();
        }

        if (newStatus === 'started' && ride.status === 'paused') {
            const pausedAt = ride.pausedAt?.toDate();
            const resumedAt = new Date();
            if (pausedAt) {
                const waitDurationMinutes = (resumedAt.getTime() - pausedAt.getTime()) / (1000 * 60);
                const waitCost = waitDurationMinutes * currentWaitTariff;

                updateData.accumulatedWaitCost = increment(waitCost);
                updateData.pausedAt = null;
            }
        }
        
        if (newStatus === 'started' && ride.status === 'arrived') {
            updateData.startedAt = serverTimestamp();
        }

        await updateDoc(doc(db, 'rides', ride.id), updateData);
    };

    const handleFinishRide = async () => {
        if (!ride?.id) return;
        setIsFinishing(true);
        try {
            // This now calls the Genkit flow to handle all business logic
            const result = await finishRide({ rideId: ride.id });
            
            if (result.success) {
                toast({
                    title: "¡Viaje finalizado!",
                    description: "Los puntos y ganancias han sido procesados.",
                });
                // The flow now handles clearing activeRideId, so we just let the snapshot listener do its job.
            } else {
                throw new Error(result.message);
            }
        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "Error al finalizar el viaje",
                description: error.message || "No se pudo procesar la finalización del viaje. Contactá a soporte.",
            });
            setIsFinishing(false);
        }
    };

    const originMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ride.origin)}`;
    const destinationMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ride.destination)}`;
      
    return (
        <Card className="w-full max-w-lg bg-card/95 backdrop-blur-sm border-border/50">
            <CardHeader className="flex flex-row justify-between items-center">
                <div>
                    <CardTitle className="font-headline text-2xl">Viaje en Curso</CardTitle>
                    <CardDescription>Pasajero y destino confirmados.</CardDescription>
                </div>
                 <div className="flex items-center space-x-3 bg-card p-2 rounded-full border">
                    <Label htmlFor="online-switch" className={"text-base font-bold transition-colors " + (isOnline ? "text-primary" : "text-muted-foreground")}>
                        {isOnline ? 'Online' : 'Offline'}
                    </Label>
                    <Switch id="online-switch" checked={isOnline} onCheckedChange={toggleOnlineStatus} aria-label="Estado Online" />
                </div>
            </CardHeader>
            <CardContent>
                 {ride?.status === 'paused' && <PausedRideView ride={ride} />}
                 
                <div className="space-y-3 text-sm mt-4">
                    <div className='border-t py-3'>
                        <p className='text-xs text-muted-foreground font-semibold uppercase'>Pasajero</p>
                        <p className='font-bold'>{ride.passengerName || 'Pasajero de Prueba'}</p>
                    </div>
                     <div className='border-t py-3'>
                        <p className='text-xs text-muted-foreground font-semibold uppercase'>Origen</p>
                        <p className='font-bold'>{ride.origin}</p>
                    </div>
                     <div className='border-t border-b py-3'>
                        <p className='text-xs text-muted-foreground font-semibold uppercase'>Destino</p>
                        <p className='font-bold'>{ride.destination}</p>
                    </div>
                </div>
                
                <div className='mt-4 flex flex-col gap-3'>
                    {ride?.status === 'accepted' && (
                        <>
                            <a
                            href={originMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full h-12 flex items-center justify-center rounded-xl bg-blue-600 text-white font-bold"
                            >
                            🧭 Navegar al origen
                            </a>

                            <Button
                                onClick={() => updateRideStatus('arrived')}
                                className="w-full h-12 rounded-xl bg-yellow-500 text-black font-bold text-lg"
                            >
                            📍 Llegué al origen
                            </Button>
                        </>
                    )}

                    {ride?.status === 'arrived' && (
                        <Button
                            onClick={() => updateRideStatus('started')}
                            className="w-full h-12 rounded-xl bg-green-600 text-white font-bold text-lg"
                        >
                            ▶️ Iniciar viaje
                        </Button>
                    )}

                    {ride?.status === 'started' && (
                        <>
                            <a
                            href={destinationMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full h-12 flex items-center justify-center rounded-xl bg-blue-600 text-white font-bold"
                            >
                            🧭 Navegar al destino
                            </a>

                            <Button
                                onClick={() => updateRideStatus('paused')}
                                className="w-full h-12 rounded-xl bg-orange-500 text-white font-bold text-lg"
                            >
                            ⏸️ Pausar viaje
                            </Button>

                            <Button
                                onClick={handleFinishRide}
                                disabled={isFinishing}
                                className="w-full h-12 rounded-xl bg-red-600 text-white font-bold text-lg"
                            >
                                {isFinishing ? <Loader2 className="animate-spin" /> : '🏁 Finalizar viaje'}
                            </Button>
                        </>
                    )}

                    {ride?.status === 'paused' && (
                        <>
                            <Button
                                onClick={() => updateRideStatus('started')}
                                className="w-full h-12 rounded-xl bg-green-600 text-white font-bold text-lg"
                            >
                                ▶️ Reanudar viaje
                            </Button>

                            <Button
                                onClick={handleFinishRide}
                                disabled={isFinishing}
                                className="w-full h-12 rounded-xl bg-red-600 text-white font-bold text-lg"
                            >
                                {isFinishing ? <Loader2 className="animate-spin" /> : '🏁 Finalizar viaje'}
                            </Button>
                        </>
                    )}

                    {ride.status === 'finished' && (
                        <p className="text-center font-bold text-lg text-primary">¡Viaje completado!</p>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

function StatusAlerts({ user }: { user: any }) {
    if (!user) return null;

    if (user.driverStatus === 'suspended') {
        return (
            <Alert variant="destructive" className="w-full max-w-lg mb-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Cuenta Suspendida</AlertTitle>
                <AlertDescription>
                    No subiste tu documentación a tiempo. Contactá a soporte para reactivar tu cuenta.
                </AlertDescription>
            </Alert>
        );
    }
    
    if (user.driverStatus === 'pending_docs' && user.docsDeadline) {
        const deadline = user.docsDeadline.toDate();
        const formattedDeadline = deadline.toLocaleDateString('es-AR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
        return (
            <Alert className="w-full max-w-lg mb-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Documentación Pendiente</AlertTitle>
                <AlertDescription>
                    Recordá que tenés hasta el <strong>{formattedDeadline}</strong> para subir tu documentación por WhatsApp y mantener tu cuenta activa.
                </AlertDescription>
            </Alert>
        );
    }

    return null;
}


function DriverDashboardPageContent() {
  const { user } = useUser();
  const [activeRideId, setActiveRideId] = useState<string | null>(null);
  const { ride: activeRide, loading: rideLoading } = useRide(activeRideId);

  useEffect(() => {
    if (!user?.uid) return;
  
    const unsub = onSnapshot(
      doc(db, "users", user.uid),
      snap => {
        setActiveRideId(snap.data()?.activeRideId ?? null);
      }
    );
  
    return () => unsub();
  }, [user?.uid]);

  const isOnline = user?.isOnline || false;
  const { toast } = useToast();
  
  const clearActiveRide = async () => {
     setActiveRideId(null);
  };

  const toggleOnlineStatus = async () => {
    if (!user) return;
    if (user.driverStatus === 'suspended') {
        toast({
            variant: 'destructive',
            title: 'Cuenta suspendida',
            description: 'No podés conectarte porque tu cuenta está suspendida.'
        });
        return;
    }
    
    try {
        await updateDriverStatus(user.uid, !isOnline);
    } catch (error) {
        console.error("Failed to update status:", error);
    }
  };

  const handleOfferResponse = async (response: 'accepted' | 'rejected') => {
      if (!user || !activeRideId) return;
      try {
          await respondToRideOffer(activeRideId, user.uid, response);
      } catch (error) {
          console.error("Error responding to offer:", error);
          await clearActiveRide();
      }
  };
  
  const renderContent = () => {
      if (rideLoading && activeRideId) {
          return (
             <Card className="w-full max-w-lg bg-card/95 backdrop-blur-sm border-border/50 text-center">
                <CardContent className="p-8">
                      <h2 className="font-headline text-3xl mb-2 flex items-center justify-center gap-2"><Loader2 className="animate-spin"/> Cargando Viaje...</h2>
                 </CardContent>
               </Card>
          );
      }

      if (activeRide) {
          if (activeRide.status === 'offered' && activeRide.driverId === user?.uid) {
              return <RideOfferCard ride={activeRide} onRespond={handleOfferResponse} />;
          }

          if (activeRide.status !== 'finished' && activeRide.status !== 'cancelled') {
             return <ActiveRideCard ride={activeRide} isOnline={isOnline} toggleOnlineStatus={toggleOnlineStatus} clearActiveRide={clearActiveRide} />
          }
      }
      
      if (isOnline) {
          return (
               <Card className="w-full max-w-lg bg-card/95 backdrop-blur-sm border-border/50 text-center">
                 <CardContent className="p-8">
                      <h2 className="font-headline text-3xl mb-2">Buscando Viajes...</h2>
                      <p className="text-muted-foreground mb-6">Te notificaremos cuando recibas una nueva solicitud. ¡Mantenete atento!</p>
                      <Button size="lg" variant="destructive" className="w-full font-bold text-lg h-14" onClick={toggleOnlineStatus}>
                          <PowerOff className="mr-2"/>Desconectarse
                      </Button>
                 </CardContent>
               </Card>
          );
      }
      
      return (
            <Card className="w-full max-w-lg bg-card/95 backdrop-blur-sm border-border/50 text-center">
                <CardHeader>
                    <CardTitle className="font-headline text-4xl">Listo para conducir</CardTitle>
                    <CardDescription>Cuando te conectes, empezarás a recibir solicitudes de viaje.</CardDescription>
                </CardHeader>
                <CardContent>
                     <Button size="lg" className="w-full font-bold text-lg h-14" onClick={toggleOnlineStatus} disabled={user?.driverStatus === 'suspended'}>
                        <Power className="mr-2"/>Conectarse
                     </Button>
                </CardContent>
            </Card>
      );
  }

  return (
    <div className="flex flex-col items-center justify-center w-full h-full p-4">
        <StatusAlerts user={user} />
        {renderContent()}
    </div>
  );
}

const DriverDashboardPage = dynamic(() => Promise.resolve(DriverDashboardPageContent), {
  ssr: false,
  loading: () => <div className="flex h-screen w-full items-center justify-center"><Loader2 className="animate-spin" /> Cargando Panel...</div>
});

export default DriverDashboardPage;

    