
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { collection, query, where, getDocs, limit, doc, updateDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/config';

// --- Environment Variables ---
// Renombramos para mayor claridad y consistencia.
const WHATSAPP_VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'token_secreto_para_verificacion';
const WHATSAPP_APP_SECRET = process.env.WHATSAPP_APP_SECRET;
const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;

const DOCUMENT_FLOW = [
  'dni_frente',
  'dni_dorso',
  'licencia',
  'cedula_vehiculo',
  'seguro',
] as const;

type DocumentStep = typeof DOCUMENT_FLOW[number] | null;

/**
 * Handles the webhook verification request from Meta (Facebook).
 * @see https://developers.facebook.com/docs/graph-api/webhooks/getting-started#verification-requests
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === WHATSAPP_VERIFY_TOKEN) {
    console.log('✅ Webhook verificado correctamente');
    return new NextResponse(challenge, { status: 200 });
  }

  console.error('❌ Falló verificación del webhook. El token no coincide.');
  return new NextResponse('Forbidden', { status: 403 });
}


/**
 * Validates that the incoming request is genuinely from Meta.
 * @param req The incoming NextRequest.
 * @param body The raw request body as a string.
 * @returns True if the signature is valid, false otherwise.
 */
function verifySignature(req: NextRequest, body: string): boolean {
  const signature = req.headers.get('x-hub-signature-256');
  if (!signature) {
    console.warn('⚠️ No se encontró la cabecera x-hub-signature-256. La verificación no es posible en desarrollo si no está configurada.');
    // En producción, esto debería ser `false` siempre.
    return process.env.NODE_ENV !== 'production';
  }

  if (!WHATSAPP_APP_SECRET) {
      console.error('❌ Falta la variable de entorno WHATSAPP_APP_SECRET. No se puede verificar la firma.');
      return false;
  }

  const expectedSignature = 'sha256=' + crypto
    .createHmac('sha256', WHATSAPP_APP_SECRET)
    .update(body)
    .digest('hex');

  return signature === expectedSignature;
}

/**
 * Normalizes the complex WhatsApp message payload into a simple, usable object.
 */
function normalizeMessage(message: any) {
  return {
    phone: message.from,
    type: message.type,
    text: message.text?.body || null,
    mediaId: message.image?.id || message.document?.id || null,
  };
}


/**
 * Sends a simple text reply to the user via the WhatsApp Business API.
 */
async function sendWhatsappMessage(phone: string, text: string) {
    if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
        console.error("❌ Faltan variables de entorno para enviar respuesta por WhatsApp.");
        return;
    }
  const url = `https://graph.facebook.com/v18.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`;

  try {
    const response = await fetch(url, {
        method: 'POST',
        headers: {
        'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: phone,
            type: 'text',
            text: {
                body: text,
            },
        }),
    });

    if (!response.ok) {
        const errorData = await response.json();
        console.error("🔥 Error al enviar mensaje por WhatsApp:", JSON.stringify(errorData));
    } else {
        console.log(`💬 Mensaje enviado a ${phone}: "${text}"`);
    }
  } catch (error) {
      console.error("🔥 Falla catastrófica al enviar mensaje:", error);
  }
}

/**
 * Finds a user in Firestore based on their phone number.
 * The phone number must be in E.164 format (e.g., "+5491122334455").
 */
async function findUserByPhone(phone: string) {
    // WhatsApp sends the number without the '+'. Let's ensure our query format matches.
    const normalizedPhoneForQuery = phone.startsWith('+') ? phone : `+${phone}`;
    
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('telefono', '==', normalizedPhoneForQuery), limit(1));
    
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        console.log(`No se encontró usuario con el teléfono: ${normalizedPhoneForQuery}`);
        return null;
    }

    const userDoc = snapshot.docs[0];
    console.log(`Usuario encontrado: ${userDoc.id}`);
    return {
        uid: userDoc.id,
        ...userDoc.data(),
    };
}

function getInstructionForStep(step: DocumentStep): string {
    if (!step) return '¡Gracias! Recibimos todos tus documentos. Un administrador los revisará a la brevedad y te notificaremos.';
    
    switch (step) {
        case 'dni_frente':
            return 'Para comenzar, por favor enviá una foto del *frente de tu DNI*.';
        case 'dni_dorso':
            return '✅ DNI Frente recibido. Ahora, enviá una foto del *dorso de tu DNI*.';
        case 'licencia':
            return '✅ DNI Dorso recibido. Ahora, enviá una foto de tu *Licencia de Conducir* (frente).';
        case 'cedula_vehiculo':
            return '✅ Licencia recibida. Ahora, enviá una foto de la *Cédula de tu vehículo*.';
        case 'seguro':
            return '✅ Cédula recibida. Por último, enviá una foto del *comprobante de seguro vigente*.';
        default:
             return '¡Gracias! Ya completaste todos los pasos. Nuestro equipo revisará tu documentación.';
    }
}

