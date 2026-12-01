"use client"
import { useState } from "react"
import { Badge, Button, Card, Dialog, Lookup, Segmented, TextField, lookupCreateLabel, type LookupOption } from "./ui"

export function ControlPreview({ section }: { section: string }) {
  const [scope, setScope] = useState("All")
  const [name, setName] = useState("Acme Corp")
  const [industry, setIndustry] = useState("Technology")
  const [open, setOpen] = useState(false)
  const [accountId, setAccountId] = useState("acme")
  const [accountQuery, setAccountQuery] = useState("")
  const [accountOpen, setAccountOpen] = useState(false)
  const [accounts, setAccounts] = useState<LookupOption[]>([
    { id: "acme", label: "Acme Corp", hint: "Customer" },
    { id: "globex", label: "Globex", hint: "Prospect" },
    { id: "initech", label: "Initech", hint: "Customer" },
  ])

  if (section === "Buttons") {
    return <>
      <div className="library-intro"><Badge>ACTIONS</Badge><h2>Buttons</h2><p className="sub">One button for every page. The filled variant is the primary action.</p></div>
      <div className="component-showcase">
        <Card o title="Preview">
          <div className="showcase-row"><Button>Secondary</Button><Button v="filled">Primary</Button></div>
          <div className="showcase-row"><Button icon="add">Add item</Button><Button v="filled" icon="add">New record</Button></div>
        </Card>
        <Card o title="Usage"><pre className="code-sample">{`<Button>Cancel</Button>\n<Button v="filled" icon="add">New Account</Button>`}</pre></Card>
      </div>
    </>
  }

  if (section === "Inputs") {
    return <>
      <div className="library-intro"><Badge>FORMS</Badge><h2>Inputs</h2><p className="sub">Text fields, lookups, picklists, and the scope switch. List pages and record pages use these same controls.</p></div>
      <div className="component-showcase">
        <Card o title="Preview">
          <TextField label="Account name" value={name} onChange={(event) => setName(event.target.value)} />
          <Lookup
            id="preview-account"
            label="Account"
            value={accountId}
            display={accounts.find((item) => item.id === accountId)?.label || ""}
            query={accountQuery}
            open={accountOpen}
            options={accounts}
            createLabel={lookupCreateLabel(accounts, accountQuery) ? `Create “${lookupCreateLabel(accounts, accountQuery)}”` : ""}
            onQuery={setAccountQuery}
            onOpen={(next) => { if (next && !accountOpen) setAccountQuery(""); setAccountOpen(next) }}
            onSelect={(option) => { setAccountId(option.id); setAccountQuery(""); setAccountOpen(false) }}
            onCreate={() => {
              const label = lookupCreateLabel(accounts, accountQuery)
              if (!label) return
              const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-")
              setAccounts((current) => [...current, { id, label }])
              setAccountId(id)
              setAccountQuery("")
              setAccountOpen(false)
            }}
            onClear={() => { setAccountId(""); setAccountQuery(""); setAccountOpen(false) }}
          />
          <TextField label="Industry" options={["Technology", "Retail", "Pharma", "Finance"]} value={industry} onChange={(event) => setIndustry(event.target.value)} />
          <div className="showcase-row"><Segmented items={["All", "Mine"]} value={scope} onChange={setScope} label="Record scope" /></div>
        </Card>
        <Card o title="Usage"><pre className="code-sample">{`<Lookup label="Account" options={accounts} onSelect={choose} onCreate={create} />\n<Segmented items={["All", "Mine"]} value={scope} onChange={setScope} />`}</pre></Card>
      </div>
    </>
  }

  return <>
    <div className="library-intro"><Badge>FEEDBACK</Badge><h2>Dialog</h2><p className="sub">Create and delete use this dialog. The fields inside it are the record form.</p></div>
    <div className="component-showcase">
      <Card o title="Preview">
        <Button v="filled" onClick={() => setOpen(true)}>Open dialog</Button>
        <Dialog open={open} title="New account" onClose={() => setOpen(false)}>
          <p className="sub">The same dialog wraps the shared record form.</p>
          <div className="modal-actions"><Button type="button" onClick={() => setOpen(false)}>Close</Button></div>
        </Dialog>
      </Card>
      <Card o title="Usage"><pre className="code-sample">{`<Dialog open={open} title="New account" onClose={close}>\n  <RecordForm fields={fields} values={values} onChange={setValue} />\n</Dialog>`}</pre></Card>
    </div>
  </>
}
