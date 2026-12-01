import { api } from "./api"

export type Grant = { object: string; can_read: boolean; can_write: boolean }

export type AccessRole = {
  name: string
  label: string
  builtin: boolean
  grants: Grant[]
}

export function nextGrant(current: Grant, field: "can_read" | "can_write", value: boolean): Grant {
  const next = { ...current, [field]: value }
  if (field === "can_write" && value) next.can_read = true
  if (field === "can_read" && !value) next.can_write = false
  return next
}

export function grantFor(grants: Grant[], objectName: string): Grant {
  return grants.find((grant) => grant.object === objectName) || { object: objectName, can_read: false, can_write: false }
}

export function loadRoles(token: string) {
  return api<{ roles: AccessRole[] }>(token, "GET", "/api/roles")
}

export function createRole(token: string, body: { name: string; label: string }) {
  return api<AccessRole>(token, "POST", "/api/roles", body)
}

export function deleteRole(token: string, name: string) {
  return api(token, "DELETE", `/api/roles/${encodeURIComponent(name)}`)
}

export function saveGrant(token: string, objectName: string, role: string, grant: Grant) {
  return api<Grant>(token, "PUT", `/api/meta/objects/${encodeURIComponent(objectName)}/permissions`, {
    role,
    can_read: grant.can_read,
    can_write: grant.can_write,
  })
}

export function assignRole(token: string, email: string, role: string) {
  return api<{ email: string; name: string; role: string }>(token, "PATCH", "/api/members", { email, role })
}
