
type ServiceType = 'premium' | 'privado' | 'express';

type RideEstimate = {
  distanceText: string;
  distanceMeters: number;
  durationText: string;
  durationMinutes: number;
  estimates: {
      premium: number;
      privado: number;
      express: number;
  }
}

export async function calculateRide({
  origin,
  destination,
}: {
  origin: string
  destination: string
}): Promise<RideEstimate> {
  // Mocked API call to avoid Google Maps API key issues for now.
  // We simulate a response with fixed distance and duration.
  const mockedDistanceMeters = 12500; // 12.5 km
  const mockedDurationMinutes = 28; // 28 minutes

  const res = await fetch('/api/calculate-ride', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // We send the mocked data to the backend API to calculate prices
      body: JSON.stringify({ 
        origin, 
        destination,
        distanceMeters: mockedDistanceMeters,
        durationMinutes: mockedDurationMinutes
      }),
  });

  if (!res.ok) {
      const errorBody = await res.text();
      console.error("Error calculating ride:", errorBody);
      throw new Error('Error al calcular el viaje. ' + errorBody);
  }

  // The backend will return a full RideEstimate object with prices
  const result = await res.json();
  
  // We add the text properties that are normally returned by Google.
  return {
    ...result,
    distanceText: `${(mockedDistanceMeters / 1000).toFixed(1)} km`,
    durationText: `${Math.round(mockedDurationMinutes)} min`,
  };
}
