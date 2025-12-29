
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";

const driverAvatar = PlaceHolderImages.find((img) => img.id === "driver-avatar-1");

export default function DriverProfilePage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-background">
      <div className="flex items-center justify-between space-y-2 mb-6">
        <h2 className="text-3xl font-bold tracking-tight font-headline">Mi Perfil de Conductor</h2>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
            <Card className="bg-card">
                <CardHeader>
                <CardTitle>Información Personal</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                <div className="flex items-center space-x-4">
                    {driverAvatar && (
                    <Avatar className="h-20 w-20">
                        <AvatarImage src={driverAvatar.imageUrl} alt="Avatar de conductor" data-ai-hint={driverAvatar.imageHint}/>
                        <AvatarFallback>AD</AvatarFallback>
                    </Avatar>
                    )}
                    <Button variant="outline">Cambiar Foto</Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                    <Label htmlFor="name">Nombre Completo</Label>
                    <Input id="name" defaultValue="Alejo Diaz" />
                    </div>
                    <div className="space-y-2">
                    <Label htmlFor="phone">Número de Teléfono</Label>
                    <Input id="phone" type="tel" defaultValue="+54 9 11 9876-5432" />
                    </div>
                </div>
                </CardContent>
            </Card>

            <Card className="bg-card">
                <CardHeader>
                <CardTitle>Información del Vehículo</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="car-brand">Marca</Label>
                            <Input id="car-brand" defaultValue="Toyota" />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="car-model">Modelo</Label>
                            <Input id="car-model" defaultValue="Camry" />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="car-year">Año</Label>
                            <Input id="car-year" defaultValue="2022" />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="car-plate">Patente</Label>
                            <Input id="car-plate" defaultValue="ABC-123" />
                        </div>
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
                     <Badge variant="secondary" className="text-base font-bold bg-green-500/20 text-green-400 border-green-500/30">APROBADO</Badge>
                     <CardDescription className="mt-2 text-xs">Tu cuenta está activa y lista para recibir viajes.</CardDescription>
                </CardContent>
             </Card>
             <Card className="bg-card text-center">
                <CardHeader>
                    <CardTitle className="font-headline">Tu Calificación</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center gap-2">
                        <p className="text-4xl font-bold">4.9</p>
                        <Star className="w-8 h-8 fill-primary text-primary" />
                    </div>
                     <CardDescription className="mt-2 text-xs">Basado en tus últimos 100 viajes.</CardDescription>
                </CardContent>
             </Card>
        </div>
      </div>


      <div className="flex justify-end gap-2 mt-6">
        <Button variant="secondary">Descartar Cambios</Button>
        <Button className="font-bold">Guardar Cambios</Button>
      </div>
    </div>
  );
}
