"use client"
import { FormEvent, useEffect, useRef, useState } from "react"
import { accountRole, changePassword, initials, loadProfile, saveProfile, type Profile } from "@/lib/people"
import { readToken, saveEmail, saveName as rememberName } from "@/lib/session"
import { Badge, Button, Card, Icon, PageHeader } from "@/components/ui"

export default function Account() {
  const [tab, setTab] = useState("Profile")
  const [profile, setProfile] = useState<Profile | null>(null)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [current, setCurrent] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [saving, setSaving] = useState(false)
  const savedName = useRef("")

  useEffect(() => {
    let cancel = false
    loadProfile(readToken()).then((next) => {
      if (cancel) return
      setProfile(next)
      setName(next.name)
      setEmail(next.email)
      savedName.current = next.name
      rememberName(next.name)
      saveEmail(next.email)
      setStatus("ready")
    }).catch((err: unknown) => {
      if (cancel) return
      setError(err instanceof Error ? err.message : "Could not load your account.")
      setStatus("error")
    })
    return () => { cancel = true }
  }, [])

  useEffect(() => {
    return () => {
      if (savedName.current) rememberName(savedName.current)
    }
  }, [])

  function showSaved(message: string) {
    setNotice(message)
    window.setTimeout(() => setNotice(""), 2200)
  }

  async function saveAccount(event: FormEvent) {
    event.preventDefault()
    setError("")
    setSaving(true)
    try {
      const next = await saveProfile(readToken(), { name: name.trim(), email: email.trim() })
      setProfile(next)
      setName(next.name)
      setEmail(next.email)
      savedName.current = next.name
      rememberName(next.name)
      saveEmail(next.email)
      showSaved("Changes saved")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your account.")
    } finally {
      setSaving(false)
    }
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault()
    setError("")
    if (password !== confirm) {
      setError("Those new passwords do not match.")
      return
    }
    if ([...password].length < 8) {
      setError("Password must be at least 8 characters.")
      return
    }
    setSaving(true)
    try {
      await changePassword(readToken(), current, password)
      setCurrent("")
      setPassword("")
      setConfirm("")
      showSaved("Password updated")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the password.")
    } finally {
      setSaving(false)
    }
  }

  if (status === "loading") return <p className="sub">Loading…</p>
  if (status === "error" || !profile) return <p className="form-error">{error || "Could not load your account."}</p>

  return <>
    <PageHeader title="My account" sub={profile.organization}>
      <Button v="filled" icon="save" type="submit" form={tab === "Security" ? "account-password" : "account-profile"} disabled={saving}>
        {saving ? "Saving…" : "Save changes"}
      </Button>
    </PageHeader>
    <div className="account-layout">
      <Card>
        <div className="profile-summary">
          <div className="profile-avatar">{initials(name || profile.name)}</div>
          <h2>{name || profile.name}</h2>
          <p className="sub">{profile.email}</p>
          <Badge tone={profile.role === "owner" ? "ok" : "in"}>{accountRole(profile.role)}</Badge>
        </div>
        <div className="account-menu">
          {(["Profile", "Security"] as const).map((item) => (
            <button key={item} type="button" className={tab === item ? "selected" : ""} onClick={() => { setTab(item); setError("") }}>
              <Icon n={item === "Profile" ? "person" : "shield"} />{item}
            </button>
          ))}
        </div>
      </Card>
      <Card o>
        <h2 className="section-title">{tab}</h2>
        {tab === "Profile" ? (
          <form id="account-profile" onSubmit={saveAccount}>
            <div className="form-grid">
              <label className="field-label full">Full name
                <input value={name} onChange={(event) => { setName(event.target.value); rememberName(event.target.value) }} required />
              </label>
              <label className="field-label full">Email address
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" required />
              </label>
            </div>
          </form>
        ) : (
          <form id="account-password" onSubmit={savePassword}>
            <p className="sub">Use at least 8 characters. You stay signed in on this browser.</p>
            <label className="field-label">Current password
              <input type="password" value={current} onChange={(event) => setCurrent(event.target.value)} autoComplete="current-password" required />
            </label>
            <label className="field-label">New password
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required />
            </label>
            <label className="field-label">Confirm new password
              <input type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" required />
            </label>
          </form>
        )}
        {error && <p className="form-error">{error}</p>}
      </Card>
    </div>
    {notice && <div className="toast"><Icon n="check_circle" /> {notice}</div>}
  </>
}
