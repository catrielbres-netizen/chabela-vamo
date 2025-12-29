
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { createRide } from '@/lib/rides';
import { calculateRide } from '@/lib/calculateRide';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import GooglePlacesAutocomplete from '@/components/google-places-autocomplete';
import { cn } from '@/lib/utils';
import { Car, CarFront, CarTaxiFront, Loader2, Star, Gift, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import DiscountSelector from '@/components/discount-selector';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase/config';

type RideEstimate = {
  distanceText: string;
  distanceMeters: number;
  durationText: string;
  durationMinutes: number;
  estimates: {
    premium: number;
    privado: number;
    express: number;
  };
};

type ServiceType = 'premium' | 'privado' | 'express';

const serviceOptions: {
  id: ServiceType;
  title: string;
  description: string;
  priceLabel: string;
  icon: React.ElementType;
}[] = [
  {
    id: 'premium',
    title: 'Premium',
    description: 'Taxis o remis habilitados (2023+)',
    priceLabel: 'Tarifa oficial',
    icon: CarTaxiFront,
  },
  {
    id: 'privado',
    title: 'Privado',
    description: 'Autos particulares (2016-2022)',
    priceLabel: '10% más barato',
    icon: CarFront,
  },
  {
    id: 'express',
    title: 'Express',
    description: 'El más económico (2010-2015)',
    priceLabel: '25% más barato',
    icon: Car,
  },
];

const POINTS_PER_BONUS = 15;

export default function PassengerPage() {
  const router = useRouter();
  const { user, loading: userLoading } = useUser();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(true);
  const [estimate, setEstimate] = useState<RideEstimate | null>(null);

  const [originInput, setOriginInput] = useState('');
  const [originAddress, setOriginAddress] = useState<string | null>(null);
  const [destinationInput, setDestinationInput] = useState('');
  const [destinationAddress, setDestinationAddress] = useState<string | null>(
    null
  );
  const [selectedService, setSelectedService] = useState<ServiceType>('premium');
  const [selectedBonuses, setSelectedBonuses] = useState(0);
  const [mapsError, setMapsError] = useState<string | null>(null);
  
  const defaultAddress = "Terminal de Omnibus, Rawson, Chubut, Argentina";

  useEffect(() => {
    // If the user has an active ride, redirect them to the ride page.
    if (user?.activeRideId) {
      router.replace(`/dashboard/ride/${user.activeRideId}`);
    }
  }, [user?.activeRideId, router]);


  useEffect(() => {
    const setDefaultOrigin = () => {
      setOriginInput(defaultAddress);
      setOriginAddress(defaultAddress);
      setLocationLoading(false);
    };

    const checkGoogleMaps = () => {
      if (typeof window.google === 'undefined' || typeof window.google.maps === 'undefined') {
        setMapsError("La API de Google Maps no se pudo cargar. Esto puede deberse a un problema de red o a una configuración incorrecta de la clave de API (ApiTargetBlockedMapError). Verificá la consola del navegador y asegurate de que el dominio esté autorizado en tu proyecto de Google Cloud.");
        setDefaultOrigin();
        return false;
      }
      return true;
    }
  
    const timeoutId = setTimeout(() => {
      if (!checkGoogleMaps()) {
        return;
      }

      if (!navigator.geolocation) {
        setDefaultOrigin();
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!window.google || !window.google.maps) {
            setDefaultOrigin();
            return;
          }
    
          const geocoder = new window.google.maps.Geocoder();
          geocoder.geocode(
            {
              location: {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
              },
            },
            (results, status) => {
              if (status === 'OK' && results?.[0]) {
                const address = results[0].formatted_address;
                setOriginInput(address);
                setOriginAddress(address);
              } else {
                setDefaultOrigin();
              }
              setLocationLoading(false);
            }
          );
        },
        () => setDefaultOrigin(),
        { enableHighAccuracy: true, timeout: 5000 }
      );

    }, 500); // 500ms delay

    return () => clearTimeout(timeoutId);

  }, []);


  const handleCalculateRide = async () => {
    if (!originAddress || !destinationAddress) {
      toast({
        variant: 'destructive',
        title: 'Faltan datos',
        description:
          'Por favor, seleccioná un origen y destino válidos de la lista.',
      });
      return;
    }
    setLoading(true);
    setEstimate(null);
    try {
      const result = await calculateRide({
        origin: originAddress,
        destination: destinationAddress,
      });
      setEstimate(result);
    } catch (error) {
      console.error(error);
       toast({
        variant: 'destructive',
        title: 'Error al calcular',
        description: 'No se pudo calcular el viaje. Asegurate que las direcciones sean válidas.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmRide = async () => {
    if (!user || !estimate || !selectedService || !originAddress || !destinationAddress) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Falta información para crear el viaje.',
        });
        return;
    }

    if (!user.profileCompleted) {
        toast({
            title: 'Perfil Incompleto',
            description: 'Necesitás completar tu perfil para poder pedir un viaje.',
        });
        router.push('/dashboard/complete-profile');
        return;
    }

    setLoading(true);

    try {
      const originalPrice = estimate.estimates[selectedService];
      const discountPercentage = selectedBonuses * 5;

      const rideRef = await createRide({
        passengerId: user.uid,
        origin: originAddress,
        destination: destinationAddress,
        serviceType: selectedService,
        priceEstimated: originalPrice,
        distanceMeters: estimate.distanceMeters,
        durationMinutes: estimate.durationMinutes,
        appliedBonuses: selectedBonuses,
        appliedDiscountPercent: discountPercentage,
      });

      // The redirection is now handled by the useEffect listening to user.activeRideId
      
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Error al confirmar',
            description: error.message || 'No se pudo confirmar el viaje. Intentalo de nuevo.',
        });
        console.error(error);
        setLoading(false);
    } 
  };

  if (userLoading || user?.activeRideId) {
    return (
      <div className="flex h-screen items-center justify-center -m-6">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    router.replace('/login');
    return null;
  }

  const totalPoints = user?.vamoPoints || 0;
  const totalAvailableBonuses = Math.floor(totalPoints / POINTS_PER_BONUS);
  const usableBonuses = Math.min(totalAvailableBonuses, 2); // Max 2 bonuses (10%) per ride

  const discountPercentage = selectedBonuses * 5;

  return (
    <div className="flex flex-col justify-center items-center h-full -m-6">
      <Card className="w-full max-w-lg rounded-none md:rounded-lg">
        <CardHeader>
          <CardTitle className="font-headline text-2xl">
            ¿A dónde vamos hoy?
          </CardTitle>
          {user && (
            <CardDescription>
              Listo para tu próximo viaje, {user.nombreCompleto?.split(' ')[0] || user.email}.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
           {mapsError && (
             <Alert variant="destructive" className="mb-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Error de Google Maps</AlertTitle>
                <AlertDescription>{mapsError}</AlertDescription>
            </Alert>
           )}
          {user && (
            <>
              <div className="flex justify-around bg-muted/50 p-3 rounded-lg mb-6 text-center">
                  <div className="flex items-center gap-2">
                    <Gift className="h-5 w-5 text-primary"/>
                    <div>
                      <p className="font-bold text-lg">{totalAvailableBonuses * 5}%</p>
                      <p className="text-xs text-muted-foreground">Descuento</p>
                    </div>
                  </div>
                   <div className="flex items-center gap-2">
                    <Star className="h-5 w-5 text-yellow-400"/>
                    <div>
                      <p className="font-bold text-lg">{totalPoints}</p>
                      <p className="text-xs text-muted-foreground">VamO Points</p>
                    </div>
                  </div>
              </div>
              <Separator className="mb-6"/>
            </>
          )}
          <div className="flex flex-col gap-4">
            <div className="relative">
              <GooglePlacesAutocomplete
                placeholder="¿Dónde te busco?"
                value={originInput}
                onChange={(value) => {
                  setOriginInput(value);
                  setOriginAddress(null);
                  setEstimate(null);
                }}
                onSelect={(address) => {
                  setOriginInput(address);
                  setOriginAddress(address);
                }}
                className="pl-10"
                autoFocus
                disabled={!!mapsError}
              />
              {locationLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 animate-spin text-muted-foreground" />}
            </div>

            <GooglePlacesAutocomplete
              placeholder="¿A dónde vamos?"
              value={destinationInput}
              onChange={(value) => {
                setDestinationInput(value);
                setDestinationAddress(null);
                setEstimate(null);
              }}
              onSelect={(address) => {
                setDestinationInput(address);
                setDestinationAddress(address);
              }}
              className="pl-10"
              disabled={!!mapsError}
            />

            {!estimate && (
              <Button
                onClick={handleCalculateRide}
                disabled={!originAddress || !destinationAddress || loading || !!mapsError}
                size="lg"
                className="font-bold mt-2"
              >
                {loading ? <Loader2 className="animate-spin"/> : 'Calcular Viaje'}
              </Button>
            )}

            {estimate && (
              <div className="mt-4 space-y-4">
                <div className="flex justify-between items-center text-sm text-muted-foreground border rounded-lg p-3">
                  <span className="flex items-center">
                    <div className="w-2 h-2 rounded-full bg-primary mr-2"></div>
                    Distancia: {estimate.distanceText}
                  </span>
                  <span className="flex items-center">
                    <div className="w-2 h-2 rounded-full bg-primary mr-2"></div>
                    Duración: {estimate.durationText}
                  </span>
                </div>
                
                <DiscountSelector
                  usableBonuses={usableBonuses}
                  selectedBonuses={selectedBonuses}
                  onChange={setSelectedBonuses}
                  totalAvailableBonuses={totalAvailableBonuses}
                />

                <div className="grid grid-cols-1 gap-3">
                  {serviceOptions.map(({ id, title, description, icon: Icon }) => {
                    const originalPrice = estimate.estimates[id];
                    const finalPrice = originalPrice * (1 - discountPercentage / 100);
                    return (
                        <div
                        key={id}
                        onClick={() => setSelectedService(id)}
                        className={cn(
                            'flex items-center p-3 rounded-lg border transition-all cursor-pointer',
                            selectedService === id
                            ? 'bg-primary/10 border-primary ring-2 ring-primary'
                            : 'hover:bg-muted'
                        )}
                        >
                        <Icon className="h-8 w-8 mr-4 text-primary" />
                        <div className="flex-1">
                            <p className="font-bold">{title}</p>
                            <p className="text-xs text-muted-foreground">
                            {description}
                            </p>
                        </div>
                        <div className="text-right">
                           {discountPercentage > 0 && (
                             <p className="text-xs text-destructive line-through">${originalPrice.toFixed(0)}</p>
                           )}
                           <p className="text-lg font-bold">${finalPrice.toFixed(0)}</p>
                        </div>
                        </div>
                    );
                  })}
                </div>

                <Button
                  className="w-full mt-3 font-bold"
                  onClick={handleConfirmRide}
                  disabled={loading}
                  size="lg"
                >
                  {loading ? <Loader2 className="animate-spin"/> : `Confirmar Viaje ${selectedService.toUpperCase()}`}
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

    
