import { api } from "./api"
import { records, schema } from "./data"
import { readEmail } from "./session"

export type FormField = {
  name: string
  label: string
  type: string
  required?: boolean
  options?: string[]
  to?: string
}

export type ObjectMeta = {
  id: string
  name: string
  label: string
  fields: { name: string; type: string; required: boolean; options?: string[]; to?: string }[]
}

export type LookupChoice = { id: string; label: string; hint?: string }

export type ApiRecord = {
  id: string
  version: number
  data: Record<string, unknown>
}

export type TableRow = { id: string; [key: string]: string | number | undefined }

export function isNotFound(error: unknown) {
  return error instanceof Error && error.message === "not found"
}

export function pluralLabel(label: string) {
  if (label.endsWith("y") && !/[aeiou]y$/i.test(label)) return label.slice(0, -1) + "ies"
  if (label.endsWith("s")) return label
  return label + "s"
}

export function labelFromName(name: string) {
  return name.split("_").filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")
}

export function inputKind(type: string) {
  const kind = type.toLowerCase()
  if (kind === "enum" || kind === "picklist") return "select"
  if (kind === "number" || kind === "currency") return "number"
  if (kind === "date") return "date"
  if (kind === "email") return "email"
  if (kind === "boolean") return "check"
  if (kind === "relation" || kind.startsWith("lookup")) return "lookup"
  return "text"
}

export function lookupTo(type: string) {
  const match = /^lookup\((.+)\)$/i.exec(type.trim())
  if (!match) return undefined
  const name = match[1].trim().toLowerCase()
  if (name === "user" || name === "users") return "users"
  return name.endsWith("s") ? name : name + "s"
}

export function isOwnerField(field: FormField) {
  return field.name === "owner" || field.to === "users" || /^lookup\(users?\)$/i.test(field.type.trim())
}

export function relationObject(field: FormField) {
  if (isOwnerField(field)) return null
  if (field.to) return field.to
  const target = lookupTo(field.type)
  return target && target !== "users" ? target : null
}

export function controlKind(field: FormField) {
  if (isOwnerField(field) || relationObject(field)) return "lookup"
  return inputKind(field.type)
}

export function isRecordId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

export function formFieldsFromMeta(meta: ObjectMeta): FormField[] {
  return meta.fields.map((field) => ({
    name: field.name,
    label: labelFromName(field.name),
    type: field.type,
    required: field.required,
    options: field.options,
    to: field.to,
  }))
}

export function sampleFormFields(objectName: string): FormField[] {
  const object = schema[objectName]
  if (!object) return []
  const rows = records[objectName] || []
  return object.fields.map((field) => {
    const options = field.type === "Picklist"
      ? [...new Set(rows.map((row) => row[field.k]).filter((value): value is string => typeof value === "string"))]
      : undefined
    return { name: field.k, label: field.label, type: field.type, options, to: lookupTo(field.type) }
  })
}

export function blankValues(fields: FormField[], owner = ""): Record<string, string> {
  const values: Record<string, string> = {}
  for (const field of fields) values[field.name] = field.name === "owner" ? owner : ""
  return values
}

export function valuesFromData(fields: FormField[], data: Record<string, unknown>): Record<string, string> {
  const values: Record<string, string> = {}
  for (const field of fields) {
    const value = data[field.name]
    if (typeof value === "boolean") values[field.name] = value ? "true" : "false"
    else if (value == null) values[field.name] = ""
    else values[field.name] = String(value)
  }
  return values
}

export function payloadFromValues(fields: FormField[], values: Record<string, string>) {
  const data: Record<string, unknown> = {}
  for (const field of fields) {
    const raw = (values[field.name] ?? "").trim()
    const kind = inputKind(field.type)
    if (raw === "") {
      data[field.name] = null
      continue
    }
    if (kind === "number") {
      const number = Number(raw)
      data[field.name] = Number.isFinite(number) ? number : raw
    } else if (kind === "check") {
      data[field.name] = raw === "true"
    } else {
      data[field.name] = raw
    }
  }
  return data
}

