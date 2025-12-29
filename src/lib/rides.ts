
import { addDoc, collection, serverTimestamp, getDoc, updateDoc, doc, Timestamp, arrayUnion, writeBatch } from "firebase/firestore";
import { findAvailableDriver } from "./matchDriver";
import { db } from "@/firebase/config"; // Usar la instancia singleton

type ServiceType = 'premium' | 'privado' | 'express';

type CreateRideInput = {
  passengerId: string;
  origin: string;
  destination: string;
  serviceType: ServiceType;
  priceEstimated: number;
  distanceMeters: number;
  durationMinutes: number;
  appliedBonuses: number;
  appliedDiscountPercent: number;
};

const OFFER_TIMEOUT_SECONDS = 30;
const SERVICE_HIERARCHY: ServiceType[] = ['premium', 'privado', 'express'];

async function findAndOfferNextDriver(rideId: string, requestedService: ServiceType, excludedDriverIds: string[] = []) {
    
    const serviceIndex = SERVICE_HIERARCHY.indexOf(requestedService);
    const servicesToTry = SERVICE_HIERARCHY.slice(serviceIndex);

    for (const service of servicesToTry) {
        const driver = await findAvailableDriver(service, excludedDriverIds);

        if (driver) {
            console.log(`Siguiente conductor encontrado: ${driver.id}. Creando oferta para viaje ${rideId}`);
            const rideRef = doc(db, 'rides', rideId);
            
            // No actualizamos el driverRef aquí, solo el rideRef.
            // El activeRideId se asigna solo en la oferta o aceptación.

            await updateDoc(rideRef, {
                driverId: driver.id,
                status: 'offered',
                serviceType: service,
                offerExpiresAt: Timestamp.fromMillis(Date.now() + OFFER_TIMEOUT_SECONDS * 1000),
                rejectedDrivers: arrayUnion(driver.id), 
                updatedAt: serverTimestamp()
            });

            console.log(`Oferta creada para el conductor ${driver.id} en el viaje ${rideId}`);
            return true;
        }
    }

    console.log(`No hay más conductores disponibles para el viaje ${rideId} en ningún servicio compatible.`);
    return false;
}

export async function createRide(data: CreateRideInput) {
  const { passengerId } = data;
  let rideRef;

  try {
    rideRef = await addDoc(collection(db, "rides"), {
      ...data,
      driverId: null,
      status: "searching",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      accumulatedWaitCost: 0,
      pausedAt: null,
      rejectedDrivers: [],
      offerExpiresAt: null,
    });
    
    await updateDoc(doc(db, "users", passengerId), {
        activeRideId: rideRef.id,
    });

    const wasOffered = await findAndOfferNextDriver(rideRef.id, data.serviceType);
    
    if (!wasOffered) {
        await updateDoc(rideRef, { status: 'cancelled', cancelledBy: 'system', updatedAt: serverTimestamp() });
        await updateDoc(doc(db, "users", passengerId), { activeRideId: null });
        throw new Error("No se encontraron conductores disponibles en este momento.");
    }

    return rideRef;

  } catch (error) {
    console.error("🔥 ERROR DEFINITIVO EN createRide:", error);
    if (rideRef) {
        await updateDoc(rideRef, { status: 'cancelled', cancelledBy: 'system' });
        await updateDoc(doc(db, "users", passengerId), { activeRideId: null });
    }
    throw error;
  }
}

export async function respondToRideOffer(rideId: string, driverId: string, response: 'accepted' | 'rejected') {
    const rideRef = doc(db, 'rides', rideId);
    const driverRef = doc(db, 'users', driverId);
    
    const rideSnap = await getDoc(rideRef);
    if (!rideSnap.exists()) {
        console.error(`Viaje ${rideId} no encontrado al responder.`);
        await updateDoc(driverRef, { activeRideId: null });
        return;
    }
    const rideData = rideSnap.data();

    // Prevent acting on expired or mismatched offers
    if (rideData.status !== 'offered' || rideData.driverId !== driverId) {
        console.warn(`El conductor ${driverId} intentó responder a un viaje (${rideId}) que no estaba en estado 'offered' para él.`);
        // Don't clear activeRideId yet, as the driver might have another valid offer.
        return;
    }

    if (rideData.offerExpiresAt && rideData.offerExpiresAt.toMillis() < Date.now()) {
        console.log(`La oferta para el viaje ${rideId} ha expirado. Limpiando.`);
        return handleExpiredOffer(rideData, rideId, driverId);
    }
    
    const batch = writeBatch(db);

    if (response === 'accepted') {
        console.log(`Conductor ${driverId} aceptó el viaje ${rideId}`);
        
        // CRITICAL FIX: Set activeRideId on the driver who accepted.
        batch.update(driverRef, { activeRideId: rideId });

        batch.update(rideRef, {
            status: 'accepted',
            updatedAt: serverTimestamp()
        });
        
    } else { // REJECTED
        console.log(`Conductor ${driverId} rechazó el viaje ${rideId}`);
        // This driver is free, clear their activeRideId if it was this one.
        // We can just set it to null. If they have another offer, it will be overwritten.
        batch.update(driverRef, { activeRideId: null });

        batch.update(rideRef, { status: 'searching', driverId: null });

        // As an async operation after the batch, try to find another driver.
        findAndOfferNextDriver(rideId, rideData.serviceType, rideData.rejectedDrivers)
          .then(wasReOffered => {
              if (!wasReOffered) {
                  updateDoc(rideRef, { status: 'cancelled', cancelledBy: 'system' });
              }
          });
    }
    
    await batch.commit();
}


async function handleExpiredOffer(rideData: any, rideId: string, driverId: string) {
    const rideRef = doc(db, 'rides', rideId);
    
    console.log(`Timeout: El conductor ${driverId} no respondió a tiempo.`);
    
    // We only need to update the ride to 'searching' again.
    // The driver's activeRideId will be overwritten by a new offer or cleared if they go offline.
    await updateDoc(rideRef, { status: 'searching', driverId: null });

    const wasReOffered = await findAndOfferNextDriver(rideId, rideData.serviceType, rideData.rejectedDrivers);
    if (!wasReOffered) {
        await updateDoc(rideRef, { status: 'cancelled', cancelledBy: 'system' });
    }
}
