const key = "openforce.token"

export function readToken() {
  if (typeof window === "undefined") return ""
  return sessionStorage.getItem(key) || ""
}

export function saveToken(token: string) {
  sessionStorage.setItem(key, token)
}

export function clearToken() {
  sessionStorage.removeItem(key)
}
