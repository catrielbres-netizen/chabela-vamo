'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUser, useDb } from '@/firebase';
import { doc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from '@/components/ui/badge';


const profileSchema = z.object({
  nombre: z.string().min(2, 'El nombre es demasiado corto'),
  apellido: z.string().min(2, 'El apellido es demasiado corto'),
  email: z.string().email("Ingresá un email válido."),
  marca: z.string().min(2, "Ingresá la marca"),
  modelo: z.string().min(2, "Ingresá el modelo"),
  anio: z.coerce.number().min(2010, "El modelo debe ser 2010 o posterior"),
  patente: z.string().min(6, "La patente no es válida"),
});


type ProfileFormValues = z.infer<typeof profileSchema>;

export default function CompleteDriverProfilePage() {
  const { user, loading: userLoading } = useUser();
  const db = useDb();
  const router = useRouter();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [assignedServices, setAssignedServices] = useState<string[]>([]);
  
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: currentYear - 2010 + 1 }, (_, i) => currentYear - i);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    mode: 'onChange',
    defaultValues: {
      nombre: '',
      apellido: '',
      email: '',
      marca: '',
      modelo: '',
      anio: currentYear,
      patente: '',
    },
  });

  const {
    handleSubmit,
    control,
    watch,
    formState: { isValid },
  } = form;
  
  const watchedYear = watch('anio');

  useEffect(() => {
    if (watchedYear >= 2023) {
      setAssignedServices(['premium', 'privado', 'express']);
    } else if (watchedYear >= 2016) {
      setAssignedServices(['privado', 'express']);
    } else {
      setAssignedServices(['express']);
    }
  }, [watchedYear]);
  
   useEffect(() => {
    if (user) {
      const fullName = user.nombreCompleto || user.displayName || '';
      if (fullName) {
        const lastSpaceIndex = fullName.lastIndexOf(' ');
        if (lastSpaceIndex === -1) {
          form.setValue('nombre', fullName);
        } else {
          form.setValue('nombre', fullName.substring(0, lastSpaceIndex));
          form.setValue('apellido', fullName.substring(lastSpaceIndex + 1));
        }
      }
      if (user.email) {
        form.setValue('email', user.email);
      }
    }
  }, [user, form]);


  const onSubmit = async (data: ProfileFormValues) => {
    if (!user || !db) {
        console.error("NO USER O NO DB");
        return;
    }

    setSaving(true);
    try {
      const userDocRef = doc(db, 'users', user.uid);
      
      await updateDoc(userDocRef, {
        nombreCompleto: `${data.nombre} ${data.apellido}`,
        email: data.email,
        vehiculo: {
            marca: data.marca,
            modelo: data.modelo,
            anio: data.anio,
            patente: data.patente,
        },
        services: assignedServices,
        profileCompleted: true,
        // No se cambia el driverStatus ni el role, ya se hizo en el registro
      });

      toast({
        title: "¡Perfil de conductor completado!",
        description: "Ya estás listo para conectarte y empezar a recibir viajes. Recordá subir tu documentación.",
      });

      router.replace('/driver');

    } catch (error: any) {
      console.error('ERROR UPDATING DOC:', error);
       toast({
        variant: "destructive",
        title: "Error al guardar perfil",
        description: error.message || "No se pudo guardar tu perfil. Intentá de nuevo.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (userLoading) {
      return <div className="flex h-screen w-full items-center justify-center">Cargando...</div>;
  }

  return (
    <div className="flex justify-center items-center h-full -m-6 bg-muted/40">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="font-headline text-2xl">Completá tu Perfil de Conductor</CardTitle>
          <CardDescription>
            Necesitamos información sobre vos y tu vehículo para que puedas empezar a recibir viajes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

              <fieldset className="border p-4 rounded-lg">
                <legend className="text-lg font-semibold px-2">Datos Personales</legend>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <FormField
                    control={control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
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
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                   <FormField
                    control={control}
                    name="email"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl><Input type="email" placeholder="Para recuperar tu cuenta" {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                </div>
              </fieldset>

               <fieldset className="border p-4 rounded-lg">
                <legend className="text-lg font-semibold px-2">Datos del Vehículo</legend>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                   <FormField control={control} name="marca" render={({ field }) => (
                        <FormItem><FormLabel>Marca</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                    <FormField control={control} name="modelo" render={({ field }) => (
                        <FormItem><FormLabel>Modelo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                    <FormField control={control} name="patente" render={({ field }) => (
                        <FormItem><FormLabel>Patente</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                    <FormField control={control} name="anio" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Año</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={String(field.value)}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccioná el año" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}/>
                </div>
              </fieldset>

              <Card className="bg-muted">
                <CardHeader>
                    <CardTitle className="text-md">Servicios Asignados</CardTitle>
                    <CardDescription>Según el año de tu vehículo, estos son los servicios que podrás ofrecer.</CardDescription>
                </CardHeader>
                <CardContent className="flex gap-2">
                    {assignedServices.map(service => (
                        <Badge key={service} variant="secondary" className="text-sm capitalize">{service}</Badge>
                    ))}
                </CardContent>
              </Card>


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
