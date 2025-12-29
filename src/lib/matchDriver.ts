import { collection, query, where, getDocs, DocumentData, Timestamp } from "firebase/firestore";
import { db } from "@/firebase/config"; // Usar la instancia singleton

type ServiceType = 'premium' | 'privado' | 'express';

/**
 * Finds an available, approved driver for a specific service type, excluding specified drivers.
 * @param serviceType The service requested by the passenger.
 * @param excludedDriverIds An array of driver UIDs to exclude from the search.
 * @returns A driver document data with its ID, or null if none is found.
 */
export async function findAvailableDriver(
    serviceType: ServiceType,
    excludedDriverIds: string[] = []
): Promise<(DocumentData & { id: string }) | null> {
    console.log(`Buscando conductor para servicio: ${serviceType}, excluyendo:`, excludedDriverIds);

    const usersRef = collection(db, "users");
    const q = query(
        usersRef,
        where("role", "==", "driver"),
        where("isOnline", "==", true)
    );

    const querySnapshot = await getDocs(q);

    console.log(`Encontrados ${querySnapshot.docs.length} conductores online.`);

    const availableDrivers = querySnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(driver => {
            let reason = "";
            // Condición 1: No está en la lista de excluidos
            const notExcluded = !excludedDriverIds.includes(driver.id);
            if (!notExcluded) reason = "Excluido previamente.";

            // Condición 2: Ofrece el servicio. Si `services` no existe, se asume que ofrece todos.
            const offersService = driver.services ? driver.services.includes(serviceType) : true;
            if (!offersService) reason = `No ofrece el servicio ${serviceType}.`;

            // Condición 3: Está en un estado válido. Si `driverStatus` no existe, se asume `active`.
            const status = driver.driverStatus || 'active'; 
            const isActive = status === 'active';
            const isPendingWithTime = status === 'pending_docs' && driver.docsDeadline && driver.docsDeadline.toDate() > new Date();
            const isValidStatus = isActive || isPendingWithTime;
            if (!isValidStatus) reason = `Estado no válido: ${status}.`;

            const isAvailable = notExcluded && offersService && isValidStatus;
            
            if (isAvailable) {
                console.log(`[Candidato Válido ✅] ID: ${driver.id}. Motivo: Cumple todos los criterios.`);
            } else {
                console.log(`[Candidato Descartado ❌] ID: ${driver.id}. Motivo: ${reason}`);
            }

            return isAvailable;
        });

    // Opcional: ordenar por algún criterio, como último viaje o aleatorio
    // Por ahora, solo tomamos el primero que cumpla.
    const availableDriverDoc = availableDrivers[0];

    if (availableDriverDoc) {
        console.log(`✅ Conductor disponible seleccionado: ${availableDriverDoc.id}`);
        return availableDriverDoc as DocumentData & { id: string };
    } else {
        console.log("❌ No hay conductores disponibles que cumplan todos los criterios.");
        return null;
    }
}
