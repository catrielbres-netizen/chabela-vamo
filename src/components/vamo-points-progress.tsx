'use client';

import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Star } from "lucide-react";

interface Props {
  points: number;
}

const POINTS_PER_BONUS = 15;

export default function VamoPointsProgress({ points }: Props) {
  const progressPoints = points % POINTS_PER_BONUS;
  const progress = (progressPoints / POINTS_PER_BONUS) * 100;
  const bonuses = Math.floor(points / POINTS_PER_BONUS);
  const discountAvailable = bonuses * 5;

  return (
    <Card className="bg-card mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg font-headline">
          <Star className="w-5 h-5 text-yellow-400" />
          Mis Vamo Puntos
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between items-baseline">
            <span className="text-sm text-muted-foreground">Puntos actuales</span>
            <strong className="text-2xl font-bold">{points}</strong>
        </div>

        <Progress value={progress} />

        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{progressPoints} / {POINTS_PER_BONUS} para el próximo bono</span>
          <span className="font-semibold">{Math.round(progress)}%</span>
        </div>

        {discountAvailable > 0 && (
          <div className="text-center pt-2">
            <p className="text-sm font-semibold text-green-400">
              🎉 Tenés un {discountAvailable}% de descuento disponible
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
