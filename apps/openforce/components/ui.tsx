"use client"
import Link from "next/link"
import { createPortal } from "react-dom"
import { useRef, type ButtonHTMLAttributes, ChangeEvent, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react"

export type Row = { id: string; [key: string]: string | number | undefined }
export type Column = { k: string; label: string; type?: string }

export function Icon({ n }: { n: string }) {
  return <i className="ms">{n}</i>
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { v?: string; icon?: string }

export function Button({ v, icon, children, ...p }: ButtonProps) {
  return <button className={"btn" + (v === "filled" ? " f" : "")} {...p}>{icon && <Icon n={icon} />}{children}</button>
}

export function Badge({ tone, children }: { tone?: string; children: ReactNode }) {
  return <span className={"badge " + (tone || "")}>{children}</span>
}

const tones: Record<string, string> = { Customer: "ok", "Closed Won": "ok", Active: "ok", Prospect: "in", Negotiation: "wn", Proposal: "wn", Inactive: "er" }
export const tone = (v: string) => tones[v]

export function Val({ v, t }: { v: ReactNode; t?: string }) {
  if (v == null || v === "") return null
  const kind = (t || "").toLowerCase()
  if (kind === "currency" || kind === "number") {
    const number = Number(v)
    if (!Number.isFinite(number)) return <>{v}</>
    return <>{kind === "currency" ? "$" + number.toLocaleString() : number.toLocaleString()}</>
  }
  if (kind === "picklist" || kind === "enum") return <Badge tone={tone(String(v))}>{v}</Badge>
  return <>{v}</>
}

export function Card({ title, action, children, o }: { title?: ReactNode; action?: ReactNode; children: ReactNode; o?: boolean }) {
  return <section className={"card" + (o ? " o" : "")}>{title && <h3>{title}{action}</h3>}{children}</section>
}

export function PageHeader({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return <div className="ph"><div><h1>{title}</h1><div className="sub">{sub}</div></div><div>{children}</div></div>
}

export function Stat({ label, value, icon, delta }: { label: string; value: ReactNode; icon: string; delta: number }) {
  return <Card><div className="stat"><span className="sub"><Icon n={icon} /> {label}</span><b>{value}</b><Badge tone={delta < 0 ? "er" : "ok"}>{delta > 0 ? "+" : ""}{delta}%</Badge></div></Card>
}

export function Tabs({ tabs, value, onChange }: { tabs: string[]; value: string; onChange: (tab: string) => void }) {
  return <div className="tabs">{tabs.map((t) => <button key={t} className={t === value ? "on" : ""} onClick={() => onChange(t)}>{t}</button>)}</div>
}

export function Chips({ items, value, onChange }: { items: string[]; value: string; onChange: (item: string) => void }) {
  return <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{items.map((t) => <button key={t} className={"chip" + (t === value ? " on" : "")} onClick={() => onChange(t)}>{t}</button>)}</div>
}

export function Field({ label, value }: { label: string; value: ReactNode }) {
  return <div><small>{label}</small>{value}</div>
}

export function segmentIndex(items: string[], value: string) {
  const index = items.indexOf(value)
  return index < 0 ? 0 : index
}

export function Segmented({ items, value, onChange, label }: { items: string[]; value: string; onChange: (value: string) => void; label?: string }) {
  const index = segmentIndex(items, value)
  return (
    <div className="segmented" role="group" aria-label={label} style={{ ["--n" as string]: items.length, ["--i" as string]: index }}>
      <span className="segmented-thumb" aria-hidden="true" />
      {items.map((item) => (
        <button key={item} type="button" aria-pressed={item === value} onClick={() => onChange(item)}>{item}</button>
      ))}
    </div>
  )
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement> & SelectHTMLAttributes<HTMLSelectElement>, "onChange"> & {
  label: string
  options?: string[]
  onChange?: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void
}

export function TextField({ label, options, id, onChange, ...p }: TextFieldProps) {
  const fieldId = id || `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
  return (
    <label className="field-label" htmlFor={fieldId}>
      {label}
      {options ? (
        <select id={fieldId} value={p.value} required={p.required} disabled={p.disabled} onChange={onChange}>
          <option value="">Select</option>
          {options.map((option) => <option key={option}>{option}</option>)}
        </select>
      ) : (
        <input id={fieldId} onChange={onChange} {...p} />
      )}
    </label>
  )
}

export function Dialog({ open, title, onClose, children, wide }: { open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  if (!open) return null
  const node = (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={"modal" + (wide ? " wide" : "")} role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <div className="modal-head"><h2>{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><Icon n="close" /></button></div>
        {children}
      </div>
    </div>
  )
  if (typeof document === "undefined") return node
  return createPortal(node, document.body)
}

export type LookupOption = { id: string; label: string; hint?: string }

export function lookupMatches(options: LookupOption[], query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return options
  return options.filter((option) => option.label.toLowerCase().includes(needle) || (option.hint || "").toLowerCase().includes(needle))
}

export function lookupCreateLabel(options: LookupOption[], query: string) {
  const text = query.trim()
  if (!text) return ""
  const exact = options.some((option) => option.label.toLowerCase() === text.toLowerCase() || option.id.toLowerCase() === text.toLowerCase())
  return exact ? "" : text
}

export function Lookup({ id, label, value, display, query, open, options, createLabel, onQuery, onOpen, onSelect, onCreate, onClear }: {
  id: string
  label: string
  value: string
  display: string
  query: string
  open: boolean
  options: LookupOption[]
  createLabel?: string
  onQuery: (value: string) => void
  onOpen: (open: boolean) => void
  onSelect: (option: LookupOption) => void
  onCreate: () => void
  onClear: () => void
}) {
  const matches = lookupMatches(options, query)
  const listId = `${id}-list`
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  function cancelClose() {
    if (closeTimer.current) clearTimeout(closeTimer.current)
  }
  return (
    <div className={"lookup field-label full" + (open ? " open" : "")}>
      <label htmlFor={id}>{label}</label>
      <div className="lookup-control">
        <div className="lookup-input">
          <input
            id={id}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            autoComplete="off"
            placeholder={"Search " + label.toLowerCase()}
            value={open ? query : display}
            onFocus={() => { cancelClose(); onQuery(""); onOpen(true) }}
            onChange={(event) => { onQuery(event.target.value); onOpen(true) }}
            onBlur={() => {
              cancelClose()
              closeTimer.current = setTimeout(() => onOpen(false), 150)
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault()
                onQuery("")
                onOpen(false)
              }
              if (event.key === "Enter") {
                event.preventDefault()
                if (matches.length === 1) onSelect(matches[0])
                else if (createLabel) onCreate()
              }
            }}
          />
          {value && <button type="button" className="icon-btn lookup-clear" aria-label={"Clear " + label} onMouseDown={(event) => event.preventDefault()} onClick={onClear}><Icon n="close" /></button>}
        </div>
        {open && (
          <ul id={listId} role="listbox" className="lookup-menu" aria-label={label}>
            {matches.map((option) => (
              <li key={option.id}>
                <button type="button" role="option" className="lookup-option" onMouseDown={(event) => event.preventDefault()} onClick={() => onSelect(option)}>
                  <span>{option.label}{option.hint && <small>{option.hint}</small>}</span>
                </button>
              </li>
            ))}
            {createLabel && (
              <li>
                <button type="button" className="lookup-create" onMouseDown={(event) => event.preventDefault()} onClick={onCreate}><Icon n="add" />{createLabel}</button>
              </li>
            )}
            {matches.length === 0 && !createLabel && <li className="lookup-empty">{query.trim() ? "No matches" : "Nothing here yet"}</li>}
          </ul>
        )}
      </div>
    </div>
  )
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <label className="search" style={{ height: 40, maxWidth: 320 }}><Icon n="search" /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} /></label>
}

export function DataTable({ cols, rows, base }: { cols: Column[]; rows: Row[]; base?: string }) {
  return <div className="tw"><table className="tbl"><thead><tr>{cols.map((c) => <th key={c.k}>{c.label}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.id}>{cols.map((c, i) => <td key={c.k}>{i === 0 && base ? <Link href={`${base}/${r.id}`} style={{ color: "var(--pri)" }}>{r[c.k]}</Link> : <Val v={r[c.k]} t={c.type} />}</td>)}</tr>)}</tbody></table></div>
}

export function Bars({ data }: { data: { l: string; v: number }[] }) {
  const m = Math.max(...data.map((d) => d.v))
  return <div style={{ display: "grid", gap: 10 }}>{data.map((d) => <div key={d.l} style={{ display: "grid", gridTemplateColumns: "100px 1fr 40px", alignItems: "center", gap: 8 }}><span className="sub">{d.l}</span><div style={{ background: "var(--sf2)", borderRadius: 8, height: 16 }}><div style={{ width: (d.v / m) * 100 + "%", height: "100%", borderRadius: 8, background: "var(--pri)" }} /></div><b>{d.v}</b></div>)}</div>
}

export function Donut({ data }: { data: { l: string; v: number }[] }) {
  const t = data.reduce((a, d) => a + d.v, 0)
  const C = ["#0b57d0", "#1e8e3e", "#f9ab00", "#d93025"]
  let o = 0
  return <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}><svg viewBox="0 0 42 42" width="140"><circle cx="21" cy="21" r="15.9" fill="none" stroke="#e9eef6" strokeWidth="6" />{data.map((d, i) => { const p = d.v / t * 100; const e = <circle key={d.l} cx="21" cy="21" r="15.9" fill="none" stroke={C[i % 4]} strokeWidth="6" strokeDasharray={`${p} ${100 - p}`} strokeDashoffset={25 - o} />; o += p; return e })}</svg><div>{data.map((d, i) => <div key={d.l}><span style={{ color: C[i % 4] }}>●</span> {d.l}: {d.v}%</div>)}</div></div>
}
