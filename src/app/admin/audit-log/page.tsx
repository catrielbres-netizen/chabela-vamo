'use client';

import { useEffect, useState, useCallback } from 'react';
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
import { Input } from '@/components/ui/input';
import { Loader2, Search, RefreshCw } from 'lucide-react';
import { db } from '@/firebase/config';
import { collection, query, orderBy, getDocs, Timestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';

interface AuditLog {
  id: string;
  timestamp: Timestamp;
  adminName: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, any>;
}

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
        const logsQuery = query(collection(db, 'admin_logs'), orderBy('timestamp', 'desc'));
        const snapshot = await getDocs(logsQuery);
        const logsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        })) as AuditLog[];
        setLogs(logsData);
    } catch (error) {
        console.error("Error fetching audit logs: ", error);
    } finally {
        setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const getActionBadgeVariant = (action: string) => {
    if (action.includes('approve') || action.includes('create')) return 'secondary';
    if (action.includes('suspend') || action.includes('reject')) return 'destructive';
    if (action.includes('update')) return 'default';
    return 'outline';
  };

  const filteredLogs = logs.filter(log =>
    (log.adminName && log.adminName.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (log.action && log.action.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (log.targetId && log.targetId.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="flex-1 space-y-4 md:space-y-8 bg-background">
      <Card>
        <CardHeader>
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle>Registro de Auditoría</CardTitle>
                    <CardDescription>
                        Un historial de todas las acciones importantes realizadas por los administradores en el sistema.
                    </CardDescription>
                </div>
                <Button variant="outline" onClick={fetchLogs} disabled={loading}>
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    <span className="ml-2 hidden md:inline">Actualizar</span>
                </Button>
            </div>
          <div className="relative pt-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 text-muted-foreground -translate-y-1/2" />
            <Input
              placeholder="Buscar por admin, acción o ID de objetivo..."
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
                <TableHead>Admin</TableHead>
                <TableHead>Acción</TableHead>
                <TableHead>Objetivo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                  </TableCell>
                </TableRow>
              ) : filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      {log.timestamp?.toDate().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'medium' }) || 'N/A'}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{log.adminName || 'Sistema'}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getActionBadgeVariant(log.action)}>
                        {log.action.replace(/_/g, ' ').toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{log.targetType.toUpperCase()}: {log.targetId}</div>
                      {log.details && (
                        <div className="text-xs text-muted-foreground break-all">
                          {JSON.stringify(log.details)}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    No se encontraron registros de auditoría.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
