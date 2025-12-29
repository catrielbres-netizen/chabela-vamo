
"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/firebase"
import { onAuthStateChanged } from "firebase/auth"

export function useRequireAuth(redirectUrl: string = "/login") {
  const router = useRouter()
  const auth = useAuth()

  useEffect(() => {
    if (!auth) return;
    
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace(redirectUrl)
      }
    })

    return () => unsub()
  }, [router, auth, redirectUrl])
}
