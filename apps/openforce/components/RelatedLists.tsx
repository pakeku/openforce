"use client"
import { FormEvent, useEffect, useState } from "react"
import {
  blankValues,
  createRecord,
  formFieldsFromMeta,
  loadObjects,
  loadRecords,
  payloadFromValues,
  pluralLabel,
  rowFromApi,
  type FormField,
  type TableRow,
} from "@/lib/objects"
import { readEmail, readToken } from "@/lib/session"
import { RecordForm } from "./RecordForm"
import { Button, Card, DataTable, Dialog, type Column } from "./ui"

type RelatedList = {
  key: string
  objectName: string
  label: string
  field: string
  fields: FormField[]
  columns: Column[]
  rows: TableRow[]
}

export function RelatedLists({ objectName, recordId, recordName }: { objectName: string; recordId: string; recordName: string }) {
  const [lists, setLists] = useState<RelatedList[] | null>(null)
  const [error, setError] = useState("")
  const [active, setActive] = useState<RelatedList | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState("")
  const [saving, setSaving] = useState(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancel = false
    async function load() {
      setError("")
      try {
        const meta = await loadObjects(readToken())
        const next: RelatedList[] = []
        for (const object of meta.objects || []) {
          for (const field of object.fields) {
            if (field.type !== "relation" || field.to !== objectName) continue
            const list = await loadRecords(readToken(), object.name, "filter=" + encodeURIComponent(`${field.name}:eq:${recordId}`))
            const fields = formFieldsFromMeta(object)
            const rows = (list.records || []).map(rowFromApi).map((row) => {
              const copy: TableRow = { ...row }
              if (recordName && String(copy[field.name] ?? "") === recordId) copy[field.name] = recordName
              return copy
            }).sort((a, b) => String(a.name ?? "").localeCompare(String(b.name ?? "")))
            next.push({
              key: object.name + ":" + field.name,
              objectName: object.name,
              label: object.label,
              field: field.name,
              fields,
              columns: fields.slice(0, 4).map((item) => ({ k: item.name, label: item.label, type: item.type })),
              rows,
            })
          }
        }
        next.sort((a, b) => a.label.localeCompare(b.label))
        if (!cancel) setLists(next)
      } catch (err) {
        if (!cancel) {
          setLists([])
          setError(err instanceof Error ? err.message : "Could not load related records.")
        }
      }
    }
    load()
    return () => { cancel = true }
  }, [objectName, recordId, recordName, tick])

  if (lists === null && !error) return <p className="sub">Loading…</p>
  if (error) return <p className="form-error">{error}</p>
  if (!lists || lists.length === 0) return <p className="sub">This object has no related lists.</p>

  function start(list: RelatedList) {
    const next = blankValues(list.fields, readEmail())
    next[list.field] = recordId
    setValues(next)
    setFormError("")
    setActive(list)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!active) return
    const missing = active.fields.find((field) => field.required && !(values[field.name] || "").trim())
    if (missing) {
      setFormError(`${missing.label} is required.`)
      return
    }
    setSaving(true)
    setFormError("")
    try {
      await createRecord(readToken(), active.objectName, payloadFromValues(active.fields, values))
      setActive(null)
      setTick((current) => current + 1)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "request failed")
    } finally {
      setSaving(false)
    }
  }

  return <>
    <div style={{ display: "grid", gap: 16 }}>
      {lists.map((list) => (
        <Card key={list.key} o title={pluralLabel(list.label)} action={<Button icon="add" onClick={() => start(list)}>New</Button>}>
          <DataTable base={"/objects/" + list.objectName} cols={list.columns} rows={list.rows} />
          {list.rows.length === 0 && <p className="empty">No {pluralLabel(list.label).toLowerCase()} yet.</p>}
        </Card>
      ))}
    </div>
    <Dialog open={Boolean(active)} wide title={active ? "New " + active.label : "New"} onClose={() => setActive(null)}>
      {active && (
        <form onSubmit={save}>
          <p className="sub">{recordName ? `${recordName} is already selected.` : "The same fields appear on the record page."}</p>
          <RecordForm fields={active.fields} values={values} onChange={(name, value) => setValues((current) => ({ ...current, [name]: value }))} />
          {formError && <p className="form-error">{formError}</p>}
          <div className="modal-actions">
            <Button type="button" onClick={() => setActive(null)}>Cancel</Button>
            <Button v="filled" type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </form>
      )}
    </Dialog>
  </>
}
