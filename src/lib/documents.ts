'use client';

import { getStorage, ref, uploadString, getDownloadURL } from 'firebase/storage';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase/config';

/**
 * Uploads a document image for a driver and creates or updates a corresponding Firestore entry.
 *
 * @param {string} driverId - The UID of the driver.
 * @param {string} docType - The type of the document (e.g., 'dni', 'licencia').
 * @param {string} dataUrl - The base64 data URL of the image to upload.
 * @returns {Promise<void>}
 */
export async function uploadDocument(driverId: string, docType: string, dataUrl: string): Promise<void> {
  if (!driverId || !docType || !dataUrl) {
    throw new Error('Faltan parámetros para subir el documento.');
  }

  const storage = getStorage();
  const storagePath = `driver_documents/${driverId}/${docType}-${Date.now()}`;
  const storageRef = ref(storage, storagePath);

  try {
    // 1. Subir la imagen a Firebase Storage
    console.log(`Subiendo a Storage: ${storagePath}`);
    const snapshot = await uploadString(storageRef, dataUrl, 'data_url');
    const downloadURL = await getDownloadURL(snapshot.ref);

    // 2. Crear o actualizar el registro en Firestore usando setDoc con merge
    const docRef = doc(db, `users/${driverId}/documents`, docType);
    console.log(`Escribiendo en Firestore: users/${driverId}/documents/${docType}`);

    await setDoc(docRef, {
      fileUrl: downloadURL,
      status: 'uploaded', // Estado inicial estandarizado tras la subida
      uploadedAt: serverTimestamp(),
      type: docType,
    }, { merge: true }); // ✅ Clave: crea si no existe, actualiza si existe

  } catch (error: any) {
    console.error("🔥 ERROR AL SUBIR DOCUMENTO. Código:", error.code, "Mensaje:", error.message);
    // Re-lanza el error para que el frontend pueda manejarlo
    throw error;
  }
}
