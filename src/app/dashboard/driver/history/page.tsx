
import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Button } from "@/components/ui/button";

const rideHistory = [
  {
    id: 1,
    date: "2024-07-28",
    from: "Av. Corrientes 123",
    to: "Av. Santa Fe 456",
    earnings: "12.50",
    image: PlaceHolderImages.find((img) => img.id === "ride-history-1"),
  },
  {
    id: 2,
    date: "2024-07-27",
    from: "Av. del Libertador 789",
    to: "Av. Cabildo 101",
    earnings: "15.00",
    image: PlaceHolderImages.find((img) => img.id === "ride-history-2"),
  },
  {
    id: 3,
    date: "2024-07-25",
    from: "Av. Rivadavia 212",
    to: "Av. Callao 333",
    earnings: "10.75",
    image: PlaceHolderImages.find((img) => img.id === "ride-history-3"),
  },
];

export default function DriverHistoryPage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-background">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight font-headline">Historial de Viajes</h2>
      </div>
      <div className="space-y-4">
        {rideHistory.map((ride) => (
          <Card key={ride.id} className="bg-card">
            <CardHeader className="flex flex-row items-center gap-4 space-y-0">
                {ride.image && 
                    <Image
                        src={ride.image.imageUrl}
                        alt="Mapa del viaje"
                        width={120}
                        height={80}
                        className="rounded-md"
                        data-ai-hint={ride.image.imageHint}
                    />
                }
              <div className="grid gap-1 flex-1">
                <p className="text-sm font-medium leading-none">
                  Viaje del {new Date(ride.date).toLocaleDateString("es-AR", { month: 'long', day: 'numeric' })}
                </p>
                <p className="text-sm text-muted-foreground">{ride.from} a {ride.to}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Ganancia</p>
                <p className="font-bold text-lg">${ride.earnings}</p>
              </div>
            </CardHeader>
            <CardFooter className="flex justify-end gap-2 text-sm">
                <Button variant="ghost">Reportar Problema</Button>
                <Button variant="secondary">Detalles</Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
