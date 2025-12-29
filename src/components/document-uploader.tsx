'use client';

import { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { UploadCloud, CheckCircle, AlertCircle, Clock, Loader2, FileCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import ImageUploader from './image-uploader';
import { uploadDocument } from '@/lib/documents';
import { useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Timestamp } from 'firebase/firestore';

export type DocStatus = 'missing' | 'uploaded' | 'approved' | 'rejected';

export interface DocumentInfo {
  id: 'dni' | 'licencia' | 'cedula' | 'seguro';
  label: string;
}

export interface DocumentData {
  id: string;
  status: DocStatus;
  fileUrl: string;
  uploadedAt: Timestamp;
}

export const REQUIRED_DOCS: DocumentInfo[] = [
  { id: 'dni', label: 'DNI (frente y dorso)' },
  { id: 'licencia', label: 'Licencia de conducir' },
  { id: 'cedula', label: 'Cédula del vehículo' },
  { id: 'seguro', label: 'Póliza de seguro vigente' },
];

function getStatusInfo(status: DocStatus) {
  switch (status) {
    case 'uploaded':
      return { icon: <Clock className="text-yellow-500" />, text: 'Pendiente de revisión', badgeVariant: 'secondary' as const };
    case 'approved':
      return { icon: <CheckCircle className="text-green-500" />, text: 'Aprobado', badgeVariant: 'secondary' as const };
    case 'rejected':
      return { icon: <AlertCircle className="text-red-500" />, text: 'Rechazado', badgeVariant: 'destructive' as const };
    default: // missing
      return { icon: <UploadCloud className="text-muted-foreground" />, text: 'No subido', badgeVariant: 'outline' as const };
  }
}

export default function DocumentUploader({ docInfo, docData }: { docInfo: DocumentInfo; docData: DocumentData | null }) {
  const { user } = useUser();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [image, setImage] = useState<string | null>(null);

  const status = docData?.status || 'missing';
  const statusInfo = getStatusInfo(status);

  const handleImageSelect = (dataUrl: string) => {
    setImage(dataUrl);
  };

  const handleUpload = async () => {
    if (!image || !user) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Seleccioná una imagen para subir.',
      });
      return;
    }

    setIsUploading(true);
    try {
      await uploadDocument(user.uid, docInfo.id, image);
      toast({
        title: '¡Documento subido!',
        description: `Tu ${docInfo.label} fue subido y está pendiente de revisión.`,
      });
      setIsDialogOpen(false);
      setImage(null);
    } catch (error) {
      console.error("Error uploading document:", error);
      toast({
        variant: 'destructive',
        title: 'Error al subir',
        description: 'No se pudo subir el documento. Intentá de nuevo.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <Card className="bg-muted/50">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {docData?.fileUrl ? (
                <a href={docData.fileUrl} target="_blank" rel="noopener noreferrer">
                    <FileCheck className="w-8 h-8 text-primary" />
                </a>
            ) : (
                <UploadCloud className="w-8 h-8 text-muted-foreground" />
            )}
            <div>
              <p className="font-semibold">{docInfo.label}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <Badge variant={statusInfo.badgeVariant}>{statusInfo.text}</Badge>
              </div>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => setIsDialogOpen(true)} disabled={isUploading}>
            {status === 'missing' ? 'Subir' : 'Reemplazar'}
          </Button>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Subir: {docInfo.label}</DialogTitle>
            <DialogDescription>
              Asegurate de que la imagen sea clara y todos los datos sean legibles.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <ImageUploader onImageUpload={handleImageSelect} />
          </div>
          <div className="flex justify-end gap-2">
             <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isUploading}>
                Cancelar
             </Button>
             <Button onClick={handleUpload} disabled={!image || isUploading}>
                {isUploading ? <Loader2 className="animate-spin" /> : 'Confirmar y Subir'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
