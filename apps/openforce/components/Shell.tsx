"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"
import { initials, loadProfile } from "@/lib/people"
import { clearToken, readEmail, readName, readNameRevision, readToken, saveEmail, saveName, watchName } from "@/lib/session"
import { Icon } from "./ui"

const groups: { label: string; items: [string, string, string][] }[] = [
  { label: "Workspace", items: [["/dashboard", "dashboard", "Dashboard"], ["/objects/accounts", "apartment", "Accounts"], ["/objects/contacts", "group", "Contacts"], ["/objects/opportunities", "paid", "Opportunities"], ["/flows", "account_tree", "Flows"]] },
  { label: "Build", items: [["/schemas", "schema", "Schema Builder"], ["/integrations", "hub", "Integrations"], ["/components", "widgets", "Component Library"]] },
  { label: "Administration", items: [["/users", "manage_accounts", "Users & roles"], ["/admin", "admin_panel_settings", "Administration"], ["/account", "account_circle", "My account"]] },
]

const compactQuery = "(max-width: 800px)"

export default function Shell({ children }: { children: ReactNode }) {
  const p = usePathname()
  const [hidden, setHidden] = useState(false)
  const [compact, setCompact] = useState(false)
  const [modal, setModal] = useState(false)
  const [person, setPerson] = useState("")
  const open = compact ? modal : !hidden

  useEffect(() => {
    const media = window.matchMedia(compactQuery)
    const apply = () => setCompact(media.matches)
    apply()
    media.addEventListener("change", apply)
    setHidden(localStorage.getItem("openforce.nav") === "hidden")
    return () => media.removeEventListener("change", apply)
  }, [])

  useEffect(() => {
    let cancel = false
    const show = () => setPerson(readName() || readEmail())
    show()
    const stop = watchName(show)
    const token = readToken()
    const revision = readNameRevision()
    if (token) {
      loadProfile(token).then((profile) => {
        if (cancel || readNameRevision() !== revision) return
        saveName(profile.name)
        saveEmail(profile.email)
      }).catch(() => {})
    }
    return () => {
      cancel = true
      stop()
    }
  }, [])

  function toggleNav() {
    if (window.matchMedia(compactQuery).matches) {
      setModal((current) => !current)
      return
    }
    setModal(false)
    setHidden((current) => {
      const next = !current
      localStorage.setItem("openforce.nav", next ? "hidden" : "open")
      return next
    })
  }

  function signOut() {
    clearToken()
    window.location.assign("/login")
  }

  return (
    <div className={"shell" + (hidden ? " nav-hidden" : "") + (compact && modal ? " drawer-open" : "")}>
      <header className="top">
        <button type="button" className="nav-icon" aria-label={open ? "Hide navigation" : "Show navigation"} aria-expanded={open} aria-controls="workspace-nav" onClick={toggleNav}>
          <Icon n={open ? "menu_open" : "menu"} />
        </button>
        <label className="search"><Icon n="search" /><input placeholder="Search records, flows and settings" /></label>
        <Link className="avatar" href="/account" title={person || "My account"} aria-label={person || "My account"}>{person ? initials(person) : ""}</Link>
        <button type="button" className="scrim" aria-label="Close navigation" onClick={() => setModal(false)} />
      </header>
      <aside id="workspace-nav" className="side">
        <div className="side-scroll" onClick={() => { if (window.matchMedia(compactQuery).matches) setModal(false) }}>
          {groups.map((g) => <div className="nav-group" key={g.label}><div className="nav-label">{g.label}</div>{g.items.map(([h, i, l]) => <Link key={h} href={h} className={"nav" + (p === h || p.startsWith(h + "/") ? " on" : "")}><Icon n={i} />{l}</Link>)}</div>)}
        </div>
        <div className="side-foot">
          <Link href="/dashboard" className="logo"><Icon n="cloud" />Openforce</Link>
          <div className="side-status"><span className="status-dot" /> All systems operational</div>
          <button type="button" className="sign-out" onClick={signOut}>Sign out</button>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  )
}
