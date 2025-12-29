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
import { Loader2, RefreshCw, Bell, Search, User, FileText } from 'lucide-react';
import { collection, getDocs, query, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { Input } from '@/components/ui/input';

interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  createdAt: Timestamp;
  read: boolean;
}

const getNotificationIcon = (type: string) => {
    switch (type) {
        case 'weekly_commission':
            return <Bell className="h-4 w-4 text-yellow-400" />;
        case 'account_approved':
            return <User className="h-4 w-4 text-green-400" />;
        case 'document_rejected':
            return <FileText className="h-4 w-4 text-red-400" />;
        default:
            return <Bell className="h-4 w-4 text-muted-foreground" />;
    }
}

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = React.useState<Notification[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');

  const fetchNotifications = React.useCallback(async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Notification[];
      setNotifications(data);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const filteredNotifications = notifications.filter(n =>
    n.userId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 space-y-4 md:space-y-8 bg-background">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle>Historial de Notificaciones</CardTitle>
              <CardDescription>
                Registro de todas las notificaciones enviadas a los usuarios a través del sistema.
              </CardDescription>
            </div>
            <Button variant="outline" onClick={fetchNotifications} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span className="ml-2 hidden md:inline">Actualizar</span>
            </Button>
          </div>
          <div className="relative pt-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 text-muted-foreground -translate-y-1/2" />
            <Input
              placeholder="Buscar por ID de usuario, título o tipo..."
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
                <TableHead>Fecha</TableHead>
                <TableHead>Usuario ID</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Título</TableHead>
                <TableHead>Leída</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="h-24 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
              ) : filteredNotifications.length > 0 ? (
                filteredNotifications.map((n) => (
                  <TableRow key={n.id}>
                    <TableCell className="text-xs">
                      {n.createdAt?.toDate().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'medium' }) || 'N/A'}
                    </TableCell>
                    <TableCell>
                      <div className="font-mono text-xs">{n.userId}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="gap-1.5 capitalize">
                        {getNotificationIcon(n.type)}
                        {n.type.replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{n.title}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-xs">{n.message}</div>
                    </TableCell>
                    <TableCell>
                        <Badge variant={n.read ? "secondary" : "destructive"}>
                            {n.read ? 'Sí' : 'No'}
                        </Badge>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={5} className="h-24 text-center">No se encontraron notificaciones.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

    