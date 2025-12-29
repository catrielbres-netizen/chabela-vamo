
"use client"

import { doc, onSnapshot } from "firebase/firestore"
import { useEffect, useState } from "react"
import { db } from "@/firebase/config"

export function useRide(rideId: string | null) {
  const [ride, setRide] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!rideId) {
      setRide(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsub = onSnapshot(doc(db, "rides", rideId), (snap) => {
      if (snap.exists()) {
        setRide({ id: snap.id, ...snap.data() })
      } else {
        setRide(null)
      }
      setLoading(false)
    }, (error) => {
        console.error("Error fetching ride:", error)
        setRide(null)
        setLoading(false)
    })

    return () => unsub()
  }, [rideId])

  return { ride, loading }
}
