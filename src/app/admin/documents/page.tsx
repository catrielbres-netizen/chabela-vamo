'use client';

import * as React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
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
import { MoreHorizontal, Loader2, Search, Check, X, Eye, RefreshCw } from 'lucide-react';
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
} from "@/components/ui/alert-dialog"
import { Input } from '@/components/ui/input';
import { collectionGroup, getDocs, query, where, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase/config';

interface Document {
  id: string; // docId in subcollection, e.g. "dni_frente"
  userId: string;
  userName?: string;
  type: string;
  uploadedAt: { seconds: number; nanoseconds: number; };
  fileUrl: string;
  status: 'uploaded' | 'approved' | 'rejected';
}

export default function AdminDocumentsPage() {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [documents, setDocuments] = React.useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = React.useState<Document | null>(null);
  const [isRejecting, setIsRejecting] = React.useState(false);
  const [actionLoading, setActionLoading] = React.useState(false);

  const fetchDocuments = React.useCallback(async () => {
    if (!db) return;
    setLoading(true);
    try {
        const q = query(collectionGroup(db, 'documents'), where('status', '==', 'uploaded'));
        const snapshot = await getDocs(q);

        const docsData: Document[] = [];
        await Promise.all(snapshot.docs.map(async (docSnap) => {
            const data = docSnap.data();
            const userRef = docSnap.ref.parent.parent; 
            if (userRef) {
                const userSnap = await getDoc(userRef);
                const userName = userSnap.exists() ? userSnap.data().nombreCompleto : 'Usuario Desconocido';
                docsData.push({
                    id: docSnap.id,
                    userId: userRef.id,
                    userName,
                    ...data,
                } as Document);
            }
        }));
        setDocuments(docsData);
    } catch (error) {
        console.error("Error fetching documents:", error);
    } finally {
        setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);
  
  const handleUpdateStatus = async (status: 'approved' | 'rejected') => {
      if (!selectedDoc) return;
      setActionLoading(true);

      const docRef = doc(db, 'users', selectedDoc.userId, 'documents', selectedDoc.id);
      await updateDoc(docRef, { status: status });
      
      setActionLoading(false);
      setSelectedDoc(null);
      setIsRejecting(false);
      // Refresh the list after an action
      fetchDocuments();
  }

  const filteredDocuments = documents.filter(doc =>
    doc.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.userId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 space-y-4 md:space-y-8 bg-background">
      <Card>
        <CardHeader>
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle>Documentos Pendientes de Revisión</CardTitle>
                    <CardDescription>
                        Aprobá o rechazá los documentos subidos por los conductores para completar su proceso de validación.
                    </CardDescription>
                </div>
                <Button variant="outline" onClick={fetchDocuments} disabled={loading}>
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    <span className="ml-2 hidden md:inline">Actualizar</span>
                </Button>
            </div>
          <div className="relative pt-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 text-muted-foreground -translate-y-1/2" />
            <Input
              placeholder="Buscar por conductor, ID o tipo de documento..."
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
                <TableHead>Documento</TableHead>
                <TableHead className="hidden md:table-cell">Fecha de Subida</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                  </TableCell>
                </TableRow>
              ) : filteredDocuments.length > 0 ? (
                filteredDocuments.map((docItem) => (
                  <TableRow key={`${docItem.userId}-${docItem.id}`}>
                    <TableCell>
                      <div className="font-medium">{docItem.userName}</div>
                      <div className="text-sm text-muted-foreground break-all">ID: {docItem.userId}</div>
                    </TableCell>
                    <TableCell>
                       <Badge variant="secondary">{docItem.type.replace(/_/g, ' ').toUpperCase()}</Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                       {new Date(docItem.uploadedAt.seconds * 1000).toLocaleString('es-AR')}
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
                          <DropdownMenuItem onClick={() => window.open(docItem.fileUrl, '_blank')}>
                            <Eye className="mr-2 h-4 w-4" /> Ver Documento
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setSelectedDoc(docItem); handleUpdateStatus('approved'); }}>
                            <Check className="mr-2 h-4 w-4 text-green-500"/> Aprobar
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => { setSelectedDoc(docItem); setIsRejecting(true); }}>
                            <X className="mr-2 h-4 w-4"/> Rechazar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    No hay documentos pendientes de revisión.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {/* Reject Confirmation Dialog */}
      <AlertDialog open={isRejecting} onOpenChange={setIsRejecting}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>¿Estás seguro de que querés rechazar este documento?</AlertDialogTitle>
                <AlertDialogDescription>
                    Esta acción es irreversible. El conductor deberá subir el documento nuevamente.
                    {/* TODO: Add input for rejection reason */}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setSelectedDoc(null)} disabled={actionLoading}>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleUpdateStatus('rejected')} className="bg-destructive hover:bg-destructive/90" disabled={actionLoading}>
                    {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Sí, rechazar'}
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
