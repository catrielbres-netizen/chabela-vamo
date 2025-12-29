
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUser, useDb } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { getStorage, ref, uploadString, getDownloadURL } from 'firebase/storage';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Form, FormField, FormItem, FormLabel, FormMessage, FormControl } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Star } from 'lucide-react';
import ImageUploader from '@/components/image-uploader';
import { Badge } from '@/components/ui/badge';

const profileSchema = z.object({
  nombreCompleto: z.string().min(3, 'El nombre es demasiado corto'),
  telefono: z.string().optional(),
  marca: z.string().min(2, "Ingresá la marca"),
  modelo: z.string().min(2, "Ingresá el modelo"),
  anio: z.coerce.number().min(2010, "El modelo debe ser 2010 o posterior"),
  patente: z.string().min(6, "La patente no es válida"),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function DriverProfilePage() {
  const { user, loading: userLoading } = useUser();
  const db = useDb();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [showImageUploader, setShowImageUploader] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      nombreCompleto: '',
      telefono: '',
      marca: '',
      modelo: '',
      anio: new Date().getFullYear(),
      patente: '',
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        nombreCompleto: user.nombreCompleto || '',
        telefono: user.telefono || '',
        marca: user.vehiculo?.marca || '',
        modelo: user.vehiculo?.modelo || '',
        anio: user.vehiculo?.anio || new Date().getFullYear(),
        patente: user.vehiculo?.patente || '',
      });
    }
  }, [user, form]);
  
  const handlePhotoUpload = async (dataUrl: string) => {
    if (!user || !db) return;
    setIsSaving(true);
    try {
      const storage = getStorage();
      const storageRef = ref(storage, `profilePictures/${user.uid}`);
      const snapshot = await uploadString(storageRef, dataUrl, 'data_url');
      const downloadURL = await getDownloadURL(snapshot.ref);

      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, { photoURL: downloadURL });

      toast({ title: 'Foto de perfil actualizada.' });
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'Error al subir la foto',
        description: 'No se pudo actualizar tu foto. Por favor, intentá de nuevo.',
      });
      console.error("Error uploading photo: ", error);
    } finally {
      setIsSaving(false);
      setShowImageUploader(false);
    }
  };

  const onSubmit = async (data: ProfileFormValues) => {
    if (!user || !db) return;
    setIsSaving(true);
    try {
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, {
        nombreCompleto: data.nombreCompleto,
        vehiculo: {
            marca: data.marca,
            modelo: data.modelo,
            anio: data.anio,
            patente: data.patente,
        }
      });
      toast({
        title: 'Perfil actualizado',
        description: 'Tu información ha sido guardada correctamente.',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error al guardar',
        description: 'No se pudo actualizar tu perfil. Por favor, intentá de nuevo.',
      });
      console.error("Error updating profile: ", error);
    } finally {
      setIsSaving(false);
    }
  };

  const getInitials = () => {
    if (user?.nombreCompleto) {
        const names = user.nombreCompleto.split(' ');
        return names.map(n => n[0]).join('').substring(0, 2).toUpperCase();
    }
    return user?.email?.substring(0, 2).toUpperCase() || 'C';
  }
  
  const getStatusBadge = () => {
      if (!user?.driverStatus) return null;
      switch (user.driverStatus) {
          case 'active':
              return <Badge className="text-base font-bold bg-green-500/20 text-green-400 border-green-500/30">ACTIVO</Badge>
          case 'pending_docs':
              return <Badge variant="secondary" className="text-base font-bold bg-yellow-500/20 text-yellow-400 border-yellow-500/30">PENDIENTE</Badge>
          case 'suspended':
              return <Badge variant="destructive" className="text-base font-bold">SUSPENDIDO</Badge>
          default:
              return <Badge variant="outline">{user.driverStatus}</Badge>
      }
  }
  
  if (userLoading) {
      return (
          <div className="flex h-full w-full items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Cargando perfil...</span>
          </div>
      );
  }

  if (showImageUploader) {
      return (
          <Card>
              <CardHeader>
                  <CardTitle>Actualizar Foto de Perfil</CardTitle>
              </CardHeader>
              <CardContent>
                  <ImageUploader onImageUpload={handlePhotoUpload} />
                  <Button variant="outline" className="w-full mt-2" onClick={() => setShowImageUploader(false)} disabled={isSaving}>
                      {isSaving ? <Loader2 className="animate-spin" /> : 'Cancelar'}
                  </Button>
              </CardContent>
          </Card>
      )
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-background">
      <div className="flex items-center justify-between space-y-2 mb-6">
        <h2 className="text-3xl font-bold tracking-tight font-headline">Mi Perfil de Conductor</h2>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-3">
                <div className="md:col-span-2 space-y-6">
                    <Card className="bg-card">
                        <CardHeader>
                            <CardTitle>Información Personal</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="flex items-center space-x-4">
                                <Avatar className="h-20 w-20 cursor-pointer" onClick={() => setShowImageUploader(true)}>
                                    <AvatarImage src={user?.photoURL || undefined} alt="Avatar de conductor" />
                                    <AvatarFallback className="font-bold text-xl">{getInitials()}</AvatarFallback>
                                </Avatar>
                                <Button variant="outline" type="button" onClick={() => setShowImageUploader(true)} disabled={isSaving}>Cambiar Foto</Button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="nombreCompleto"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Nombre Completo</FormLabel>
                                            <FormControl><Input {...field} disabled={isSaving} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="telefono"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Número de Teléfono</FormLabel>
                                            <FormControl><Input type="tel" {...field} disabled /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-card">
                        <CardHeader>
                            <CardTitle>Información del Vehículo</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField control={form.control} name="marca" render={({ field }) => (<FormItem><FormLabel>Marca</FormLabel><FormControl><Input {...field} disabled={isSaving} /></FormControl><FormMessage /></FormItem>)} />
                                <FormField control={form.control} name="modelo" render={({ field }) => (<FormItem><FormLabel>Modelo</FormLabel><FormControl><Input {...field} disabled={isSaving} /></FormControl><FormMessage /></FormItem>)} />
                                <FormField control={form.control} name="anio" render={({ field }) => (<FormItem><FormLabel>Año</FormLabel><FormControl><Input type="number" {...field} disabled={isSaving} /></FormControl><FormMessage /></FormItem>)} />
                                <FormField control={form.control} name="patente" render={({ field }) => (<FormItem><FormLabel>Patente</FormLabel><FormControl><Input {...field} disabled={isSaving} /></FormControl><FormMessage /></FormItem>)} />
                            </div>
                        </CardContent>
                    </Card>
                </div>
                
                <div className="space-y-6">
                    <Card className="bg-card text-center">
                        <CardHeader>
                            <CardTitle className="font-headline">Tu Estado</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {getStatusBadge()}
                            <CardDescription className="mt-2 text-xs">
                                {user?.driverStatus === 'pending_docs' && 'Necesitás subir tu documentación.'}
                                {user?.driverStatus === 'active' && 'Tu cuenta está activa y lista para recibir viajes.'}
                                {user?.driverStatus === 'suspended' && 'Tu cuenta ha sido suspendida.'}
                            </CardDescription>
                        </CardContent>
                    </Card>
                    <Card className="bg-card text-center">
                        <CardHeader>
                            <CardTitle className="font-headline">Tu Calificación</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center justify-center gap-2">
                                <p className="text-4xl font-bold">{user?.rating || 'N/A'}</p>
                                <Star className="w-8 h-8 fill-primary text-primary" />
                            </div>
                            <CardDescription className="mt-2 text-xs">Basado en tus últimos viajes.</CardDescription>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
                <Button variant="ghost" type="button" onClick={() => form.reset()} disabled={isSaving || !form.formState.isDirty}>Descartar</Button>
                <Button type="submit" className="font-bold" disabled={isSaving || !form.formState.isDirty}>
                    {isSaving ? <Loader2 className="animate-spin" /> : 'Guardar Cambios'}
                </Button>
            </div>
        </form>
      </Form>
    </div>
  );
}
