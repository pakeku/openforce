"use client"
import { FormEvent, useEffect, useState } from "react"
import { schema, records } from "@/lib/data"
import {
  applyNames,
  blankValues,
  createRecord,
  formFieldsFromMeta,
  isNotFound,
  loadObject,
  loadRecords,
  loadRelationNames,
  payloadFromValues,
  pluralLabel,
  rowFromApi,
  sampleFormFields,
  type FormField,
  type TableRow,
} from "@/lib/objects"
import { readEmail, readToken } from "@/lib/session"
import { RecordForm } from "./RecordForm"
import { PageHeader, Button, Card, DataTable, Dialog, SearchBox, Segmented } from "./ui"

export default function ObjectList({ obj }: { obj: string }) {
  const [query, setQuery] = useState("")
  const [scope, setScope] = useState("All")
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<"loading" | "ready" | "missing">("loading")
  const [live, setLive] = useState(false)
  const [label, setLabel] = useState("")
  const [fields, setFields] = useState<FormField[]>([])
  const [rows, setRows] = useState<TableRow[]>([])
  const [names, setNames] = useState<Record<string, Record<string, string>>>({})
  const [values, setValues] = useState<Record<string, string>>({})
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [saving, setSaving] = useState(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancel = false
    async function load() {
      setStatus("loading")
      setNotice("")
      const token = readToken()
      try {
        const meta = await loadObject(token, obj)
        const list = await loadRecords(token, obj)
        const nextFields = formFieldsFromMeta(meta)
        const nextNames = await loadRelationNames(token, nextFields)
        if (cancel) return
        setLive(true)
        setLabel(meta.label)
        setFields(nextFields)
        setRows((list.records || []).map(rowFromApi))
        setNames(nextNames)
        setStatus("ready")
      } catch (err) {
        if (cancel) return
        const sample = schema[obj]
        if (sample) {
          setLive(false)
          setLabel(sample.label)
          setFields(sampleFormFields(obj))
          setRows(records[obj] || [])
          setNotice(isNotFound(err)
            ? `${sample.label} is not an object in this workspace yet. These rows are a preview, so new records are not saved.`
            : "The workspace could not be reached. These rows are a preview, so new records are not saved.")
          setStatus("ready")
          return
        }
        setStatus("missing")
      }
    }
    load()
    return () => { cancel = true }
  }, [obj, tick])

  if (status === "loading") return <p className="sub">Loading…</p>
  if (status === "missing") return <p>Unknown object.</p>

  const identity = live ? readEmail() : "Maya Chen"
  const hasOwner = fields.some((field) => field.name === "owner")
  const named = live ? applyNames(rows, fields, names) : rows
  const visible = named.filter((row) => {
    const matchesQuery = JSON.stringify(row).toLowerCase().includes(query.toLowerCase())
    const matchesScope = scope === "All" || String(row.owner ?? "") === identity
    return matchesQuery && matchesScope
  }).sort((a, b) => String(a.name ?? "").localeCompare(String(b.name ?? "")))
  const columns = fields.slice(0, 5).map((field) => ({ k: field.name, label: field.label, type: field.type }))

  function startCreate() {
    setError("")
    setValues(blankValues(fields, identity))
    setOpen(true)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setError("")
    if (!live) {
      setError("This object is not in the workspace, so this record cannot be saved.")
      return
    }
    const missing = fields.find((field) => field.required && !(values[field.name] || "").trim())
    if (missing) {
      setError(`${missing.label} is required.`)
      return
    }
    setSaving(true)
    try {
      await createRecord(readToken(), obj, payloadFromValues(fields, values))
      setOpen(false)
      setTick((current) => current + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : "request failed")
    } finally {
      setSaving(false)
    }
  }

  return <>
    <PageHeader title={pluralLabel(label)} sub={visible.length + (visible.length === 1 ? " item" : " items")}>
      <Button icon="upload">Import</Button>
      <Button v="filled" icon="add" onClick={startCreate}>New {label}</Button>
    </PageHeader>
    {notice && <p className="notice">{notice}</p>}
    <Card o>
      <div className="list-tools">
        <SearchBox value={query} onChange={setQuery} placeholder={"Search " + pluralLabel(label).toLowerCase()} />
        {hasOwner && <Segmented items={["All", "Mine"]} value={scope} onChange={setScope} label="Record scope" />}
      </div>
      <DataTable base={"/objects/" + obj} cols={columns} rows={visible} />
      {visible.length === 0 && <p className="empty">No {pluralLabel(label).toLowerCase()} yet.</p>}
    </Card>
    <Dialog open={open} wide title={"New " + label} onClose={() => setOpen(false)}>
      <form onSubmit={save}>
        <p className="sub">The same fields appear on the record page.</p>
        <RecordForm live={live} fields={fields} values={values} onChange={(name, value) => setValues((current) => ({ ...current, [name]: value }))} />
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <Button type="button" onClick={() => setOpen(false)}>Cancel</Button>
          <Button v="filled" type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
        </div>
      </form>
    </Dialog>
  </>
}
