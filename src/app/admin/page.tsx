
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
import { MoreHorizontal, UserCheck, DollarSign, Users, Clock, Search, MapIcon, Loader2, RefreshCw, Trash2, AlertCircle } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import { db } from '@/firebase/config';
import { collection, getDocs, query, where, Timestamp, writeBatch } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

interface Driver {
    id: string;
    nombreCompleto?: string;
    creadoEn?: Timestamp;
    driverStatus?: 'pending_docs' | 'under_review' | 'active' | 'suspended';
}

export default function AdminPage() {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [loading, setLoading] = React.useState({
    stats: true,
    drivers: true,
    cleanup: false,
  });
  const { toast } = useToast();
  
  // Real-time stats
  const [onlineDrivers, setOnlineDrivers] = React.useState(0);
  const [activeRides, setActiveRides] = React.useState(0);
  const [driversToReview, setDriversToReview] = React.useState<Driver[]>([]);
  const [todayGross, setTodayGross] = React.useState(0);
  const [formattedDates, setFormattedDates] = React.useState<Record<string, string>>({});
  const [showCleanupDialog, setShowCleanupDialog] = React.useState(false);


  const fetchData = React.useCallback(async () => {
    setLoading({ stats: true, drivers: true, cleanup: false });

    try {
        // Fetch stats in parallel
        const onlineDriversQuery = query(collection(db, 'users'), where('isOnline', '==', true), where('role', '==', 'driver'));
        const activeRidesQuery = query(collection(db, 'rides'), where('status', 'in', ['searching', 'offered', 'accepted', 'arrived', 'started', 'paused']));
        
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const startOfTodayTimestamp = Timestamp.fromDate(startOfToday);
        const todayRidesQuery = query(
            collection(db, 'rides'), 
            where('status', '==', 'finished'),
            where('completedAt', '>=', startOfTodayTimestamp)
        );

        const [onlineDriversSnap, activeRidesSnap, todayRidesSnap] = await Promise.all([
            getDocs(onlineDriversQuery),
            getDocs(activeRidesQuery),
            getDocs(todayRidesSnap)
        ]);

        setOnlineDrivers(onlineDriversSnap.size);
        setActiveRides(activeRidesSnap.size);
        const total = todayRidesSnap.docs.reduce((sum, doc) => sum + (doc.data().farePaid || 0), 0);
        setTodayGross(total);

        setLoading(prev => ({ ...prev, stats: false }));

        // Fetch drivers to review
        const driversQuery = query(collection(db, 'users'), where('driverStatus', 'in', ['pending_docs', 'under_review']));
        const driversSnap = await getDocs(driversQuery);
        const driversData = driversSnap.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        })) as Driver[];
        setDriversToReview(driversData);
        
        setLoading(prev => ({ ...prev, drivers: false }));

    } catch (error) {
        console.error("Error fetching admin data:", error);
        setLoading({ stats: false, drivers: false, cleanup: false });
    }
  }, []);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCleanupRides = async () => {
    setLoading(prev => ({ ...prev, cleanup: true }));
    try {
        const activeStatuses = ['searching', 'offered', 'accepted', 'arrived', 'started', 'paused'];
        const q = query(collection(db, 'rides'), where('status', 'in', activeStatuses));
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
            toast({ title: "Todo limpio", description: "No se encontraron viajes activos para cancelar." });
            setLoading(prev => ({ ...prev, cleanup: false }));
            setShowCleanupDialog(false);
            return;
        }

        const batch = writeBatch(db);
        const userIdsToClean = new Set<string>();

        snapshot.forEach(docSnap => {
            batch.update(docSnap.ref, { status: 'cancelled', cancelledBy: 'system' });
            const data = docSnap.data();
            if (data.passengerId) userIdsToClean.add(data.passengerId);
            if (data.driverId) userIdsToClean.add(data.driverId);
        });
        
        userIdsToClean.forEach(uid => {
            const userRef = doc(db, 'users', uid);
            batch.update(userRef, { activeRideId: null });
        });

        await batch.commit();
        
        toast({ title: "Limpieza completada", description: `Se cancelaron ${snapshot.size} viajes activos.` });
        fetchData(); // Refresh data after cleanup

    } catch (error) {
        console.error("Error cleaning up rides:", error);
        toast({ variant: 'destructive', title: "Error en la limpieza", description: "No se pudieron limpiar los viajes." });
    } finally {
        setLoading(prev => ({ ...prev, cleanup: false }));
        setShowCleanupDialog(false);
    }
  };


  const filteredDrivers = driversToReview.filter(driver => 
    driver.nombreCompleto?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    driver.id.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  React.useEffect(() => {
    if (driversToReview.length > 0) {
      const newFormattedDates: Record<string, string> = {};
      driversToReview.forEach(driver => {
        if (driver.creadoEn && !formattedDates[driver.id]) {
          newFormattedDates[driver.id] = driver.creadoEn.toDate().toLocaleDateString('es-AR');
        }
      });
      if (Object.keys(newFormattedDates).length > 0) {
        setFormattedDates(prev => ({ ...prev, ...newFormattedDates }));
      }
    }
  }, [driversToReview, formattedDates]);


  return (
    <>
      <div className="flex-1 space-y-4 md:space-y-8 bg-background">
        <div className="flex items-center justify-between space-y-2 mb-6">
          <h2 className="text-3xl font-bold tracking-tight font-headline">Dashboard</h2>
          <div className="flex items-center gap-2">
            <Button variant="destructive" onClick={() => setShowCleanupDialog(true)} disabled={loading.stats || loading.drivers || loading.cleanup}>
                <Trash2 className={`h-4 w-4 ${loading.cleanup ? 'animate-spin' : ''}`} />
                <span className="ml-2 hidden md:inline">Limpiar Viajes Activos</span>
            </Button>
            <Button variant="outline" onClick={fetchData} disabled={loading.stats || loading.drivers}>
                <RefreshCw className={`h-4 w-4 ${(loading.stats || loading.drivers) ? 'animate-spin' : ''}`} />
                <span className="ml-2 hidden md:inline">Actualizar</span>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Conductores Online</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  {loading.stats ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">{onlineDrivers}</div>}
                  <p className="text-xs text-muted-foreground">Activos en este momento</p>
              </CardContent>
          </Card>
           <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Viajes en Curso</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  {loading.stats ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">{activeRides}</div>}
                  <p className="text-xs text-muted-foreground">Pasajeros y conductores activos</p>
              </CardContent>
          </Card>
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Ingresos Hoy (Bruto)</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  {loading.stats ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">${todayGross.toFixed(2)}</div>}
                  <p className="text-xs text-muted-foreground">Total de viajes finalizados hoy</p>
              </CardContent>
          </Card>
          <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pendientes de Aprobación</CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                  {loading.drivers ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">+{driversToReview.length}</div>}
                  <p className="text-xs text-muted-foreground">Conductores esperando validación</p>
              </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="lg:col-span-4">
              <CardHeader>
              <CardTitle>Conductores por Validar</CardTitle>
              <CardDescription>
                  Revisá la documentación de los nuevos conductores para activarlos en la plataforma.
              </CardDescription>
              <div className="relative pt-4">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 text-muted-foreground -translate-y-1/2" />
                  <Input
                  placeholder="Buscar por nombre o ID..."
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
                      <TableHead>Conductor</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="hidden md:table-cell">Fecha de Registro</TableHead>
                      <TableHead>
                      <span className="sr-only">Acciones</span>
                      </TableHead>
                  </TableRow>
                  </TableHeader>
                  <TableBody>
                  {loading.drivers ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center">
                          <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                        </TableCell>
                      </TableRow>
                    ) : filteredDrivers.length > 0 ? (
                      filteredDrivers.map((driver) => (
                      <TableRow key={driver.id}>
                          <TableCell>
                          <div className="font-medium">{driver.nombreCompleto || 'Nombre no disponible'}</div>
                          <div className="text-sm text-muted-foreground break-all">ID: {driver.id}</div>
                          </TableCell>
                          <TableCell>
                             <Badge variant={driver.driverStatus === 'pending_docs' ? 'default' : 'secondary'}>{driver.driverStatus === 'pending_docs' ? 'Pendiente Docs' : 'En Revisión'}</Badge>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                             {formattedDates[driver.id] || '...'}
                          </TableCell>
                          <TableCell>
                          <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                              <Button aria-haspopup="true" size="icon" variant="ghost">
                                  <MoreHorizontal className="h-4 w-4" />
                                  <span className="sr-only">Toggle menu</span>
                              </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                              <DropdownMenuItem>Revisar Documentos</DropdownMenuItem>
                              <DropdownMenuItem>Contactar por WhatsApp</DropdownMenuItem>
                              <DropdownMenuItem className="text-destructive">Rechazar Conductor</DropdownMenuItem>
                              </DropdownMenuContent>
                          </DropdownMenu>
                          </TableCell>
                      </TableRow>
                      ))
                  ) : (
                      <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center">
                          No se encontraron conductores pendientes o con ese criterio de búsqueda.
                      </TableCell>
                      </TableRow>
                  )}
                  </TableBody>
              </Table>
              </CardContent>
          </Card>

           <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Mapa en Vivo</CardTitle>
              <CardDescription>
                Vista rápida de los conductores activos.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center bg-muted aspect-video rounded-lg">
              <MapIcon className="w-16 h-16 text-muted-foreground" />
              <Button asChild className="mt-4">
                <Link href="/admin/live-map">
                  Abrir Mapa Completo
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
      <AlertDialog open={showCleanupDialog} onOpenChange={setShowCleanupDialog}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <AlertCircle className="text-destructive" />
                  ¿Estás seguro?
                </AlertDialogTitle>
                <AlertDialogDescription>
                    Esta acción cancelará todos los viajes que no estén finalizados o ya cancelados.
                    Los pasajeros y conductores involucrados serán desvinculados de esos viajes.
                    Esta acción es irreversible.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel disabled={loading.cleanup}>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleCleanupRides} className="bg-destructive hover:bg-destructive/90" disabled={loading.cleanup}>
                    {loading.cleanup ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Sí, cancelar todo'}
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
