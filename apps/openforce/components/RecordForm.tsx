"use client"
import { FormEvent, useEffect, useId, useState } from "react"
import type { FormField, LookupChoice } from "@/lib/objects"
import {
  blankValues,
  controlKind,
  createRecord,
  formFieldsFromMeta,
  inputKind,
  isOwnerField,
  isRecordId,
  loadMembers,
  loadObject,
  loadRecords,
  payloadFromValues,
  relationObject,
  sampleLookupOptions,
  sampleOwnerOptions,
} from "@/lib/objects"
import { readEmail, readToken } from "@/lib/session"
import { Button, Dialog, Lookup, TextField, lookupCreateLabel } from "./ui"

export function RecordForm({ fields, values, onChange, live = true }: {
  fields: FormField[]
  values: Record<string, string>
  onChange: (name: string, value: string) => void
  live?: boolean
}) {
  const formKey = useId().replace(/:/g, "")
  return (
    <div className="form-grid">
      {fields.map((field) => {
        const id = `${formKey}-${field.name}`
        if (controlKind(field) === "lookup" && (isOwnerField(field) || relationObject(field))) {
          return <LookupControl key={field.name} id={id} field={field} value={values[field.name] ?? ""} onChange={(value) => onChange(field.name, value)} live={live} />
        }
        const kind = inputKind(field.type) === "lookup" ? "text" : inputKind(field.type)
        if (kind === "check") {
          return (
            <label key={field.name} className="field-label" htmlFor={id}>
              {field.label}
              <input id={id} type="checkbox" checked={values[field.name] === "true"} onChange={(event) => onChange(field.name, event.target.checked ? "true" : "false")} />
            </label>
          )
        }
        return (
          <TextField
            key={field.name}
            id={id}
            label={field.label}
            required={field.required}
            placeholder={kind === "select" ? undefined : field.label}
            type={kind === "select" ? undefined : kind}
            options={kind === "select" ? field.options || [] : undefined}
            value={values[field.name] ?? ""}
            onChange={(event) => onChange(field.name, event.target.value)}
          />
        )
      })}
    </div>
  )
}

function LookupControl({ id, field, value, onChange, live }: {
  id: string
  field: FormField
  value: string
  onChange: (value: string) => void
  live: boolean
}) {
  const owner = isOwnerField(field)
  const target = relationObject(field)
  const [options, setOptions] = useState<LookupChoice[]>([])
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [note, setNote] = useState("")
  const [creating, setCreating] = useState(false)
  const [createLabel, setCreateLabel] = useState(field.label)
  const [createFields, setCreateFields] = useState<FormField[]>([])
  const [createValues, setCreateValues] = useState<Record<string, string>>({})
  const [createError, setCreateError] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancel = false
    async function load() {
      if (!live) {
        setOptions(owner ? sampleOwnerOptions() : target ? sampleLookupOptions(target) : [])
        return
      }
      try {
        if (owner) {
          const people = await loadMembers(readToken())
          if (!cancel) setOptions(people)
          return
        }
        if (!target) return
        const list = await loadRecords(readToken(), target)
        if (cancel) return
        const next = (list.records || []).map((record) => {
          const name = record.data?.name
          const industry = record.data?.industry
          const email = record.data?.email
          const label = typeof name === "string" && name ? name : record.id
          const hint = typeof industry === "string" && industry ? industry : typeof email === "string" && email ? email : undefined
          return { id: record.id, label, hint }
        })
        next.sort((a, b) => a.label.localeCompare(b.label))
        setOptions(next)
      } catch {
        if (!cancel) setOptions([])
      }
    }
    load()
    return () => { cancel = true }
  }, [live, owner, target])

  const selected = options.find((option) => option.id === value)
  const display = selected?.label || (value && !isRecordId(value) ? value : "")
  const pending = lookupCreateLabel(options, query)
  const action = pending ? (owner || !target ? `Use “${pending}”` : `Create “${pending}”`) : ""

  function show(next: boolean) {
    setOpen(next)
  }

  function remember(choice: LookupChoice) {
    setOptions((current) => current.some((option) => option.id === choice.id) ? current : [...current, choice].sort((a, b) => a.label.localeCompare(b.label)))
  }

  function choose(option: LookupChoice) {
    onChange(option.id)
    setQuery("")
    setOpen(false)
    setNote("")
  }

  function clear() {
    onChange("")
    setQuery("")
    setOpen(false)
  }

  async function create() {
    const text = lookupCreateLabel(options, query)
    if (!text) return
    setOpen(false)
    setQuery("")
    setNote("")
    if (owner || !target || !live) {
      remember({ id: text, label: text })
      onChange(text)
      return
    }
    try {
      const meta = await loadObject(readToken(), target)
      const nextFields = formFieldsFromMeta(meta)
      const nextValues = blankValues(nextFields, readEmail())
      if (nextFields.some((item) => item.name === "name")) nextValues.name = text
      setCreateFields(nextFields)
      setCreateValues(nextValues)
      setCreateLabel(meta.label || field.label)
      setCreateError("")
      setCreating(true)
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not open the new record.")
    }
  }

  async function saveCreate(event: FormEvent) {
    event.preventDefault()
    event.stopPropagation()
    if (!target) return
    const missing = createFields.find((item) => item.required && !(createValues[item.name] || "").trim())
    if (missing) {
      setCreateError(`${missing.label} is required.`)
      return
    }
    setSaving(true)
    setCreateError("")
    try {
      const saved = await createRecord(readToken(), target, payloadFromValues(createFields, createValues))
      const name = saved.data?.name
      const industry = saved.data?.industry
      const label = typeof name === "string" && name ? name : textOr(createValues.name, saved.id)
      remember({ id: saved.id, label, hint: typeof industry === "string" ? industry : undefined })
      onChange(saved.id)
      setCreating(false)
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "request failed")
    } finally {
      setSaving(false)
    }
  }

  return <>
    <Lookup
      id={id}
      label={field.label}
      value={value}
      display={display}
      query={query}
      open={open}
      options={options}
      createLabel={action}
      onQuery={setQuery}
      onOpen={show}
      onSelect={choose}
      onCreate={create}
      onClear={clear}
    />
    {note && <p className="form-error full">{note}</p>}
    <Dialog open={creating} wide title={"New " + createLabel} onClose={() => setCreating(false)}>
      <form onSubmit={saveCreate}>
        <p className="sub">The same fields appear on the record page. Saving selects it here.</p>
        <RecordForm fields={createFields} values={createValues} onChange={(name, next) => setCreateValues((current) => ({ ...current, [name]: next }))} live={live} />
        {createError && <p className="form-error">{createError}</p>}
        <div className="modal-actions">
          <Button type="button" onClick={() => setCreating(false)}>Cancel</Button>
          <Button v="filled" type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
        </div>
      </form>
    </Dialog>
  </>
}

function textOr(value: string | undefined, fallback: string) {
  const text = (value || "").trim()
  return text || fallback
}