export function rowFromApi(record: ApiRecord): TableRow {
  const row: TableRow = { id: record.id }
  for (const [key, value] of Object.entries(record.data || {})) {
    if (typeof value === "string" || typeof value === "number") row[key] = value
    else if (typeof value === "boolean") row[key] = value ? "Yes" : "No"
    else if (value != null) row[key] = String(value)
  }
  return row
}

export function loadObject(token: string, name: string) {
  return api<ObjectMeta>(token, "GET", `/api/meta/objects/${encodeURIComponent(name)}`)
}

export function loadObjects(token: string) {
  return api<{ objects: ObjectMeta[] }>(token, "GET", "/api/meta/objects")
}

export function loadRecords(token: string, name: string, query?: string) {
  const path = `/api/objects/${encodeURIComponent(name)}` + (query ? `?${query}` : "")
  return api<{ records: ApiRecord[] }>(token, "GET", path)
}

export async function loadNameMap(token: string, objectName: string) {
  const list = await loadRecords(token, objectName)
  const names: Record<string, string> = {}
  for (const record of list.records || []) {
    const name = record.data?.name
    names[record.id] = typeof name === "string" && name ? name : record.id
  }
  return names
}

export async function loadRelationNames(token: string, fields: FormField[]) {
  const names: Record<string, Record<string, string>> = {}
  const targets = [...new Set(fields.map(relationObject).filter((target): target is string => Boolean(target)))]
  await Promise.all(targets.map(async (target) => {
    try {
      names[target] = await loadNameMap(token, target)
    } catch {
      names[target] = {}
    }
  }))
  return names
}

export function applyNames(rows: TableRow[], fields: FormField[], names: Record<string, Record<string, string>>) {
  return rows.map((row) => {
    const copy: TableRow = { ...row }
    for (const field of fields) {
      const target = relationObject(field)
      const id = row[field.name]
      if (target && typeof id === "string" && names[target]?.[id]) copy[field.name] = names[target][id]
    }
    return copy
  })
}

export function sampleLookupOptions(objectName: string): LookupChoice[] {
  return (records[objectName] || []).map((row) => {
    const label = String(row.name ?? row.id)
    return { id: label, label }
  })
}

export function sampleOwnerOptions(): LookupChoice[] {
  const names = new Set<string>()
  for (const objectName of Object.keys(records)) {
    for (const row of records[objectName] || []) {
      if (typeof row.owner === "string" && row.owner) names.add(row.owner)
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b)).map((name) => ({ id: name, label: name }))
}

export async function loadMembers(token: string): Promise<LookupChoice[]> {
  const list: LookupChoice[] = []
  const seen = new Set<string>()
  function add(email: string, name: string) {
    const id = email.trim()
    const key = id.toLowerCase()
    if (!id || seen.has(key)) return
    seen.add(key)
    const named = name.trim()
    list.push({ id, label: named && named.toLowerCase() !== key ? named : id, hint: named && named.toLowerCase() !== key ? id : undefined })
  }
  try {
    const data = await api<{ members?: { email?: string; name?: string }[] }>(token, "GET", "/api/members")
    for (const member of data.members || []) add(member.email || "", member.name || "")
  } catch {
    // The running API may not list members yet. The signed-in person is still offered.
  }
  add(readEmail(), "")
  list.sort((a, b) => a.label.localeCompare(b.label))
  return list
}

export function loadRecord(token: string, name: string, id: string) {
  return api<ApiRecord>(token, "GET", `/api/objects/${encodeURIComponent(name)}/${encodeURIComponent(id)}`)
}

export function createRecord(token: string, name: string, data: Record<string, unknown>) {
  return api<ApiRecord>(token, "POST", `/api/objects/${encodeURIComponent(name)}`, data)
}

export function updateRecord(token: string, name: string, id: string, version: number, data: Record<string, unknown>) {
  return api<ApiRecord>(token, "PATCH", `/api/objects/${encodeURIComponent(name)}/${encodeURIComponent(id)}`, { version, data })
}

export function removeRecord(token: string, name: string, id: string) {
  return api(token, "DELETE", `/api/objects/${encodeURIComponent(name)}/${encodeURIComponent(id)}`)
}
