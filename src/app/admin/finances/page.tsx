'use client';

import * as React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Loader2, Search, CheckCircle, RefreshCw, AlertCircle, Clock } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { collection, getDocs, query, orderBy, doc, updateDoc, serverTimestamp, getDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';

interface Settlement {
  id: string; // Composite ID: {driverId}_{week}
  driverId: string;
  driverName?: string;
  week: string;
  totalTrips: number;
  commissionDue: number;
  commissionPaid: boolean;
}

const getStatusBadge = (settlement: Settlement) => {
  if (settlement.commissionPaid) {
    return <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/30 gap-1.5"><CheckCircle className="h-3.5 w-3.5"/> Pagado</Badge>;
  }
  // TODO: Add logic for 'late' status, for now all non-paid are pending
  return <Badge variant="default" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 gap-1.5"><Clock className="h-3.5 w-3.5"/> Pendiente</Badge>;
};

export default function AdminFinancesPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [settlements, setSettlements] = React.useState<Settlement[]>([]);
  const [actionLoading, setActionLoading] = React.useState<string | null>(null);

  const fetchSettlements = React.useCallback(async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'driver_weeks'), orderBy('week', 'desc'));
      const snapshot = await getDocs(q);

      const settlementsData: Settlement[] = await Promise.all(snapshot.docs.map(async (docSnap) => {
        const data = docSnap.data();
        const userSnap = await getDoc(doc(db, 'users', data.driverId));
        return {
          id: docSnap.id,
          driverName: userSnap.exists() ? userSnap.data().nombreCompleto : 'Conductor Desconocido',
          ...data,
        } as Settlement;
      }));

      setSettlements(settlementsData);
    } catch (error) {
      console.error("Error fetching settlements:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudieron cargar las liquidaciones.' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    fetchSettlements();
  }, [fetchSettlements]);
  
  const handleMarkAsPaid = async (settlementId: string) => {
      if (!user) return;
      setActionLoading(settlementId);

      const settlementRef = doc(db, 'driver_weeks', settlementId);
      const logRef = doc(collection(db, 'admin_logs'));
      
      const batch = writeBatch(db);

      batch.update(settlementRef, { 
          commissionPaid: true,
          paidAt: serverTimestamp()
      });

      batch.set(logRef, {
        adminId: user.uid,
        adminName: user.nombreCompleto || 'Admin',
        action: 'mark_settlement_paid',
        targetType: 'driver_week',
        targetId: settlementId,
        timestamp: serverTimestamp(),
        details: { newStatus: 'paid' }
      });
      
      try {
        await batch.commit();
        toast({ title: '¡Éxito!', description: 'La liquidación ha sido marcada como pagada.'});
        fetchSettlements(); // Refresh data
      } catch (error) {
         console.error("Error marking as paid: ", error);
         toast({ variant: 'destructive', title: 'Error', description: 'No se pudo actualizar la liquidación.' });
      } finally {
         setActionLoading(null);
      }
  }

  const filteredSettlements = settlements.filter(item =>
    item.driverName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.driverId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.week.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 space-y-4 md:space-y-8 bg-background">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle>Gestión de Finanzas</CardTitle>
              <CardDescription>
                Supervisá y gestioná las liquidaciones semanales de comisiones de los conductores.
              </CardDescription>
            </div>
            <Button variant="outline" onClick={fetchSettlements} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span className="ml-2 hidden md:inline">Actualizar</span>
            </Button>
          </div>
          <div className="relative pt-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 text-muted-foreground -translate-y-1/2" />
            <Input
              placeholder="Buscar por conductor, semana o ID..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Semana</TableHead>
                <TableHead>Conductor</TableHead>
                <TableHead className="text-right">Comisión a Pagar</TableHead>
                <TableHead className="text-center">Estado</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="h-24 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
              ) : filteredSettlements.length > 0 ? (
                filteredSettlements.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.week}</TableCell>
                    <TableCell>
                      <div className="font-medium">{item.driverName}</div>
                      <div className="text-sm text-muted-foreground break-all">{item.driverId}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-lg">${item.commissionDue.toFixed(2)}</TableCell>
                    <TableCell className="text-center">{getStatusBadge(item)}</TableCell>
                    <TableCell>
                      {!item.commissionPaid && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button aria-haspopup="true" size="icon" variant="ghost" disabled={actionLoading === item.id}>
                               {actionLoading === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => handleMarkAsPaid(item.id)}>
                              <CheckCircle className="mr-2 h-4 w-4 text-green-500" /> Marcar como Pagado
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={5} className="h-24 text-center">No hay liquidaciones para mostrar.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
