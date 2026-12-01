"use client"
import Link from "next/link"
import { FormEvent, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { api } from "@/lib/api"
import { loadObjects, type ObjectMeta } from "@/lib/objects"
import { loadProfile } from "@/lib/people"
import { apiName, relationEdges, validApiName } from "@/lib/schema"
import { readToken } from "@/lib/session"
import { Button, Card, Dialog, PageHeader, SearchBox } from "@/components/ui"

export default function Schemas() {
  const router = useRouter()
  const [objects, setObjects] = useState<ObjectMeta[]>([])
  const [query, setQuery] = useState("")
  const [owner, setOwner] = useState(false)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState("")
  const [objectOpen, setObjectOpen] = useState(false)
  const [objectLabel, setObjectLabel] = useState("")
  const [objectName, setObjectName] = useState("")
  const [objectTouched, setObjectTouched] = useState(false)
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
      setError(err instanceof Error ? err.message : "Could not load the schema.")
      setStatus("error")
    })
    return () => { cancel = true }
  }, [])

  const needle = query.trim().toLowerCase()
  const visible = objects.filter((object) => `${object.label} ${object.name}`.toLowerCase().includes(needle))
  const edges = relationEdges(objects)

  async function createObject(event: FormEvent) {
    event.preventDefault()
    setFormError("")
    if (!validApiName(objectName)) {
      setFormError("Use a lowercase API name, starting with a letter. Underscores are allowed.")
      return
    }
    setSaving(true)
    try {
      await api(readToken(), "POST", "/api/meta/objects", { name: objectName, label: objectLabel.trim(), fields: [] })
      router.push(`/schemas/${objectName}`)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create this object.")
      setSaving(false)
    }
  }

  if (status === "loading") return <p className="sub">Loading…</p>
  if (status === "error") return <p className="form-error">{error}</p>

  return <>
    <PageHeader title="Schema Builder" sub="Objects in this workspace">
      {owner && <Button v="filled" icon="add" type="button" onClick={() => { setFormError(""); setObjectLabel(""); setObjectName(""); setObjectTouched(false); setObjectOpen(true) }}>New object</Button>}
    </PageHeader>
    <Card o>
      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Search objects" />
      </div>
      <div className="tw">
        <table className="tbl">
          <thead><tr><th>Object</th><th>API name</th><th>Fields</th><th>Relationships</th></tr></thead>
          <tbody>
            {visible.map((object) => {
              const relationships = edges.filter((edge) => edge.from === object.name || edge.to === object.name).length
              return <tr key={object.name} className="click-row" onClick={() => router.push(`/schemas/${object.name}`)}>
                <td><Link className="row-link" href={`/schemas/${object.name}`} onClick={(event) => event.stopPropagation()}>{object.label}</Link></td>
                <td>{object.name}</td>
                <td>{object.fields.length}</td>
                <td>{relationships}</td>
              </tr>
            })}
          </tbody>
        </table>
      </div>
      {visible.length === 0 && <div className="empty">{objects.length === 0 ? "No objects are visible with your role." : "No objects match your search."}</div>}
    </Card>
    <Dialog open={objectOpen} title="New object" onClose={() => setObjectOpen(false)}>
      <form onSubmit={createObject}>
        <label className="field-label">Label
          <input value={objectLabel} onChange={(event) => {
            const label = event.target.value
            setObjectLabel(label)
            if (!objectTouched) setObjectName(apiName(label))
          }} required />
        </label>
        <label className="field-label">API name
          <input value={objectName} onChange={(event) => { setObjectTouched(true); setObjectName(event.target.value.trim()) }} required />
        </label>
        {formError && <p className="form-error">{formError}</p>}
        <div className="modal-actions">
          <Button type="button" onClick={() => setObjectOpen(false)}>Cancel</Button>
          <Button v="filled" type="submit" disabled={saving}>{saving ? "Saving…" : "Create object"}</Button>
        </div>
      </form>
    </Dialog>
  </>
}
