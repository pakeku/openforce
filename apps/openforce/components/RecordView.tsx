"use client"
import { FormEvent, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { activity, records, schema } from "@/lib/data"
import {
  formFieldsFromMeta,
  isNotFound,
  loadObject,
  loadRecord,
  loadRelationNames,
  payloadFromValues,
  pluralLabel,
  relationObject,
  removeRecord,
  rowFromApi,
  sampleFormFields,
  updateRecord,
  valuesFromData,
  type FormField,
  type TableRow,
} from "@/lib/objects"
import { readToken } from "@/lib/session"
import { RecordForm } from "./RecordForm"
import { RelatedLists } from "./RelatedLists"
import { PageHeader, Button, Card, Tabs, Field, Val, DataTable, Icon, Dialog } from "./ui"

type Model = {
  live: boolean
  label: string
  fields: FormField[]
  version: number
  row: TableRow
}

export default function RecordView({ obj, id }: { obj: string; id: string }) {
  const router = useRouter()
  const [tab, setTab] = useState("Details")
  const [status, setStatus] = useState<"loading" | "ready" | "missing">("loading")
  const [model, setModel] = useState<Model | null>(null)
  const [editing, setEditing] = useState(false)
  const [values, setValues] = useState<Record<string, string>>({})
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [saving, setSaving] = useState(false)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [names, setNames] = useState<Record<string, Record<string, string>>>({})

  useEffect(() => {
    let cancel = false
    async function load() {
      setStatus("loading")
      setEditing(false)
      setError("")
      const sampleSchema = schema[obj]
      const sample = records[obj]?.find((row) => row.id === id)
      try {
        const token = readToken()
        const meta = await loadObject(token, obj)
        const record = await loadRecord(token, obj, id)
        const fields = formFieldsFromMeta(meta)
        const nextNames = await loadRelationNames(token, fields)
        if (cancel) return
        const row = rowFromApi(record)
        setModel({ live: true, label: meta.label, fields, version: record.version, row })
        setValues(valuesFromData(fields, record.data))
        setNames(nextNames)
        setNotice("")
        setStatus("ready")
      } catch (err) {
        if (cancel) return
        if (sample && sampleSchema) {
          const fields = sampleFormFields(obj)
          setModel({ live: false, label: sampleSchema.label, fields, version: 0, row: sample })
          setValues(valuesFromData(fields, sample))
          setNotice(isNotFound(err)
            ? "This row is a preview. Edits are not saved until the object exists in the workspace."
            : "The workspace could not be reached. This row is a preview, so edits are not saved.")
          setStatus("ready")
          return
        }
        setStatus("missing")
      }
    }
    load()
    return () => { cancel = true }
  }, [obj, id])

  if (status === "loading") return <p className="sub">Loading…</p>
  if (status === "missing" || !model) return <p>Record not found. <Link href="/dashboard">Back to dashboard</Link></p>

  const current = model
  const stages = current.live ? undefined : schema[obj]?.stages
  const stageIndex = stages?.indexOf(String(current.row.stage ?? "")) ?? -1
  const title = String((editing ? values.name : current.row.name) || "Untitled")

  function detailValue(field: FormField) {
    const raw = current.row[field.name]
    const target = relationObject(field)
    if (target && typeof raw === "string" && raw) {
      const label = names[target]?.[raw] || raw
      return <Link href={"/objects/" + target + "/" + raw} style={{ color: "var(--pri)" }}>{label}</Link>
    }
    return <Val v={raw} t={field.type} />
  }

  function cancelEdit() {
    setEditing(false)
    setError("")
    setValues(valuesFromData(current.fields, current.row))
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setError("")
    if (!current.live) {
      setError("This object is not in the workspace, so this record cannot be saved.")
      return
    }
    const missing = current.fields.find((field) => field.required && !(values[field.name] || "").trim())
    if (missing) {
      setError(`${missing.label} is required.`)
      return
    }
    setSaving(true)
    try {
      const saved = await updateRecord(readToken(), obj, id, current.version, payloadFromValues(current.fields, values))
      const row = rowFromApi(saved)
      setModel({ ...current, version: saved.version, row })
      setValues(valuesFromData(current.fields, saved.data))
      setNames(await loadRelationNames(readToken(), current.fields))
      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "request failed")
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    setSaving(true)
    setError("")
    try {
      await removeRecord(readToken(), obj, id)
      router.push("/objects/" + obj)
    } catch (err) {
      setError(err instanceof Error ? err.message : "request failed")
      setSaving(false)
    }
  }

  return <>
    <Link href={"/objects/" + obj} className="sub"><Icon n="arrow_back" /> {pluralLabel(current.label)}</Link>
    <PageHeader title={title} sub={current.label}>
      {editing ? <>
        <Button type="button" onClick={cancelEdit}>Cancel</Button>
        <Button v="filled" type="submit" form="record-form" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
      </> : <>
        <Button icon="edit" onClick={() => { setError(""); setEditing(true) }}>Edit</Button>
        {current.live && <Button onClick={() => setRemoveOpen(true)}>Delete</Button>}
        <Button v="filled" icon="bolt">Run flow</Button>
      </>}
    </PageHeader>
    {notice && <p className="notice">{notice}</p>}
    {stages && <div className="path">{stages.map((stage, index) => <span key={stage} className={index < stageIndex ? "done" : index === stageIndex ? "on" : ""}>{stage}</span>)}</div>}
    <Tabs tabs={["Details", "Related", "Activity"]} value={tab} onChange={setTab} />
    {tab === "Details" && <Card>
      {editing ? (
        <form id="record-form" onSubmit={save}>
          <RecordForm live={current.live} fields={current.fields} values={values} onChange={(name, value) => setValues((previous) => ({ ...previous, [name]: value }))} />
          {error && <p className="form-error">{error}</p>}
        </form>
      ) : (
        <div className="kv">{current.fields.map((field) => <Field key={field.name} label={field.label} value={detailValue(field)} />)}</div>
      )}
    </Card>}
    {tab === "Related" && (current.live
      ? <RelatedLists objectName={obj} recordId={id} recordName={String(current.row.name || "")} />
      : schema[obj]?.rel
        ? <div style={{ display: "grid", gap: 16 }}>{schema[obj].rel.map((name) => { const related = schema[name]; return <Card key={name} o title={pluralLabel(related.label)}><DataTable base={"/objects/" + name} cols={related.fields.slice(0, 4).map((field) => ({ k: field.k, label: field.label, type: field.type }))} rows={(records[name] || []).filter((row) => row.account === current.row.name)} /></Card> })}</div>
        : <p className="sub">This object has no related lists.</p>)}
    {tab === "Activity" && <Card>{activity.map((item) => <p key={item}><Icon n="history" /> {item}</p>)}</Card>}
    <Dialog open={removeOpen} title={"Delete " + current.label.toLowerCase()} onClose={() => setRemoveOpen(false)}>
      <p className="sub">Delete {title}? This cannot be undone.</p>
      {error && <p className="form-error">{error}</p>}
      <div className="modal-actions">
        <Button type="button" onClick={() => setRemoveOpen(false)}>Cancel</Button>
        <Button v="filled" type="button" disabled={saving} onClick={remove}>{saving ? "Deleting…" : "Delete"}</Button>
      </div>
    </Dialog>
  </>
}
