
'use server';
/**
 * @fileOverview A flow to handle the completion of a ride.
 *
 * - finishRide - A function that marks a ride as completed, calculates fare, points, and commission.
 * - FinishRideInput - The input type for the finishRide function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { doc, getDoc, updateDoc, serverTimestamp, increment, runTransaction, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { getISOWeek, getYear } from 'date-fns';


const FinishRideInputSchema = z.object({
  rideId: z.string().describe('The ID of the ride to be completed.'),
});
export type FinishRideInput = z.infer<typeof FinishRideInputSchema>;

// --- PRICING CONFIGURATION ---
const PRICING = {
  express: { base: 500, perKm: 200, perMin: 50 },
  privado: { base: 800, perKm: 300, perMin: 70 },
  premium: { base: 1200, perKm: 450, perMin: 100 },
};

const POINTS_PER_RIDE = 3;
const POINTS_PER_BONUS = 15;
const APP_COMMISSION_RATE = 0.08; // 8%
const POOL_CONTRIBUTION_RATE = 0.03; // 3%

/**
 * Handles the business logic for completing a ride.
 * This function is called from the client when a driver finishes a trip.
 */
export async function finishRide(input: FinishRideInput): Promise<{ success: boolean; message: string }> {
  return finishRideFlow(input);
}

const finishRideFlow = ai.defineFlow(
  {
    name: 'finishRideFlow',
    inputSchema: FinishRideInputSchema,
    outputSchema: z.object({ success: z.boolean(), message: z.string() }),
  },
  async ({ rideId }) => {
    try {
      const rideRef = doc(db, 'rides', rideId);
      
      const finishedAt = new Date();
      const year = getYear(finishedAt);
      const week = getISOWeek(finishedAt);
      const weekId = `${year}-W${String(week).padStart(2, '0')}`;


      await runTransaction(db, async (transaction) => {
        const rideSnap = await transaction.get(rideRef);
        if (!rideSnap.exists()) {
          throw new Error('Ride not found.');
        }

        const rideData = rideSnap.data();
        const passengerId = rideData.passengerId;
        const driverId = rideData.driverId;
        const appliedBonuses = rideData.appliedBonuses || 0;

        if (!passengerId || !driverId) {
          throw new Error('Passenger or Driver not found on ride.');
        }
        
        const startedAt = rideData.startedAt?.toDate();
        if (!startedAt) {
            throw new Error('El viaje no tiene hora de inicio para calcular la tarifa.');
        }
        
        // --- Fare Calculation ---
        const durationMin = Math.ceil((finishedAt.getTime() - startedAt.getTime()) / 60000);
        
        // Use estimated distance, as we are not tracking real distance yet
        const distanceKm = rideData.distanceMeters / 1000;
        const serviceType = rideData.serviceType as keyof typeof PRICING;
        const pricing = PRICING[serviceType];
        
        const price = pricing.base + (distanceKm * pricing.perKm) + (durationMin * pricing.perMin);
        const fareOriginal = Math.round(price + (rideData.accumulatedWaitCost || 0));

        const discountAmount = fareOriginal * (rideData.appliedDiscountPercent / 100);
        const farePaid = fareOriginal - discountAmount;

        // --- Commission Calculation ---
        const vamoCommissionTotal = fareOriginal * APP_COMMISSION_RATE; // Commission is on the original fare
        const vamoMonthlyPool = fareOriginal * POOL_CONTRIBUTION_RATE;
        const vamoOperational = vamoCommissionTotal - vamoMonthlyPool;
        
        // --- Points Calculation ---
        const pointsEarned = POINTS_PER_RIDE;
        const pointsToDeduct = appliedBonuses * POINTS_PER_BONUS;
        const netPointChange = pointsEarned - pointsToDeduct;
        
        // --- Update Ride Document ---
        transaction.update(rideRef, {
            status: 'finished',
            completedAt: Timestamp.fromDate(finishedAt),
            fareOriginal: fareOriginal,
            discountAmount: discountAmount,
            farePaid: farePaid,
            vamoPointsEarned: pointsEarned,
            vamoCommissionPercent: APP_COMMISSION_RATE * 100,
            vamoCommissionTotal: vamoCommissionTotal,
            vamoMonthlyPool: vamoMonthlyPool,
            vamoOperational: vamoOperational,
            commissionFinalToPay: vamoCommissionTotal,
            durationMinutes: durationMin,
            weekId: weekId, // Add week key
        });

        // --- Update Passenger's Points & activeRideId ---
        const passengerRef = doc(db, 'users', passengerId);
        transaction.update(passengerRef, {
            vamoPoints: increment(netPointChange),
            activeRideId: null,
        });

        // --- Update Driver's activeRideId ---
        const driverRef = doc(db, 'users', driverId);
        transaction.update(driverRef, {
            activeRideId: null,
        });

        // --- Update Weekly Settlement ---
        const settlementId = `${driverId}_${weekId}`;
        const settlementRef = doc(db, 'driver_weeks', settlementId);
        const settlementSnap = await transaction.get(settlementRef);

        if (settlementSnap.exists()) {
             transaction.update(settlementRef, {
                totalTrips: increment(1),
                commissionDue: increment(vamoCommissionTotal),
                // We could also accumulate the total amount collected by the driver
             });
        } else {
            transaction.set(settlementRef, {
                week: weekId,
                driverId: driverId,
                totalTrips: 1,
                commissionDue: vamoCommissionTotal,
                commissionPaid: false,
                paidAt: null,
                notified: false,
            });
        }
      });
      
      console.log(`Flow: Ride ${rideId} completed. Fare: $${farePaid.toFixed(2)}. Commission: $${vamoCommissionTotal.toFixed(2)}`);
      return { success: true, message: 'Ride completed successfully.' };

    } catch (error) {
      console.error(`🔥 Flow Error in finishRideFlow for rideId ${rideId}:`, error);
      return { success: false, message: error instanceof Error ? error.message : 'An unknown error occurred.' };
    }
  }
);
