"use client"
import Link from "next/link"
import { FormEvent, useEffect, useMemo, useState } from "react"
import { useParams } from "next/navigation"
import { api } from "@/lib/api"
import { loadObjects, type ObjectMeta } from "@/lib/objects"
import { loadProfile } from "@/lib/people"
import { readToken } from "@/lib/session"
import {
  fieldDetail,
  fieldTypeLabel,
  fieldTypes,
  optionList,
  relatedNames,
  relationEdges,
  validApiName,
} from "@/lib/schema"
import { Badge, Button, Card, Dialog, Icon, PageHeader } from "@/components/ui"

type FieldDraft = {
  mode: "create" | "edit"
  name: string
  type: string
  required: boolean
  options: string
  to: string
  original: string
  originalType: string
}

const emptyField: FieldDraft = { mode: "create", name: "", type: "text", required: false, options: "", to: "", original: "", originalType: "text" }

export default function SchemaObject() {
  const params = useParams<{ name: string }>()
  const name = params.name
  const [objects, setObjects] = useState<ObjectMeta[]>([])
  const [owner, setOwner] = useState(false)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState("")
  const [fieldOpen, setFieldOpen] = useState(false)
  const [draft, setDraft] = useState<FieldDraft>(emptyField)
  const [remove, setRemove] = useState<ObjectMeta["fields"][number] | null>(null)
  const [formError, setFormError] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancel = false
    const token = readToken()
    Promise.all([loadObjects(token), loadProfile(token).catch(() => null)]).then(([list, profile]) => {
      if (cancel) return
      setObjects(list.objects || [])
      setOwner(profile?.role === "owner")
      setStatus("ready")
    }).catch((err: unknown) => {
      if (cancel) return
      setError(err instanceof Error ? err.message : "Could not load this object.")
      setStatus("error")
    })
    return () => { cancel = true }
  }, [])

  const labels = useMemo(() => Object.fromEntries(objects.map((object) => [object.name, object.label])), [objects])
  const current = objects.find((object) => object.name === name)
  const edges = current ? relationEdges(objects).filter((edge) => edge.from === current.name || edge.to === current.name) : []
  const related = current ? relatedNames(objects, current.name) : []

  async function refresh() {
    const list = await loadObjects(readToken())
    setObjects(list.objects || [])
  }

  function openField(field?: ObjectMeta["fields"][number]) {
    setFormError("")
    setDraft(field ? {
      mode: "edit",
      name: field.name,
      type: field.type,
      required: field.required,
      options: (field.options || []).join("\n"),
      to: field.to || "",
      original: field.name,
      originalType: field.type,
    } : { ...emptyField, to: objects.find((object) => object.name !== name)?.name || "" })
    setFieldOpen(true)
  }

  async function saveField(event: FormEvent) {
    event.preventDefault()
    if (!current) return
    setFormError("")
    if (!validApiName(draft.name)) {
      setFormError("Use a lowercase API name, starting with a letter. Underscores are allowed.")
      return
    }
    const options = optionList(draft.options)
    if (draft.type === "enum" && options.length === 0) {
      setFormError("A picklist needs at least one option.")
      return
    }
    if (draft.type === "relation" && !draft.to) {
      setFormError("Choose the object this field relates to.")
      return
    }
    const body: Record<string, unknown> = { name: draft.name, type: draft.type, required: draft.required }
    if (draft.type === "enum") body.options = options
    if (draft.type === "relation") body.to = draft.to
    setSaving(true)
    try {
      const path = `/api/meta/objects/${current.name}/fields` + (draft.mode === "edit" ? `/${draft.original}` : "")
      await api(readToken(), draft.mode === "edit" ? "PATCH" : "POST", path, body)
      await refresh()
      setFieldOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save this field.")
    } finally {
      setSaving(false)
    }
  }

  async function deleteField() {
    if (!current || !remove) return
    setSaving(true)
    setFormError("")
    try {
      await api(readToken(), "DELETE", `/api/meta/objects/${current.name}/fields/${remove.name}`)
      await refresh()
      setRemove(null)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not delete this field.")
    } finally {
      setSaving(false)
    }
  }

  if (status === "loading") return <p className="sub">Loading…</p>
  if (status === "error") return <p className="form-error">{error}</p>

  return <>
    <Link href="/schemas" className="back-link"><Icon n="arrow_back" /> Schema Builder</Link>
    {!current ? <Card><p className="empty">This object is not in the workspace.</p></Card> : <>
      <PageHeader title={current.label} sub={`${current.name} · ${current.fields.length} fields · ${edges.length} relationships`}>
        <Link className="btn" href={`/objects/${current.name}`}>Open records</Link>
        {owner && <Button v="filled" icon="add" type="button" onClick={() => openField()}>New field</Button>}
      </PageHeader>
      <div className="schema-main">
        <Card o title="Fields" action={<Badge>{current.name}</Badge>}>
          <div className="tw">
            <table className="tbl">
              <thead><tr><th>Field</th><th>Type</th><th>Details</th><th>Required</th>{owner && <th></th>}</tr></thead>
              <tbody>
                {current.fields.map((field) => (
                  <tr key={field.name}>
                    <td><b>{field.name}</b></td>
                    <td>{fieldTypeLabel(field.type)}</td>
                    <td>{fieldDetail(field, labels)}</td>
                    <td>{field.required ? "Yes" : ""}</td>
                    {owner && <td className="row-actions">
                      <button type="button" className="icon-btn" aria-label={`Edit ${field.name}`} onClick={() => openField(field)}><Icon n="edit" /></button>
                      <button type="button" className="icon-btn" aria-label={`Delete ${field.name}`} onClick={() => { setFormError(""); setRemove(field) }}><Icon n="delete" /></button>
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {current.fields.length === 0 && <div className="empty">This object has no fields yet.</div>}
        </Card>
        <Card title="Relationships">
          {related.length === 0 ? <p className="sub">No relationships yet. Add a relationship field to connect this object.</p> : <>
            <svg className="schema-map" viewBox={`0 0 640 ${Math.max(160, related.length * 72)}`} role="img" aria-label={`${current.label} relationships`}>
              <rect x="16" y={Math.max(160, related.length * 72) / 2 - 28} width="180" height="56" rx="12" fill="#d3e3fd" stroke="#0b57d0" />
              <text x="106" y={Math.max(160, related.length * 72) / 2 + 6} textAnchor="middle" fontSize="14">{current.label}</text>
              {related.map((objectName, index) => {
                const y = 36 + index * 72
                const caption = edges.filter((edge) => (edge.from === current.name && edge.to === objectName) || (edge.to === current.name && edge.from === objectName)).map((edge) => edge.field).join(", ")
                return <g key={objectName}>
                  <line x1="196" y1={Math.max(160, related.length * 72) / 2} x2="360" y2={y} stroke="#9aa0a6" strokeWidth="2" />
                  <rect x="360" y={y - 28} width="200" height="56" rx="12" fill="#fff" stroke="#0b57d0" />
                  <text x="460" y={y - 2} textAnchor="middle" fontSize="14">{labels[objectName] || objectName}</text>
                  <text x="460" y={y + 16} textAnchor="middle" fontSize="11" fill="#5f6368">{caption}</text>
                </g>
              })}
            </svg>
            <div className="related-links">
              {related.map((objectName) => <Link key={objectName} href={`/schemas/${objectName}`}>{labels[objectName] || objectName}</Link>)}
            </div>
          </>}
        </Card>
      </div>
    </>}
    <Dialog open={fieldOpen} title={draft.mode === "edit" ? "Edit field" : "New field"} onClose={() => setFieldOpen(false)}>
      <form onSubmit={saveField}>
        <label className="field-label">API name
          <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value.trim() })} required />
        </label>
        <label className="field-label">Type
          <select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })}>
            {fieldTypes.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
          </select>
        </label>
        {draft.type === "enum" && <label className="field-label">Options, one per line
          <textarea rows={4} value={draft.options} onChange={(event) => setDraft({ ...draft, options: event.target.value })} />
        </label>}
        {draft.type === "relation" && <label className="field-label">Related object
          <select value={draft.to} onChange={(event) => setDraft({ ...draft, to: event.target.value })}>
            <option value="">Choose an object</option>
            {objects.map((object) => <option key={object.name} value={object.name}>{object.label}</option>)}
          </select>
        </label>}
        <label className="check-line"><input type="checkbox" checked={draft.required} onChange={(event) => setDraft({ ...draft, required: event.target.checked })} /> Required</label>
        {draft.mode === "edit" && draft.type !== draft.originalType && <p className="sub">Changing the type removes values stored in this field.</p>}
        {formError && <p className="form-error">{formError}</p>}
        <div className="modal-actions">
          <Button type="button" onClick={() => setFieldOpen(false)}>Cancel</Button>
          <Button v="filled" type="submit" disabled={saving}>{saving ? "Saving…" : "Save field"}</Button>
        </div>
      </form>
    </Dialog>
    <Dialog open={Boolean(remove)} title="Delete field" onClose={() => setRemove(null)}>
      <p className="sub">Delete {remove?.name}? Values stored in this field are removed.</p>
      {formError && <p className="form-error">{formError}</p>}
      <div className="modal-actions">
        <Button type="button" onClick={() => setRemove(null)}>Cancel</Button>
        <Button v="filled" type="button" disabled={saving} onClick={deleteField}>{saving ? "Deleting…" : "Delete field"}</Button>
      </div>
    </Dialog>
  </>
}
