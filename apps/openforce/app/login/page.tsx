"use client"
import { FormEvent, useState } from "react"
import { api } from "@/lib/api"
import { saveToken } from "@/lib/session"
import { Icon } from "@/components/ui"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [token, setToken] = useState("")
  const [showToken, setShowToken] = useState(false)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  async function signIn(event: FormEvent) {
    event.preventDefault()
    setError("")
    setPending(true)
    try {
      const data = await api<{ token?: string }>("", "POST", "/api/login", { email: email.trim(), password })
      if (!data.token) throw new Error("request failed")
      saveToken(data.token, email.trim())
      window.location.assign("/dashboard")
    } catch (err) {
      setError(err instanceof Error && err.message === "unauthorized" ? "That email or password is not recognized." : "Could not sign in. The API has to be running.")
      setPending(false)
    }
  }

  function useToken(event: FormEvent) {
    event.preventDefault()
    const next = token.trim()
    if (!next) return
    saveToken(next)
    window.location.assign("/dashboard")
  }

  return (
    <main className="login-screen">
      <section className="login-card">
        <div className="login-brand"><Icon n="cloud" />Openforce</div>
        <h1>Sign in</h1>
        <p className="sub">Use the email and password for your workspace.</p>
        <form onSubmit={signIn}>
          <label className="field-label">Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          </label>
          <label className="field-label">Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>
          {error ? <p className="login-error">{error}</p> : null}
          <button className="btn f login-submit" type="submit" disabled={pending}>{pending ? "Signing in" : "Sign in"}</button>
        </form>
        <button type="button" className="token-toggle" onClick={() => setShowToken((open) => !open)} aria-expanded={showToken}>
          {showToken ? "Hide token" : "Use an access token"}
        </button>
        {showToken ? (
          <form className="token-box" onSubmit={useToken}>
            <label className="field-label">Access token
              <input value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" spellCheck={false} />
            </label>
            <button className="btn" type="submit" disabled={!token.trim()}>Continue</button>
          </form>
        ) : null}
      </section>
    </main>
  )
}
