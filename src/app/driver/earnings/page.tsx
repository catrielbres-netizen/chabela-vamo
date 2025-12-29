
'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase';
import { collection, query, where, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, AlertCircle, TrendingUp, Check, Clock } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

interface Settlement {
  id: string;
  week: string;
  totalTrips: number;
  commissionDue: number;
  commissionPaid: boolean;
  paidAt: Timestamp | null;
  // TODO: Add `totalAmount` collected by driver
}

const getStatusBadge = (settlement: Settlement) => {
    if (settlement.commissionPaid) {
        return <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/30 gap-1.5"><Check className="h-3.5 w-3.5"/> Pagado</Badge>;
    }
    // TODO: Add logic for "late" status
    return <Badge variant="destructive" className="gap-1.5"><Clock className="h-3.5 w-3.5"/> Pendiente</Badge>;
};

export default function SettlementsHistoryPage() {
  const { user, loading: userLoading } = useUser();
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const settlementsQuery = query(
      collection(db, 'driver_weeks'),
      where('driverId', '==', user.uid),
      orderBy('week', 'desc')
    );

    const unsubscribe = onSnapshot(settlementsQuery, (snapshot) => {
        const weeklySettlements = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Settlement[];
        setSettlements(weeklySettlements);
        setLoading(false);
    }, (err) => {
        console.error("Error fetching settlements:", err);
        setError("No se pudieron cargar las liquidaciones.");
        setLoading(false);
    });
    
    return () => unsubscribe();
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
        <h2 className="text-3xl font-bold tracking-tight font-headline">Historial de Liquidaciones</h2>
      </div>

      {error && (
         <Card className="bg-destructive/10 border-destructive">
            <CardHeader><CardTitle className="flex items-center gap-2 text-destructive"><AlertCircle /> Error</CardTitle></CardHeader>
            <CardContent><p>{error}</p></CardContent>
         </Card>
      )}

      <Card>
        <CardHeader>
            <CardTitle>Resumen Semanal</CardTitle>
            <CardDescription>Este es tu historial de comisiones pagadas y pendientes a VamO.</CardDescription>
        </CardHeader>
        <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Semana</TableHead>
                        <TableHead className="text-center">Viajes</TableHead>
                        <TableHead className="text-right">Comisión Pagada</TableHead>
                        <TableHead className="text-center">Estado</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {loading ? (
                         <TableRow>
                            <TableCell colSpan={4} className="text-center h-24"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell>
                        </TableRow>
                    ) : settlements.length > 0 ? (
                        settlements.map(item => (
                            <TableRow key={item.id}>
                                <TableCell className="font-medium">{item.week}</TableCell>
                                <TableCell className="text-center">{item.totalTrips}</TableCell>
                                <TableCell className="text-right font-mono">${item.commissionDue.toFixed(2)}</TableCell>
                                <TableCell className="text-center">{getStatusBadge(item)}</TableCell>
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={4} className="text-center h-24">No hay liquidaciones para mostrar.</TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </CardContent>
      </Card>
    </div>
  );
}
