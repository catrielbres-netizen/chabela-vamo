
"use client"

import { useParams, useRouter } from "next/navigation"
import { useRide } from "@/hooks/useRide"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Loader2, Car, CheckCircle, Star, Search, MapPin, PlayCircle, PauseCircle, Flag, Clock, XCircle, AlertTriangle } from "lucide-react"
import { useEffect, useState } from "react"
import { doc, onSnapshot, Timestamp, updateDoc, serverTimestamp } from "firebase/firestore"
import { db } from "@/firebase/config"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useUser } from "@/firebase"
import { useToast } from "@/hooks/use-toast"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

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
        <Card className="w-full bg-orange-950/80 border-orange-500/50 text-center mb-4">
            <CardHeader>
                <CardTitle className="flex items-center justify-center gap-2 font-headline text-xl text-orange-400">
                    <Clock className="animate-pulse" />
                    Viaje en Espera
                </CardTitle>
                 <CardDescription>El tiempo de espera se suma a la tarifa final.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-around items-center">
                <div className="text-center">
                    <p className="text-sm text-muted-foreground">Tiempo</p>
                    <p className="text-3xl font-bold font-mono">{formatTime(elapsedSeconds)}</p>
                </div>
                <div className="text-center">
                    <p className="text-sm text-muted-foreground">Costo de espera</p>
                    <p className="text-3xl font-bold font-mono">${currentPauseCost.toFixed(2)}</p>
                </div>
            </CardContent>
        </Card>
    )
}

type DriverProfile = {
  id: string;
  nombreCompleto?: string;
  photoURL?: string;
  vehiculo?: {
    marca: string;
    modelo: string;
    patente: string;
  };
  rating?: number;
};

// Helper function to get status details
const getStatusDetails = (status?: string) => {
    switch (status) {
        case 'searching':
        case 'offered':
            return { icon: <Search className="animate-pulse" />, title: 'Buscando conductor…', description: 'Aguardá mientras encontramos un conductor para vos.' };
        case 'accepted':
            return { icon: <CheckCircle className="text-green-500" />, title: '¡Conductor en camino!', description: 'Tu conductor está en camino a buscarte.' };
        case 'arrived':
            return { icon: <MapPin className="text-blue-500" />, title: '¡El conductor llegó!', description: 'Tu conductor te está esperando en el punto de partida.' };
        case 'started':
            return { icon: <PlayCircle className="text-green-500" />, title: 'Viaje en curso', description: '¡Disfrutá tu viaje!' };
        case 'paused':
            return { icon: <PauseCircle className="text-orange-500" />, title: 'Viaje en pausa', description: 'El conductor ha hecho una parada temporal.' };
        case 'finished':
            return { icon: <Flag className="text-primary" />, title: '¡Llegaste a tu destino!', description: 'Esperamos que hayas tenido un excelente viaje.' };
        case 'cancelled':
             return { icon: <XCircle className="text-destructive" />, title: 'Viaje Cancelado', description: 'Este viaje ha sido cancelado.' };
        default:
            return { icon: <Loader2 className="animate-spin" />, title: 'Cargando estado…', description: 'Un momento por favor...' };
    }
}


