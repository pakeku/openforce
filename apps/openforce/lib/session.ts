const key = "openforce.token"
const emailKey = "openforce.email"
const nameKey = "openforce.name"
const nameEvent = "openforce.name"
let nameRevision = 0

export function readToken() {
  if (typeof window === "undefined") return ""
  return sessionStorage.getItem(key) || ""
}

export function readEmail() {
  if (typeof window === "undefined") return ""
  return sessionStorage.getItem(emailKey) || ""
}

export function readName() {
  if (typeof window === "undefined") return ""
  return sessionStorage.getItem(nameKey) || ""
}

export function saveToken(token: string, email?: string) {
  sessionStorage.setItem(key, token)
  if (email) sessionStorage.setItem(emailKey, email)
  sessionStorage.removeItem(nameKey)
}

export function saveEmail(email: string) {
  if (typeof window === "undefined") return
  sessionStorage.setItem(emailKey, email.trim())
}

export function readNameRevision() {
  return nameRevision
}

export function saveName(name: string) {
  if (typeof window === "undefined") return
  const next = name.trim()
  nameRevision += 1
  sessionStorage.setItem(nameKey, next)
  window.dispatchEvent(new CustomEvent(nameEvent, { detail: next }))
}

export function watchName(onChange: () => void) {
  if (typeof window === "undefined") return () => {}
  const handler = () => onChange()
  window.addEventListener(nameEvent, handler)
  return () => window.removeEventListener(nameEvent, handler)
}

export function clearToken() {
  sessionStorage.removeItem(key)
  sessionStorage.removeItem(emailKey)
  sessionStorage.removeItem(nameKey)
}
