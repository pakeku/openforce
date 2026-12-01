"use client"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"
import { readToken } from "@/lib/session"
import { Icon } from "./ui"
import Shell from "./Shell"

export default function AppFrame({ children }: { children: ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [token, setToken] = useState("")

  useEffect(() => {
    setToken(readToken())
    setReady(true)
  }, [path])

  useEffect(() => {
    if (!ready) return
    if (path === "/login") {
      if (token) router.replace("/dashboard")
      return
    }
    if (!token) router.replace("/login")
  }, [ready, token, path, router])

  if (path === "/login") return children
  if (!ready || !token) return <main className="login-screen"><div className="login-brand"><Icon n="cloud" />Openforce</div></main>
  return <Shell>{children}</Shell>
}
