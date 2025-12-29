'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface Props {
  usableBonuses: number;
  selectedBonuses: number;
  onChange: (bonuses: number) => void;
  totalAvailableBonuses: number;
}

export default function DiscountSelector({
  usableBonuses,
  selectedBonuses,
  onChange,
  totalAvailableBonuses
}: Props) {
    if (totalAvailableBonuses === 0) {
        return null;
    }

  return (
    <Card className="bg-muted/50 mt-4">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg flex items-center gap-2">🎁 Usar Descuento</CardTitle>
        <CardDescription>
          Tenés {totalAvailableBonuses} bono{totalAvailableBonuses !== 1 && "s"} del 5% OFF. Podés usar hasta 2 por viaje.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex gap-2">
          {[0, 1, 2].map((value) => {
            if (value > usableBonuses) return null;

            return (
              <Button
                key={value}
                variant={selectedBonuses === value ? "default" : "outline"}
                onClick={() => onChange(value)}
                className="flex-1 font-bold"
              >
                {value === 0 && "No usar"}
                {value === 1 && "Usar 5%"}
                {value === 2 && "Usar 10%"}
              </Button>
            );
          })}
        </div>

        {selectedBonuses > 0 && (
          <p className="text-xs text-center text-green-400 font-semibold pt-2">
            Descuento a aplicar en este viaje: {selectedBonuses * 5}%
          </p>
        )}
      </CardContent>
    </Card>
  );
}