export default function RideSearchingPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useUser();
  const rideId = params.rideId as string
  const { toast } = useToast();

  const { ride, loading: rideLoading } = useRide(rideId)
  const [driver, setDriver] = useState<DriverProfile | null>(null);
  const [driverLoading, setDriverLoading] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);


  useEffect(() => {
    if (!ride?.driverId) {
      setDriver(null);
      return;
    }

    setDriverLoading(true);
    const driverRef = doc(db, "users", ride.driverId);
    
    const unsubscribe = onSnapshot(driverRef, (snap) => {
      if (snap.exists()) {
        const driverData = snap.data();
        setDriver({
          id: snap.id,
          nombreCompleto: driverData.nombreCompleto,
          photoURL: driverData.photoURL,
          vehiculo: driverData.vehiculo || { marca: "Toyota", modelo: "Corolla", patente: "ABC 123" },
          rating: driverData.rating || 4.9
        });
      } else {
        setDriver(null);
        console.error("Driver document not found for ID:", ride.driverId);
      }
      driverLoading && setDriverLoading(false);
    }, (error) => {
        console.error("Error fetching driver details:", error);
        setDriverLoading(false);
    });

    return () => unsubscribe();
  }, [ride?.driverId, driverLoading]);
  
  const handleCancelRide = async () => {
    if (!rideId || !user) return;
    setIsCancelling(true);
    try {
        const rideRef = doc(db, "rides", rideId);
        await updateDoc(rideRef, {
            status: 'cancelled',
            cancelledBy: "passenger",
            cancelledAt: serverTimestamp(),
        });

        // Also clear the active ride from the user's document
        await updateDoc(doc(db, "users", user.uid), { activeRideId: null });

        toast({
            title: "Viaje cancelado",
            description: "Tu solicitud ha sido cancelada correctamente.",
        });
        
        // No need to redirect here, the listener will do it.

    } catch (error) {
        console.error("Error cancelling ride:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "No se pudo cancelar el viaje.",
        });
        setIsCancelling(false);
    }
  };

  useEffect(() => {
      if (ride?.status === 'cancelled' || ride?.status === 'finished') {
          const timer = setTimeout(() => {
              router.replace('/dashboard');
          }, 3000);
          return () => clearTimeout(timer);
      }
  }, [ride?.status, router]);


  if (rideLoading) {
    return (
        <div className="flex justify-center items-center h-full -m-6">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <CardTitle>Cargando Viaje...</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-4">
                    <Loader2 className="animate-spin w-10 h-10 text-primary" />
                </CardContent>
            </Card>
        </div>
    )
  }

  if (!ride) {
    return <div className="flex justify-center items-center h-full -m-6">
        <Card className="w-full max-w-md text-center">
            <CardHeader>
                <CardTitle className="text-destructive">Error</CardTitle>
            </CardHeader>
            <CardContent>
                <p>Viaje no encontrado o inválido.</p>
                 <Button onClick={() => router.replace('/dashboard')} className="mt-4">Volver al inicio</Button>
            </CardContent>
        </Card>
    </div>
  }

  const statusDetails = getStatusDetails(ride.status);
  const showDriverInfo = driver && ['accepted', 'arrived', 'started', 'paused', 'finished'].includes(ride.status);
  const canCancel = ride.status === 'searching' || ride.status === 'offered';

  if (ride.status === 'cancelled') {
    return (
        <div className="flex justify-center items-center h-full -m-6">
             <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <CardTitle className="flex items-center justify-center gap-2 font-headline text-2xl">
                        {statusDetails.icon}
                        {statusDetails.title}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p>Tu solicitud de viaje ha sido cancelada. Serás redirigido al inicio.</p>
                </CardContent>
             </Card>
        </div>
    )
  }
   if (ride.status === 'finished') {
    return (
        <div className="flex justify-center items-center h-full -m-6">
             <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <CardTitle className="flex items-center justify-center gap-2 font-headline text-2xl">
                        {statusDetails.icon}
                        {statusDetails.title}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p>¡Gracias por viajar con VamO! Serás redirigido al inicio.</p>
                </CardContent>
             </Card>
        </div>
    )
  }

  return (
    <div className="flex justify-center items-center h-full -m-6">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle className="flex items-center justify-center gap-2 font-headline text-2xl">
            {statusDetails.icon}
            {statusDetails.title}
          </CardTitle>
          <CardDescription>
            {statusDetails.description}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col items-center gap-4">
            {ride.status === 'paused' && <PausedRideView ride={ride} />}
            
            {(driverLoading || (ride.driverId && !driver)) && <Loader2 className="animate-spin" />}
            
            {showDriverInfo && driver && (
                <Card className="w-full text-left bg-muted/50">
                    <CardContent className="p-4 flex items-center gap-4">
                        <Avatar className="h-16 w-16">
                            <AvatarImage src={driver.photoURL} alt={driver.nombreCompleto} />
                            <AvatarFallback>{driver.nombreCompleto?.charAt(0) || 'D'}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                            <p className="font-bold text-lg">{driver.nombreCompleto}</p>
                            <p className="text-sm text-muted-foreground">{driver.vehiculo?.marca} {driver.vehiculo?.modelo} &middot; <span className="font-mono">{driver.vehiculo?.patente}</span></p>
                            <div className="flex items-center gap-1 text-sm font-bold text-primary">
                                <Star className="w-4 h-4 fill-current" />
                                <span>{driver.rating}</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}
          
          <div className="text-left w-full text-sm border-t pt-4 mt-2">
            <p className="mb-2 text-xs text-muted-foreground uppercase font-bold">Detalles del Viaje</p>
            <p><strong>Origen:</strong> {ride.origin}</p>
            <p><strong>Destino:</strong> {ride.destination}</p>
            <p><strong>Servicio:</strong> <span className="capitalize font-semibold">{ride.serviceType}</span></p>
            {ride.farePaid && ride.farePaid > 0 && <p><strong>Precio (estimado + espera):</strong> <span className="font-bold">${(ride.farePaid + (ride.accumulatedWaitCost || 0)).toFixed(2)}</span></p>}
          </div>
        </CardContent>

        {canCancel && (
            <CardFooter>
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" className="w-full font-bold" disabled={isCancelling}>
                             {isCancelling ? <Loader2 className="animate-spin" /> : 'Cancelar Búsqueda'}
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Estás seguro de cancelar el viaje?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Podés cancelar sin costo mientras buscamos un conductor. Si un conductor ya fue asignado, podrían aplicarse cargos.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Volver</AlertDialogCancel>
                            <AlertDialogAction onClick={handleCancelRide} className="bg-destructive hover:bg-destructive/90">Confirmar Cancelación</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </CardFooter>
        )}
      </Card>
    </div>
  )
}

    