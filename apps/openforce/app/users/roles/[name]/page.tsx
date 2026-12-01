"use client"
import Link from "next/link"
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { loadObjects, type ObjectMeta } from "@/lib/objects"
import { deleteRole, grantFor, loadRoles, nextGrant, saveGrant, type AccessRole } from "@/lib/roles"
import { readToken } from "@/lib/session"
import { Badge, Button, Card, Dialog, Icon, PageHeader } from "@/components/ui"

export default function RoleDetail() {
  const params = useParams<{ name: string }>()
  const router = useRouter()
  const name = params.name
  const [roles, setRoles] = useState<AccessRole[]>([])
  const [objects, setObjects] = useState<ObjectMeta[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState("")
  const [formError, setFormError] = useState("")
  const [remove, setRemove] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancel = false
    Promise.all([loadRoles(readToken()), loadObjects(readToken())]).then(([access, list]) => {
      if (cancel) return
      setRoles(access.roles || [])
      setObjects(list.objects || [])
      setStatus("ready")
    }).catch((err: unknown) => {
      if (cancel) return
      setError(err instanceof Error ? err.message : "Could not load this role.")
      setStatus("error")
    })
    return () => { cancel = true }
  }, [])

  const current = roles.find((item) => item.name === name)

  async function toggleGrant(objectName: string, field: "can_read" | "can_write", value: boolean) {
    if (!current) return
    const previous = roles
    const grant = nextGrant(grantFor(current.grants, objectName), field, value)
    setRoles((list) => list.map((item) => item.name === current.name ? {
      ...item,
      grants: [...item.grants.filter((row) => row.object !== objectName), grant],
    } : item))
    try {
      await saveGrant(readToken(), objectName, current.name, grant)
    } catch (err) {
      setRoles(previous)
      setError(err instanceof Error ? err.message : "Could not save this permission.")
    }
  }

  async function removeRole() {
    if (!current) return
    setSaving(true)
    setFormError("")
    try {
      await deleteRole(readToken(), current.name)
      router.push("/users?view=roles")
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not delete this role.")
      setSaving(false)
    }
  }

  if (status === "loading") return <p className="sub">Loading…</p>
  if (status === "error") return <>
    <Link href="/users?view=roles" className="back-link"><Icon n="arrow_back" /> Roles</Link>
    <p className="form-error">{error}</p>
  </>

  return <>
    <Link href="/users?view=roles" className="back-link"><Icon n="arrow_back" /> Roles</Link>
    {!current ? <Card><p className="empty">This role is not in the workspace.</p></Card> : <>
      <PageHeader title={current.label} sub={current.name === "owner" ? "Full access to the workspace" : current.name === "admin" ? "Can add users and assign roles" : current.builtin ? "Built-in role" : current.name}>
        {current.builtin ? <Badge>Built in</Badge> : <Button type="button" icon="delete" onClick={() => { setFormError(""); setRemove(true) }}>Delete</Button>}
      </PageHeader>
      {error && <p className="form-error">{error}</p>}
      <Card o>
        <p className="sub">{current.name === "owner" ? "The workspace owner can add users, manage roles, and change the schema. This role stays with the owner." : current.name === "admin" ? "Admins can add users and assign roles. Object access is set below." : current.name === "member" ? "New people start as members. Turn on the objects they may use." : "People keep this access only while they are assigned this role."}</p>
        {current.name !== "owner" && <>
        <div className="tw">
          <table className="tbl">
            <thead><tr><th>Object</th><th>Read</th><th>Edit</th></tr></thead>
            <tbody>
              {objects.map((object) => {
                const grant = grantFor(current.grants, object.name)
                return <tr key={object.name}>
                  <td><b>{object.label}</b><small className="sub"> {object.name}</small></td>
                  <td><input className="access-check" type="checkbox" aria-label={`Read ${object.label}`} checked={grant.can_read} onChange={(event) => toggleGrant(object.name, "can_read", event.target.checked)} /></td>
                  <td><input className="access-check" type="checkbox" aria-label={`Edit ${object.label}`} checked={grant.can_write} onChange={(event) => toggleGrant(object.name, "can_write", event.target.checked)} /></td>
                </tr>
              })}
            </tbody>
          </table>
        </div>
        {objects.length === 0 && <div className="empty">This workspace has no objects yet.</div>}
        </>}
      </Card>
    </>}
    <Dialog open={remove} title="Delete role" onClose={() => setRemove(false)}>
      <p className="sub">Delete {current?.label}? This is refused while someone still has the role.</p>
      {formError && <p className="form-error">{formError}</p>}
      <div className="modal-actions">
        <Button type="button" onClick={() => setRemove(false)}>Cancel</Button>
        <Button v="filled" type="button" disabled={saving} onClick={removeRole}>{saving ? "Deleting…" : "Delete role"}</Button>
      </div>
    </Dialog>
  </>
}
