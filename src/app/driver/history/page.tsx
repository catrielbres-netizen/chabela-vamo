
'use client';

import { useEffect, useState } from 'react';
import {
  Card,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase';
import { collection, query, where, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Ride {
  id: string;
  origin: string;
  destination: string;
  farePaid: number;
  vamoCommissionTotal: number;
  completedAt: Timestamp;
  serviceType: string;
  passengerId: string; // We can show initials or a generic name
}

export default function DriverHistoryPage() {
  const { user, loading: userLoading } = useUser();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const q = query(
      collection(db, 'rides'),
      where('driverId', '==', user.uid),
      where('status', '==', 'finished'),
      orderBy('completedAt', 'desc'),
      limit(30)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const data: Ride[] = snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Ride[];

        setRides(data);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching ride history: ', error);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

  if (loading || userLoading) {
    return (
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-background flex justify-center items-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-background">
      <div className="flex items-center justify-between space-y-2 mb-6">
        <h2 className="text-3xl font-bold tracking-tight font-headline">Historial de Viajes</h2>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Viajes Completados</CardTitle>
          <CardDescription>
            Acá podés ver todos los viajes que completaste, ordenados por los más recientes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rides.length === 0 && !loading ? (
            <div className="text-center py-10 border-2 border-dashed rounded-lg">
              <p className="text-muted-foreground">Todavía no completaste ningún viaje.</p>
              <Button variant="link" asChild className="mt-2">
                <Link href="/driver">¡Conectate para recibir viajes!</Link>
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Ruta</TableHead>
                  <TableHead className="text-right">Ganancia</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rides.map((ride) => (
                  <TableRow key={ride.id}>
                    <TableCell className="text-xs">
                        {ride.completedAt?.toDate().toLocaleDateString('es-AR', { month: 'short', day: 'numeric' })}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium truncate max-w-[200px] md:max-w-xs">{ride.origin} → {ride.destination}</p>
                      <Badge variant="outline" className="capitalize mt-1">{ride.serviceType}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <p className="font-bold text-base">${(ride.farePaid - ride.vamoCommissionTotal).toFixed(2)}</p>
                      <p className="text-xs text-destructive">-${ride.vamoCommissionTotal.toFixed(2)} com.</p>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
