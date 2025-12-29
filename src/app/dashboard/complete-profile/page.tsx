
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUser, useDb } from '@/firebase';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { getStorage, ref, uploadString, getDownloadURL } from 'firebase/storage';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import ImageUploader from '@/components/image-uploader';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from '@/components/ui/form';

const profileSchema = z.object({
  nombre: z.string().min(2, 'El nombre es demasiado corto'),
  apellido: z.string().min(2, 'El apellido es demasiado corto'),
  photo: z.string().url('Debes subir una foto de perfil').optional(),
  email: z.string().email("Ingresá un email válido."),
});


type ProfileFormValues = z.infer<typeof profileSchema>;

export default function CompleteProfilePage() {
  const { user, loading: userLoading } = useUser();
  const db = useDb();
  const router = useRouter();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    mode: 'onChange',
    defaultValues: {
      nombre: '',
      apellido: '',
      photo: '',
      email: user?.email || '',
    },
  });
  
  const {
    handleSubmit,
    control,
    setValue,
    formState: { isValid },
  } = form;

  useEffect(() => {
    if (user?.email) {
      setValue('email', user.email);
    }
  }, [user, setValue]);


  const handlePhotoUpload = async (dataUrl: string) => {
    setValue('photo', dataUrl, { shouldValidate: true });
  };

  const uploadProfilePicture = async (uid: string, dataUrl: string): Promise<string> => {
    const storage = getStorage();
    const storageRef = ref(storage, `profilePictures/${uid}`);
    try {
      const snapshot = await uploadString(storageRef, dataUrl, 'data_url');
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (error) {
       console.warn("La carga de la foto falló, pero el perfil se creó. El usuario puede reintentar más tarde.", error);
       toast({
        variant: "destructive",
        title: "Error al subir la foto",
        description: "Tu perfil fue guardado, pero no pudimos subir tu foto. Podés intentarlo de nuevo desde 'Editar Perfil'.",
      });
      return '';
    }
  };

  const onSubmit = async (data: ProfileFormValues) => {
    if (!user || !db) {
        console.error("NO USER O NO DB");
        return;
    }

    setSaving(true);
    try {
      
      const userDocRef = doc(db, 'users', user.uid);
      
      await setDoc(userDocRef, {
        nombreCompleto: `${data.nombre} ${data.apellido}`,
        email: data.email,
        telefono: user.phoneNumber,
        profileCompleted: true,
      }, { merge: true });

      if (data.photo) {
        uploadProfilePicture(user.uid, data.photo).then(photoURL => {
          if (photoURL) {
             updateDoc(userDocRef, { photoURL });
          }
        });
      }

      toast({
        title: "Perfil completado!",
        description: "Tu cuenta ha sido creada. Ahora podés viajar.",
      });

      router.replace('/dashboard');

    } catch (error: any) {
      console.error('ERROR SETDOC:', error);
       toast({
        variant: "destructive",
        title: "Error al crear perfil",
        description: error.message || "No se pudo guardar tu perfil. Intentá de nuevo.",
      });
    } finally {
      setSaving(false);
    }
  };
  
  if (userLoading) {
      return (
          <div className="flex h-screen w-full items-center justify-center">
              <Loader2 className="animate-spin h-8 w-8" />
          </div>
      )
  }

  return (
    <div className="flex justify-center items-center h-full -m-6 bg-muted/40">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="font-headline text-2xl">Completá tu Perfil</CardTitle>
          <CardDescription>
            Necesitamos algunos datos más para verificar tu identidad antes de que puedas viajar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={control}
                  name="nombre"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="apellido"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Apellido</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-2">
                <Label>Foto de Perfil</Label>
                <ImageUploader onImageUpload={handlePhotoUpload} />
                {form.formState.errors.photo && <p className="text-sm text-destructive">{form.formState.errors.photo.message}</p>}
              </div>

              <FormField
                control={control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="Para recuperar tu cuenta" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full font-bold" disabled={saving || !isValid}>
                {saving ? <Loader2 className="animate-spin" /> : 'Guardar y Continuar'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
