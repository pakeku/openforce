"use client"
import Link from "next/link"
import { FormEvent, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { inviteMember, listMembers, loadProfile, memberCounts, membersCsv, roleLabel, visibleMembers, initials, type Member, type MemberTab } from "@/lib/people"
import { assignRole, createRole, loadRoles, type AccessRole } from "@/lib/roles"
import { apiName, validApiName } from "@/lib/schema"
import { readToken } from "@/lib/session"
import { Badge, Button, Card, Dialog, PageHeader, SearchBox, Segmented } from "@/components/ui"

const tabs: MemberTab[] = ["All users", "Owners", "Members"]

export default function Users() {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [tab, setTab] = useState<MemberTab>("All users")
  const [view, setView] = useState("")
  const [members, setMembers] = useState<Member[]>([])
  const [roles, setRoles] = useState<AccessRole[]>([])
  const [role, setRole] = useState("")
  const [you, setYou] = useState("")
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState("")
  const [open, setOpen] = useState(false)
  const [roleOpen, setRoleOpen] = useState(false)
  const [roleLabelInput, setRoleLabelInput] = useState("")
  const [roleName, setRoleName] = useState("")
  const [roleTouched, setRoleTouched] = useState(false)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [formError, setFormError] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setView(new URLSearchParams(window.location.search).get("view") === "roles" ? "Roles" : "People")
  }, [])

  useEffect(() => {
    let cancel = false
    const token = readToken()
    Promise.all([listMembers(token), loadProfile(token).catch(() => null)]).then(([list, profile]) => {
      if (cancel) return
      setMembers(list.members || [])
      if (profile) {
        setRole(profile.role)
        setYou(profile.email)
      }
      setStatus("ready")
    }).catch((err: unknown) => {
      if (cancel) return
      setError(err instanceof Error ? err.message : "Could not load users.")
      setStatus("error")
    })
    return () => { cancel = true }
  }, [])

  useEffect(() => {
    if (role !== "owner" && role !== "admin") return
    let cancel = false
    loadRoles(readToken()).then((access) => {
      if (!cancel) setRoles(access.roles || [])
    }).catch((err: unknown) => {
      if (!cancel) setError(err instanceof Error ? err.message : "Could not load roles.")
    })
    return () => { cancel = true }
  }, [role])

  const labels = useMemo(() => Object.fromEntries(roles.map((item) => [item.name, item.label])), [roles])
  const counts = memberCounts(members)
  const visible = useMemo(() => visibleMembers(members, tab, query, labels), [members, tab, query, labels])

  function show(next: string) {
    setView(next)
    router.replace(next === "Roles" ? "/users?view=roles" : "/users")
  }

  function exportCsv() {
    const file = new Blob([membersCsv(visible)], { type: "text/csv" })
    const url = URL.createObjectURL(file)
    const link = document.createElement("a")
    link.href = url
    link.download = "users.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  async function invite(event: FormEvent) {
    event.preventDefault()
    setFormError("")
    if ([...password].length < 8) {
      setFormError("Password must be at least 8 characters.")
      return
    }
    setSaving(true)
    try {
      await inviteMember(readToken(), { name: name.trim(), email: email.trim(), password })
      const list = await listMembers(readToken())
      setMembers(list.members || [])
      setOpen(false)
      setName("")
      setEmail("")
      setPassword("")
      setTab("Members")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not add this user."
      setFormError(message === "forbidden" ? "Only the workspace owner can add people." : message)
    } finally {
      setSaving(false)
    }
  }

  async function changeRole(member: Member, next: string) {
    setError("")
    const previous = member.role
    setMembers((list) => list.map((item) => item.email === member.email ? { ...item, role: next } : item))
    try {
      const saved = await assignRole(readToken(), member.email, next)
      setMembers((list) => list.map((item) => item.email === saved.email ? { ...item, role: saved.role } : item))
    } catch (err) {
      setMembers((list) => list.map((item) => item.email === member.email ? { ...item, role: previous } : item))
      setError(err instanceof Error ? err.message : "Could not change this role.")
    }
  }

  async function addRole(event: FormEvent) {
    event.preventDefault()
    setFormError("")
    if (!validApiName(roleName)) {
      setFormError("Use a lowercase API name, starting with a letter. Underscores are allowed.")
      return
    }
    setSaving(true)
    try {
      await createRole(readToken(), { name: roleName, label: roleLabelInput.trim() })
      router.push(`/users/roles/${roleName}`)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create this role.")
      setSaving(false)
    }
  }

  if (status === "error") return <p className="form-error">{error}</p>
  if (status === "loading" || view === "") return <p className="sub">Loading…</p>

  return <>
    <PageHeader title="Users & roles" sub={view === "Roles" ? "Roles decide which objects a person can read and edit" : "People who can sign in to this workspace"}>
      {view === "People" && <Button icon="download" type="button" onClick={exportCsv}>Export</Button>}
      {(role === "owner" || role === "admin") && view === "People" && <Button v="filled" icon="person_add" type="button" onClick={() => { setFormError(""); setOpen(true) }}>Add user</Button>}
      {role === "owner" && view === "Roles" && <Button v="filled" icon="add" type="button" onClick={() => { setFormError(""); setRoleLabelInput(""); setRoleName(""); setRoleTouched(false); setRoleOpen(true) }}>New role</Button>}
    </PageHeader>
    {(role === "owner" || role === "admin") && <div className="toolbar"><Segmented items={["People", "Roles"]} value={view} onChange={show} label="Users or roles" /></div>}
    {error && <p className="form-error">{error}</p>}
    {view === "People" ? (
      <Card o>
        <div className="toolbar">
          <div className="tabs" style={{ margin: 0 }}>
            {tabs.map((item) => (
              <button key={item} type="button" className={tab === item ? "on" : ""} onClick={() => setTab(item)}>{item} ({counts[item]})</button>
            ))}
          </div>
          <SearchBox value={query} onChange={setQuery} placeholder="Search users" />
        </div>
        <div className="tw">
          <table className="tbl">
            <thead><tr><th>User</th><th>Role</th></tr></thead>
            <tbody>
              {visible.map((member) => {
                const locked = (role !== "owner" && role !== "admin") || member.role === "owner" || member.role === "service"
                return <tr key={member.email}>
                  <td>
                    <div className="user-cell">
                      <span className="user-avatar">{initials(member.name)}</span>
                      <span><b>{member.name}</b><small>{member.email}</small></span>
                    </div>
                  </td>
                  <td>
                    {locked ? <Badge tone={member.role === "owner" ? "ok" : undefined}>{roleLabel(member.role, labels)}</Badge> : (
                      <select className="role-select" aria-label={`Role for ${member.name}`} value={member.role} onChange={(event) => changeRole(member, event.target.value)}>
                        {roles.length === 0 && <option value={member.role}>{roleLabel(member.role, labels)}</option>}
                        {roles.filter((item) => item.name !== "owner" && item.name !== "service").map((item) => <option key={item.name} value={item.name}>{item.label}</option>)}
                        {roles.length > 0 && !roles.some((item) => item.name === member.role) && <option value={member.role}>{roleLabel(member.role, labels)}</option>}
                      </select>
                    )}
                    {member.email === you && <> <Badge tone="in">You</Badge></>}
                  </td>
                </tr>
              })}
            </tbody>
          </table>
        </div>
        {visible.length === 0 && <div className="empty">No users match your search.</div>}
      </Card>
    ) : (
      <Card o>
        <div className="tw">
          <table className="tbl">
            <thead><tr><th>Role</th><th>API name</th><th>Access</th></tr></thead>
            <tbody>
              {roles.map((item) => {
                const access = item.grants.filter((grant) => grant.can_read || grant.can_write).length
                const accessLabel = item.name === "owner" ? "Full access" : item.name === "admin" ? (access === 0 ? "Can add users" : `Can add users · ${access} ${access === 1 ? "object" : "objects"}`) : (access === 0 ? "No objects" : `${access} ${access === 1 ? "object" : "objects"}`)
                return <tr key={item.name} className="click-row" onClick={() => router.push(`/users/roles/${item.name}`)}>
                  <td>
                    <Link className="row-link" href={`/users/roles/${item.name}`} onClick={(event) => event.stopPropagation()}>{item.label}</Link>
                    {item.builtin && <> <Badge>Built in</Badge></>}
                  </td>
                  <td>{item.name}</td>
                  <td>{accessLabel}</td>
                </tr>
              })}
            </tbody>
          </table>
        </div>
        {roles.length === 0 && <div className="empty">No roles yet.</div>}
      </Card>
    )}
    <Dialog open={open} title="Add a user" onClose={() => setOpen(false)}>
      <form onSubmit={invite}>
        <p className="sub">They can sign in with this email and password. They start as a member, and you can assign another role afterward.</p>
        <label className="field-label">Full name
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Alex Morgan" required />
        </label>
        <label className="field-label">Email address
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="alex@company.com" autoComplete="off" required />
        </label>
        <label className="field-label">Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required />
        </label>
        {formError && <p className="form-error">{formError}</p>}
        <div className="modal-actions">
          <Button type="button" onClick={() => setOpen(false)}>Cancel</Button>
          <Button v="filled" type="submit" disabled={saving}>{saving ? "Saving…" : "Add user"}</Button>
        </div>
      </form>
    </Dialog>
    <Dialog open={roleOpen} title="New role" onClose={() => setRoleOpen(false)}>
      <form onSubmit={addRole}>
        <label className="field-label">Label
          <input value={roleLabelInput} onChange={(event) => {
            const label = event.target.value
            setRoleLabelInput(label)
            if (!roleTouched) setRoleName(apiName(label))
          }} required />
        </label>
        <label className="field-label">API name
          <input value={roleName} onChange={(event) => { setRoleTouched(true); setRoleName(event.target.value.trim()) }} required />
        </label>
        {formError && <p className="form-error">{formError}</p>}
        <div className="modal-actions">
          <Button type="button" onClick={() => setRoleOpen(false)}>Cancel</Button>
          <Button v="filled" type="submit" disabled={saving}>{saving ? "Saving…" : "Create role"}</Button>
        </div>
      </form>
    </Dialog>
  </>
}
