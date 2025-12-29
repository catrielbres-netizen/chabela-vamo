
'use client';

import { useEffect, useState } from "react";
import {
  Card,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useUser } from "@/firebase";
import { collection, query, where, orderBy, onSnapshot, Timestamp } from "firebase/firestore";
import { db } from "@/firebase/config";
import { Loader2, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import VamoPointsProgress from "@/components/vamo-points-progress";
import Link from "next/link";

interface Ride {
  id: string;
  origin: string;
  destination: string;
  farePaid: number;
  discountAmount: number;
  vamoPointsEarned: number;
  completedAt: Timestamp;
  serviceType: string;
}

export default function HistoryPage() {
  const { user, loading: userLoading } = useUser();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const q = query(
      collection(db, "rides"),
      where("passengerId", "==", user.uid),
      where("status", "==", "finished"),
      orderBy("completedAt", "desc"),
      limit(20)
    );

    const unsub = onSnapshot(q, (snap) => {
      const data: Ride[] = snap.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Ride[];

      setRides(data);
      setLoading(false);
    }, (error) => {
        console.error("Error fetching ride history: ", error);
        setLoading(false);
    });

    return () => unsub();
  }, [user]);
  
  if (loading || userLoading) {
    return (
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-background">
        <h2 className="text-3xl font-bold font-headline mb-6">Historial de Viajes</h2>
        <div className="flex justify-center items-center h-40">
          <Loader2 className="animate-spin w-8 h-8 text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 bg-background">
      
      {user && <VamoPointsProgress points={user.vamoPoints || 0} />}

      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight font-headline">Historial de Viajes</h2>
      </div>

      {rides.length === 0 && !loading && (
        <div className="text-center py-10 border-2 border-dashed rounded-lg">
            <p className="text-muted-foreground">Todavía no realizaste ningún viaje.</p>
            <Button variant="link" asChild className="mt-2">
              <Link href="/dashboard">¡Pedí tu primer viaje!</Link>
            </Button>
        </div>
      )}

      <div className="space-y-4">
        {rides.map((ride) => (
          <Card key={ride.id} className="bg-card">
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {ride.completedAt?.toDate().toLocaleDateString("es-AR", { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                <p className="text-sm text-muted-foreground truncate max-w-xs md:max-w-md">
                  {ride.origin} → {ride.destination}
                </p>
                 <Badge variant="outline" className="capitalize mt-1">{ride.serviceType}</Badge>
              </div>

              <div className="text-right">
                <p className="font-bold text-lg">
                  ${ride.farePaid.toFixed(2)}
                </p>
                {ride.discountAmount > 0 && (
                  <Badge variant="secondary" className="text-xs bg-green-500/20 text-green-400 border-green-500/30">
                    Ahorraste ${ride.discountAmount.toFixed(2)}
                  </Badge>
                )}
                 {ride.vamoPointsEarned > 0 && (
                  <div className="flex items-center justify-end gap-1 text-xs text-yellow-400 mt-1 font-semibold">
                      <Star className="w-3 h-3 fill-current" />
                      +{ride.vamoPointsEarned} Puntos
                  </div>
                )}
              </div>
            </CardHeader>

            <CardFooter className="flex justify-end gap-2">
              <Button variant="ghost">Ayuda</Button>
              <Button variant="secondary">Ver Detalles</Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
