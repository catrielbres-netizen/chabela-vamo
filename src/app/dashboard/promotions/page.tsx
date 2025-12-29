
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TicketPercent } from "lucide-react";

const availablePromos = [
  {
    id: 1,
    title: "20% OFF en tus próximos 3 viajes",
    description: "Válido hasta el 31 de ago, 2024. Descuento máx. $500 por viaje.",
  },
  {
    id: 2,
    title: "$1000 de crédito en VamO",
    description: "El crédito ya fue aplicado a tu cuenta.",
  },
];

export default function PromotionsPage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-background">
      <div className="flex items-center justify-between space-y-2 mb-6">
        <h2 className="text-3xl font-bold tracking-tight font-headline">Promociones</h2>
      </div>

      <Card className="bg-card">
        <CardHeader>
          <CardTitle>Agregar Código Promocional</CardTitle>
          <CardDescription>
            Ingresá un código para aplicarlo a tu cuenta.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex w-full max-w-md items-center space-x-2">
            <Input type="text" placeholder="Código Promocional" />
            <Button type="submit" className="font-bold">Aplicar</Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4 pt-6">
        <h3 className="text-xl font-bold tracking-tight font-headline">Promociones Disponibles</h3>
        {availablePromos.map((promo) => (
          <Card key={promo.id} className="bg-card">
            <CardHeader className="flex flex-row items-start gap-4 space-y-0">
                <div className="p-3 bg-primary/10 rounded-lg">
                    <TicketPercent className="w-6 h-6 text-primary" />
                </div>
              <div className="grid gap-1">
                <CardTitle className="text-lg">{promo.title}</CardTitle>
                <CardDescription>{promo.description}</CardDescription>
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
