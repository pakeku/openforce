import { api } from "./api"

export type Profile = {
  email: string
  name: string
  role: string
  organization: string
}

export type Member = {
  email: string
  name: string
  role: string
}

export type MemberTab = "All users" | "Owners" | "Members"

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function accountRole(role: string) {
  if (role === "owner") return "Workspace owner"
  if (role === "admin") return "Admin"
  return "Member"
}

export function roleLabel(role: string, labels: Record<string, string> = {}) {
  if (role === "owner") return "Owner"
  if (role === "admin") return "Admin"
  if (role === "member") return "Member"
  if (role === "service") return "Service"
  return labels[role] || role
}

export function memberCounts(members: Member[]) {
  return {
    "All users": members.length,
    Owners: members.filter((member) => member.role === "owner").length,
    Members: members.filter((member) => member.role === "member").length,
  }
}

export function visibleMembers(members: Member[], tab: MemberTab, query: string, labels: Record<string, string> = {}) {
  const needle = query.trim().toLowerCase()
  return members.filter((member) => {
    const inTab = tab === "All users" || (tab === "Owners" && member.role === "owner") || (tab === "Members" && member.role === "member")
    const haystack = `${member.name} ${member.email} ${roleLabel(member.role, labels)}`.toLowerCase()
    return inTab && haystack.includes(needle)
  })
}

export function membersCsv(members: Member[]) {
  const lines = ["name,email,role"]
  for (const member of members) lines.push([member.name, member.email, member.role].map(csvCell).join(","))
  return lines.join("\n")
}

function csvCell(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, "\"\"")}"`
  return value
}

export function loadProfile(token: string) {
  return api<Profile>(token, "GET", "/api/me")
}

export function saveProfile(token: string, body: { name: string; email: string }) {
  return api<Profile>(token, "PATCH", "/api/me", body)
}

export function changePassword(token: string, current: string, password: string) {
  return api(token, "POST", "/api/me/password", { current, password })
}

export function listMembers(token: string) {
  return api<{ members: Member[] }>(token, "GET", "/api/members")
}

export function inviteMember(token: string, body: { name: string; email: string; password: string }) {
  return api<Member>(token, "POST", "/api/members", body)
}