function getNextStep(currentStep?: string): DocumentStep {
    if (!currentStep) {
        return DOCUMENT_FLOW[0];
    }
    const currentIndex = DOCUMENT_FLOW.indexOf(currentStep as any);
    if (currentIndex === -1 || currentIndex === DOCUMENT_FLOW.length - 1) {
        return null; // No more steps
    }
    return DOCUMENT_FLOW[currentIndex + 1];
}


/**
 * Handles incoming messages from the WhatsApp webhook.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  
  if (!verifySignature(req, rawBody)) {
    console.error('❌ Firma inválida en la solicitud POST del webhook.');
    return new NextResponse('Invalid signature', { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody);
    console.log('📩 Payload recibido:', JSON.stringify(payload, null, 2));
    
    const message = payload.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

    if (message) {
      const normalizedMessage = normalizeMessage(message);
      console.log('📨 Mensaje normalizado:', normalizedMessage);

      // --- LÓGICA DE NEGOCIO ---
      const user = await findUserByPhone(normalizedMessage.phone);

      if (!user) {
          await sendWhatsappMessage(normalizedMessage.phone, 'Tu número no está registrado como conductor en VamO. Por favor, registrate desde la app primero.');
          return NextResponse.json({ ok: true }, { status: 200 });
      }

      if (user.role !== 'driver') {
          await sendWhatsappMessage(normalizedMessage.phone, 'Este chat es solo para la gestión de documentos de conductores.');
          return NextResponse.json({ ok: true }, { status: 200 });
      }
      
      const currentStep = user.docsFlow?.current;

      if (user.driverStatus !== 'pending_docs') {
         await sendWhatsappMessage(normalizedMessage.phone, '¡Gracias! Tu documentación ya fue enviada o aprobada. Nuestro equipo se pondrá en contacto si necesitamos algo más.');
         return NextResponse.json({ ok: true }, { status: 200 });
      }
      
      // --- MANEJO DE IMAGEN ---
      if (normalizedMessage.type === 'image') {
          if (!currentStep) {
              await sendWhatsappMessage(normalizedMessage.phone, 'Gracias, pero ya completaste todos los pasos. Estamos revisando tu documentación.');
              return NextResponse.json({ ok: true });
          }

          console.log(`[Paso 4] Imagen recibida para el paso: ${currentStep}. Media ID: ${normalizedMessage.mediaId}`);
          
          // TODO: Implementar la descarga de la imagen desde la API de WhatsApp
          // const { buffer, mimeType } = await downloadWhatsAppMedia(normalizedMessage.mediaId);
          console.log(`[SIMULACIÓN] Descargando media...`);

          // TODO: Implementar la subida a Firebase Storage
          // const filePath = await uploadDriverDocument(user.uid, currentStep, buffer, mimeType);
          const simulatedStorageBucket = process.env.FIREBASE_STORAGE_BUCKET || 'tu-bucket-de-storage';
          const simulatedFilePath = `driver_documents/${user.uid}/${currentStep}.jpg`;
          console.log(`[SIMULACIÓN] Archivo subido a: ${simulatedFilePath}`);
          
          // Guardar referencia en Firestore
          const docRef = doc(db, `users/${user.uid}/documents`, currentStep);
          await setDoc(docRef, {
              type: currentStep,
              fileUrl: `gs://${simulatedStorageBucket}/${simulatedFilePath}`,
              status: 'uploaded',
              uploadedAt: serverTimestamp(),
          }, { merge: true });

          // Avanzar al siguiente paso
          const nextStep = getNextStep(currentStep);
          await updateDoc(doc(db, 'users', user.uid), {
              'docsFlow.current': nextStep,
              'docsFlow.lastUpdated': serverTimestamp(),
              'driverStatus': nextStep === null ? 'under_review' : 'pending_docs',
          });

          // Responder al usuario con la siguiente instrucción
          const instruction = getInstructionForStep(nextStep);
          await sendWhatsappMessage(normalizedMessage.phone, instruction);

      } else { // Si el mensaje es de texto
         const instruction = getInstructionForStep(currentStep || getNextStep());
         await sendWhatsappMessage(normalizedMessage.phone, instruction);
      }


    } else {
        console.log("ℹ️ Payload recibido no es un mensaje de usuario (ej: actualización de estado).")
    }

    return NextResponse.json({ ok: true }, { status: 200 });

  } catch (error) {
    console.error('🔥 Error procesando el cuerpo del webhook:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
