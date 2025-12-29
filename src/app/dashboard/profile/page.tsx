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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Form, FormField, FormItem, FormLabel, FormMessage, FormControl } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Gift, Star, Copy } from 'lucide-react';
import ImageUploader from '@/components/image-uploader';
import VamoPointsProgress from '@/components/vamo-points-progress';

const profileSchema = z.object({
  nombre: z.string().min(2, 'El nombre es demasiado corto'),
  apellido: z.string().min(2, 'El apellido es demasiado corto'),
});

const referralSchema = z.object({
    referralCode: z.string().min(6, 'El código de referido no es válido.'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;
type ReferralFormValues = z.infer<typeof referralSchema>;

function ProfileForm() {
  const { user } = useUser();
  const db = useDb();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [showImageUploader, setShowImageUploader] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      nombre: '',
      apellido: '',
    },
  });

  const referralForm = useForm<ReferralFormValues>({
    resolver: zodResolver(referralSchema),
    defaultValues: {
        referralCode: '',
    }
  });

  useEffect(() => {
    const fullName = user?.nombreCompleto || user?.displayName || '';
    if (fullName) {
      const lastSpaceIndex = fullName.lastIndexOf(' ');
      
      if (lastSpaceIndex === -1) {
        form.reset({
          nombre: fullName,
          apellido: '',
        });
      } else {
        form.reset({
          nombre: fullName.substring(0, lastSpaceIndex),
          apellido: fullName.substring(lastSpaceIndex + 1),
        });
      }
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
        nombreCompleto: `${data.nombre} ${data.apellido}`.trim(),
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
  
   const onReferralSubmit = async (data: ReferralFormValues) => {
    if (!user || !db || user.referredBy) return;
    setIsSaving(true);
    try {
      // NOTE: Here we would typically validate the referral code against a backend function.
      // For now, we'll just optimistically set it on the user document.
      // A Cloud Function would later verify it on the first ride.
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, {
        referredBy: data.referralCode,
      });
      toast({
        title: '¡Código aplicado!',
        description: 'El código de referido fue guardado. El beneficio se aplicará en tu primer viaje.',
      });
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Error al aplicar código',
            description: 'No se pudo guardar el código. Verificá que sea correcto.'
        });
    } finally {
        setIsSaving(false);
    }
  };
  
  const copyReferralCode = () => {
    if (!user?.referralCode) return;
    navigator.clipboard.writeText(user.referralCode);
    toast({ title: "¡Copiado!", description: "Tu código de referido fue copiado al portapapeles." });
  }

  const getInitials = () => {
    if (user?.nombreCompleto) {
        const names = user.nombreCompleto.split(' ');
        return names.map(n => n[0]).join('').substring(0, 2).toUpperCase();
    }
    if (user?.email) {
        return user.email.substring(0, 2).toUpperCase();
    }
    if(user?.phoneNumber) {
        return user.phoneNumber.slice(-2);
    }
    return 'U';
  }
  
  if (showImageUploader) {
      return (
          <Card>
              <CardHeader>
                  <CardTitle>Actualizar Foto de Perfil</CardTitle>
                  <CardDescription>Seleccioná una nueva foto para tu perfil.</CardDescription>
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
    <div className="space-y-6">
        <div className="flex-1 space-y-4 pt-6 bg-background">
          <div className="flex items-center justify-between space-y-2 mb-6">
            <h2 className="text-3xl font-bold tracking-tight font-headline">Mi Perfil</h2>
          </div>
          
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-6">
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                         <Card className="bg-card">
                            <CardHeader>
                            <CardTitle>Información Personal</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-6">
                            <div className="flex items-center space-x-4">
                                <Avatar className="h-20 w-20 cursor-pointer" onClick={() => setShowImageUploader(true)}>
                                    <AvatarImage src={user?.photoURL || undefined} alt="Avatar de usuario" />
                                    <AvatarFallback className="text-xl font-bold">
                                        {getInitials()}
                                    </AvatarFallback>
                                </Avatar>
                                <Button variant="outline" onClick={() => setShowImageUploader(true)} type="button" disabled={isSaving}>Cambiar Foto</Button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField
                                control={form.control}
                                name="nombre"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Nombre</FormLabel>
                                    <FormControl>
                                        <Input {...field} disabled={isSaving} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                                />
                                <FormField
                                control={form.control}
                                name="apellido"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Apellido</FormLabel>
                                    <FormControl>
                                        <Input {...field} disabled={isSaving} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                                />
                                <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input id="email" type="email" value={user?.email || ''} readOnly className="bg-muted cursor-not-allowed" />
                                </div>
                                <div className="space-y-2">
                                <Label htmlFor="phone">Número de Teléfono</Label>
                                <Input id="phone" type="tel" value={user?.phoneNumber || ''} readOnly className="bg-muted cursor-not-allowed" />
                                </div>
                            </div>
                             <div className="flex justify-end gap-2">
                                <Button type="submit" className="font-bold" disabled={isSaving || !form.formState.isDirty}>
                                {isSaving ? <Loader2 className="animate-spin" /> : 'Guardar Cambios'}
                                </Button>
                            </div>
                            </CardContent>
                        </Card>
                    </form>
                 </Form>

                 {!user?.referredBy && (
                     <Form {...referralForm}>
                        <form onSubmit={referralForm.handleSubmit(onReferralSubmit)}>
                             <Card>
                                <CardHeader>
                                    <CardTitle>¿Tenés un código de referido?</CardTitle>
                                    <CardDescription>Ingresalo acá para obtener beneficios en tu primer viaje.</CardDescription>
                                </CardHeader>
                                <CardContent className="flex items-start gap-2">
                                    <FormField
                                        control={referralForm.control}
                                        name="referralCode"
                                        render={({ field }) => (
                                            <FormItem className="flex-1">
                                                <FormControl>
                                                    <Input placeholder="Ej: VAMO-A9F3KQ" {...field} disabled={isSaving} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <Button type="submit" disabled={isSaving || !referralForm.formState.isValid} className="font-bold">
                                        {isSaving ? <Loader2 className="animate-spin" /> : 'Aplicar'}
                                    </Button>
                                </CardContent>
                             </Card>
                        </form>
                     </Form>
                 )}
            </div>

            <div className="space-y-6">
                
                {user && <VamoPointsProgress points={user.vamoPoints || 0} />}

                 <Card className="bg-card">
                    <CardHeader>
                        <CardTitle className="font-headline">Invitá y Ganá</CardTitle>
                        <CardDescription>Compartí tu código y ganá puntos cuando tus amigos viajen.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-muted border">
                            <p className="flex-1 text-center font-mono font-bold text-lg tracking-widest">{user?.referralCode || '...'}</p>
                            <Button size="icon" variant="ghost" onClick={copyReferralCode}>
                                <Copy className="w-5 h-5"/>
                            </Button>
                        </div>
                    </CardContent>
                 </Card>
            </div>
        </div>

        </div>
    </div>
  );
}


export default function ProfilePage() {
    const { user, loading: userLoading } = useUser();

    if (userLoading) {
        return <div className="flex h-full w-full items-center justify-center">Cargando perfil...</div>;
    }

    if (!user) {
        return null;
    }

    return <ProfileForm />;
}
