export const fieldTypes = [
  { id: "text", label: "Text" },
  { id: "number", label: "Number" },
  { id: "currency", label: "Currency" },
  { id: "date", label: "Date" },
  { id: "boolean", label: "Checkbox" },
  { id: "enum", label: "Picklist" },
  { id: "relation", label: "Relationship" },
] as const

export type SchemaField = {
  name: string
  type: string
  required?: boolean
  options?: string[]
  to?: string
}

export type SchemaObject = {
  name: string
  label: string
  fields: SchemaField[]
}

export type RelationEdge = { from: string; to: string; field: string }

const namePattern = /^[a-z][a-z0-9_]*$/

export function apiName(label: string) {
  const slug = label.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").replace(/_+/g, "_")
  if (!slug) return ""
  if (!/^[a-z]/.test(slug)) return `n_${slug}`
  return slug
}

export function validApiName(name: string) {
  return namePattern.test(name)
}

export function fieldTypeLabel(type: string) {
  return fieldTypes.find((item) => item.id === type)?.label || type
}

export function fieldDetail(field: SchemaField, labels: Record<string, string>) {
  if (field.type === "enum") return (field.options || []).join(", ")
  if (field.type === "relation") return labels[field.to || ""] || field.to || ""
  return ""
}

export function relationEdges(objects: SchemaObject[]) {
  const names = new Set(objects.map((object) => object.name))
  const edges: RelationEdge[] = []
  for (const object of objects) {
    for (const field of object.fields) {
      if (field.type === "relation" && field.to && names.has(field.to)) {
        edges.push({ from: object.name, to: field.to, field: field.name })
      }
    }
  }
  return edges
}

export function relatedNames(objects: SchemaObject[], name: string) {
  const related = new Set<string>()
  for (const edge of relationEdges(objects)) {
    if (edge.from === name) related.add(edge.to)
    if (edge.to === name) related.add(edge.from)
  }
  related.delete(name)
  return [...related]
}

export function optionList(value: string) {
  return value.split("\n").map((item) => item.trim()).filter(Boolean)
}
