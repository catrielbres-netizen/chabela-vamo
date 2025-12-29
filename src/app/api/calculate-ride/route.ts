
import { NextResponse } from "next/server"

const TARIFFS = {
    DAY: {
        baseFare: 1483,      // Bajada de bandera
        pricePerKm: 1483 / 10,     // $148.3 por km
        pricePerMin: 220,     // Espera por minuto
    },
    NIGHT: {
        baseFare: 1652,
        pricePerKm: 1890 / 10,  // $189 cada 100m es 1890/km, aqui hacemos 189/100m. 1890/km -> 189/100m 
        pricePerMin: 277,
    }
};

const SERVICE_MODIFIERS = {
    premium: 1.0,
    privado: 0.90, // 10% más barato
    express: 0.75, // 25% más barato
};

type ServiceType = keyof typeof SERVICE_MODIFIERS;

/**
 * Determina si es horario nocturno (22:00 a 06:00).
 * La hora se basa en la del servidor.
 */
function isNightTime(): boolean {
    const now = new Date();
    // Argentina's timezone is UTC-3
    const nowARG = new Date(now.toLocaleString("en-US", { timeZone: "America/Argentina/Buenos_Aires" }));
    const hour = nowARG.getHours();
    return hour >= 22 || hour < 6;
}

export async function POST(req: Request) {
  const { origin, destination, distanceMeters, durationMinutes } = await req.json();

  if (!origin || !destination) {
    return NextResponse.json({ error: "Missing origin or destination" }, { status: 400 })
  }
  
  if (!distanceMeters || !durationMinutes) {
    return NextResponse.json({ error: "Missing distance or duration" }, { status: 400 })
  }

  try {
    const currentTariff = isNightTime() ? TARIFFS.NIGHT : TARIFFS.DAY;
    
    const distanceKm = distanceMeters / 1000;
    
    // El precio de la distancia se basa en el precio por KM.
    const distancePrice = distanceKm * currentTariff.pricePerKm;
    const durationPrice = durationMinutes * currentTariff.pricePerMin;

    const basePremiumPrice = currentTariff.baseFare + distancePrice + durationPrice;

    const calculatePrice = (serviceType: ServiceType) => {
        const modifier = SERVICE_MODIFIERS[serviceType];
        const total = basePremiumPrice * modifier;
        return Math.round(total);
    };

    const estimates = {
        premium: calculatePrice('premium'),
        privado: calculatePrice('privado'),
        express: calculatePrice('express'),
    };
    
    // We only return the estimates, as distance/duration text is now handled client-side.
    return NextResponse.json({
        distanceMeters,
        durationMinutes,
        estimates,
    })

  } catch (error) {
    console.error("Error in ride calculation logic:", error);
    return NextResponse.json({ error: "Internal server error during price calculation" }, { status: 500 });
  }
}
