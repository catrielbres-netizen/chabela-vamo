
'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase';
import { collection, query, where, getDocs, Timestamp, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { getISOWeek, startOfWeek, endOfWeek } from 'date-fns';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, AlertCircle, ShoppingCart } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

interface Ride {
  id: string;
  completedAt: Timestamp;
  farePaid: number;
  vamoCommissionTotal: number;
}

// Reemplaza esto con tu link de Mercado Pago real
const MERCADO_PAGO_BASE_LINK = "https://link.mercadopago.com.ar/tudireccion";

function isPaymentWindowOpen() {
  const now = new Date();
  const day = now.getDay(); // 0 = domingo
  const hour = now.getHours();
  // Para pruebas, abrimos la ventana siempre. En producción, usar las condiciones reales.
  // return day === 0 && hour >= 18 && hour < 20;
  return true;
}

export default function CommissionsPage() {
  const { user, loading: userLoading } = useUser();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const today = new Date();
    const weekStart = startOfWeek(today, { weekStartsOn: 1 }); // Lunes
    const weekEnd = endOfWeek(today, { weekStartsOn: 1 });

    const ridesQuery = query(
      collection(db, 'rides'),
      where('driverId', '==', user.uid),
      where('status', '==', 'finished'),
      where('completedAt', '>=', Timestamp.fromDate(weekStart)),
      where('completedAt', '<=', Timestamp.fromDate(weekEnd))
    );

    const unsubscribe = onSnapshot(ridesQuery, (snapshot) => {
        const weeklyRides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Ride[];
        setRides(weeklyRides);
        setLoading(false);
    }, (err) => {
        console.error("Error fetching weekly rides:", err);
        setError("No se pudieron cargar los viajes de la semana.");
        setLoading(false);
    });
    
    return () => unsubscribe();
  }, [user]);

  const totalEarnings = rides.reduce((acc, ride) => acc + (ride.farePaid - ride.vamoCommissionTotal), 0);
  const totalCommission = rides.reduce((acc, ride) => acc + ride.vamoCommissionTotal, 0);
  const paymentStatus = 'Pendiente'; // Placeholder

  const handlePayment = () => {
    if (totalCommission > 0) {
      // Construimos el link de pago con el monto
      const paymentLink = `${MERCADO_PAGO_BASE_LINK}?amount=${totalCommission.toFixed(2)}`;
      window.open(paymentLink, '_blank');
    }
  };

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
        <h2 className="text-3xl font-bold tracking-tight font-headline">Pago de Comisiones</h2>
        <Badge variant="outline" className="text-sm">Semana #{getISOWeek(new Date())}</Badge>
      </div>

      {error && (
         <Card className="bg-destructive/10 border-destructive">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                    <AlertCircle /> Error al cargar datos
                </CardTitle>
            </CardHeader>
            <CardContent>
                <p>{error}</p>
            </CardContent>
         </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
            <Card>
                <CardHeader>
                    <CardTitle>Viajes de la Semana</CardTitle>
                    <CardDescription>Esta es la lista de viajes completados en la semana actual.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Fecha</TableHead>
                                <TableHead className="text-right">Tarifa Viaje</TableHead>
                                <TableHead className="text-right text-primary">Comisión (8%)</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rides.length > 0 ? (
                                rides.map(ride => (
                                    <TableRow key={ride.id}>
                                        <TableCell>{ride.completedAt.toDate().toLocaleDateString('es-AR')}</TableCell>
                                        <TableCell className="text-right">${ride.farePaid.toFixed(2)}</TableCell>
                                        <TableCell className="text-right font-medium text-primary">-${ride.vamoCommissionTotal.toFixed(2)}</TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center h-24">No hay viajes esta semana.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
        <div>
            <Card className="sticky top-6">
                <CardHeader>
                    <CardTitle>Resumen de Pago</CardTitle>
                    <CardDescription>Total a pagar a VamO por las comisiones de esta semana.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Tu ganancia</span>
                        <span className="font-bold text-lg">${totalEarnings.toFixed(2)}</span>
                    </div>
                     <Separator />
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Comisión a pagar</span>
                        <span className="font-bold text-lg text-primary">${totalCommission.toFixed(2)}</span>
                    </div>
                     <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Estado</span>
                        <Badge variant={paymentStatus === 'Pendiente' ? 'destructive' : 'secondary'}>{paymentStatus}</Badge>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button 
                        className="w-full font-bold" 
                        size="lg"
                        disabled={totalCommission === 0 || !isPaymentWindowOpen()}
                        onClick={handlePayment}
                    >
                        <ShoppingCart className="mr-2 h-5 w-5" />
                        Pagar con Mercado Pago
                    </Button>
                </CardFooter>
            </Card>
        </div>
      </div>
    </div>
  );
}
