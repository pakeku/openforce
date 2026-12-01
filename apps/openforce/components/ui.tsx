"use client"
import Link from "next/link"
import type { ButtonHTMLAttributes, ReactNode } from "react"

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
  if (t === "Currency") return <>{"$" + Number(v).toLocaleString()}</>
  if (t === "Picklist") return <Badge tone={tone(String(v))}>{v}</Badge>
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
