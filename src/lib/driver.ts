import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "@/firebase/config"; // Usar la instancia singleton

/**
 * Updates the online status of a driver in Firestore.
 * @param driverId The UID of the driver.
 * @param isOnline The new online status.
 */
export async function updateDriverStatus(driverId: string, isOnline: boolean) {
  if (!driverId) return;

  const driverRef = doc(db, "users", driverId);
  try {
    await updateDoc(driverRef, {
      isOnline: isOnline,
      lastOnlineAt: serverTimestamp(),
    });
  } catch (error) {
    console.error(`Error updating driver ${driverId} status to ${isOnline}:`, error);
    throw error;
  }
}
