import { doc, getDoc, serverTimestamp, setDoc, Timestamp } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "@/firebase/config";
import { AppRole } from "@/firebase";

/**
 * Creates a user document in Firestore immediately after registration.
 * This ensures a user always has a corresponding profile document with a role.
 * @param uid The Firebase Auth UID of the new user.
 * @param email The user's email.
 * @param phoneNumber The user's phone number.
 * @param role The role to assign to the user ('passenger' or 'driver').
 * @param extraData Additional data to include in the document.
 */
export async function createUserDoc(uid: string, email: string | null, phoneNumber: string, role: AppRole, extraData: Record<string, any> = {}) {
  const userRef = doc(db, "users", uid);

  if ((await getDoc(userRef)).exists()) {
    console.warn(`User document for ${uid} already exists. Skipping creation.`);
    return;
  }

  const deadline = new Date();
  deadline.setDate(deadline.getDate() + 7);

  const userData = {
    uid,
    email,
    telefono: phoneNumber,
    role,
    creadoEn: serverTimestamp(),
    profileCompleted: false,
    isOnline: false,
    services: [],
    vamoPoints: role === 'passenger' ? 0 : undefined, // Points only for passengers
    discountBalance: role === 'passenger' ? 5 : undefined, // Welcome bonus for passengers
    welcomeBonusUsed: role === 'passenger' ? false : undefined,
    referralCode: `VAMO-${uid.slice(0, 6).toUpperCase()}`,
    referredBy: null,
    driverStatus: role === 'driver' ? 'pending_docs' : null,
    docsDeadline: role === 'driver' ? Timestamp.fromDate(deadline) : null,
    docsFlow: role === 'driver' ? { current: 'dni_frente', lastUpdated: serverTimestamp() } : null,
    ...extraData,
  };

  // Remove null/undefined values to keep Firestore document clean
  Object.keys(userData).forEach(key => {
    if (userData[key as keyof typeof userData] === null || userData[key as keyof typeof userData] === undefined) {
      delete userData[key as keyof typeof userData];
    }
  });

  await setDoc(userRef, userData);
}
