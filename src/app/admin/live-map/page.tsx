'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

interface DriverLocation {
  id: string;
  lat: number;
  lng: number;
  nombreCompleto?: string;
}

export default function LiveMapPage() {
  const mapRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);
  const db = useFirestore();
  const [drivers, setDrivers] = useState<DriverLocation[]>([]);
  const markersRef = useRef<Map<string, google.maps.Marker>>(new Map());

  // Listen for online drivers in real-time
  useEffect(() => {
    if (!db) return;

    const q = query(collection(db, 'users'), where('isOnline', '==', true), where('role', '==', 'driver'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const driverData: DriverLocation[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.ubicacionActual?.latitude && data.ubicacionActual?.longitude) {
          driverData.push({
            id: doc.id,
            lat: data.ubicacionActual.latitude,
            lng: data.ubicacionActual.longitude,
            nombreCompleto: data.nombreCompleto || 'Conductor',
          });
        }
      });
      setDrivers(driverData);
    });

    return () => unsubscribe();
  }, [db]);

  useEffect(() => {
    const loader = new Loader({
      apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
      version: 'weekly',
    });

    let map: google.maps.Map;

    loader.load().then(() => {
      if (mapRef.current) {
        map = new google.maps.Map(mapRef.current, {
          center: { lat: -34.6037, lng: -58.3816 }, // Center of Buenos Aires
          zoom: 13,
          mapId: 'VAMO_ADMIN_MAP',
          disableDefaultUI: true,
          zoomControl: true,
        });
        
        setIsLoading(false);
        markersRef.current = new Map();
      }
    }).catch(e => {
        console.error("Failed to load Google Maps", e);
        setMapError("No se pudo cargar la API de Google Maps. Verificá que la clave de API esté correctamente configurada y que la 'Maps JavaScript API' esté habilitada para tu dominio en la Google Cloud Console.");
        setIsLoading(false);
    });
    
  }, []);
  
  // Update markers on the map when drivers state changes
  useEffect(() => {
    if (!mapRef.current || !window.google || mapError) return;

    const map = (mapRef.current as any).map;
    if (!map) return;
    
    const currentMarkers = markersRef.current;
    const newDriverIds = new Set(drivers.map(d => d.id));

    // Remove markers for drivers who went offline
    currentMarkers.forEach((marker, driverId) => {
        if (!newDriverIds.has(driverId)) {
            marker.setMap(null);
            currentMarkers.delete(driverId);
        }
    });

    // Add or update markers for online drivers
    drivers.forEach(driver => {
        const position = { lat: driver.lat, lng: driver.lng };
        if (currentMarkers.has(driver.id)) {
            // Driver exists, just update position
            currentMarkers.get(driver.id)?.setPosition(position);
        } else {
            // New driver came online, create a new marker
            const marker = new google.maps.Marker({
              position,
              map,
              title: driver.nombreCompleto,
              // TODO: Use custom icons for online/offline/in-ride drivers
            });
            currentMarkers.set(driver.id, marker);
        }
    });

  }, [drivers, mapError]);


  return (
     <div className="w-full h-full relative">
        <div ref={mapRef} className={mapError ? 'hidden' : 'w-full h-full rounded-lg'} />
        {isLoading && (
            <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-10">
                <Card className="text-center">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Loader2 className="animate-spin" />
                            Cargando Mapa...
                        </CardTitle>
                        <CardDescription>
                            Inicializando la vista en tiempo real.
                        </CardDescription>
                    </CardHeader>
                </Card>
            </div>
        )}
        {mapError && (
             <div className="absolute inset-0 flex items-center justify-center z-10">
                <Alert variant="destructive" className="max-w-lg">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Error de Google Maps</AlertTitle>
                    <AlertDescription>
                        {mapError}
                         <a href="https://developers.google.com/maps/documentation/javascript/error-messages#api-target-blocked-map-error" target="_blank" rel="noopener noreferrer" className="underline font-bold ml-1">
                            Más información
                        </a>
                    </AlertDescription>
                </Alert>
            </div>
        )}
    </div>
  );
}
