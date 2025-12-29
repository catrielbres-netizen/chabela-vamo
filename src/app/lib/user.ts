import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "@/firebase/config"; // Usar la instancia singleton

/**
 * Syncs the user data from Firebase Auth to a user document in Firestore.
 * Creates the document with a default 'passenger' role if it doesn't exist.
 * @param user The Firebase Auth user object.
 */
export async function syncUser(user: User) {
  if (!user) return;
  
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    // This is a new user, create their document.
    const { uid, email, displayName, photoURL, phoneNumber } = user;
    try {
      await setDoc(ref, {
        uid,
        email,
        nombreCompleto: displayName,
        photoURL,
        telefono: phoneNumber,
        creadoEn: serverTimestamp(),
        role: "passenger", // Default role for all new users.
        profileCompleted: false, // Default to incomplete.
        // --- REWARDS SYSTEM ---
        vamoPoints: 0,
        discountBalance: 5, // 🎁 Welcome bonus 5%
        welcomeBonusUsed: false,
        referralCode: `VAMO-${uid.slice(0, 6).toUpperCase()}`,
        referredBy: null,
      });
    } catch (error) {
        console.error("Error creating user document:", error);
    }
  }
}
