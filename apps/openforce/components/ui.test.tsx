import assert from "node:assert/strict"
import test from "node:test"
import { renderToStaticMarkup } from "react-dom/server"
import { accountRole, initials, memberCounts, membersCsv, visibleMembers } from "../lib/people"
import { grantFor, nextGrant } from "../lib/roles"
import { apiName, optionList, relatedNames, relationEdges, validApiName } from "../lib/schema"
import { applyNames, isOwnerField, payloadFromValues, pluralLabel, relationObject } from "../lib/objects"
import { RecordForm } from "./RecordForm"
import { Button, Dialog, Lookup, Segmented, TextField, lookupCreateLabel, lookupMatches, segmentIndex } from "./ui"

test("segmentIndex picks the selected item and falls back to the first", () => {
  assert.equal(segmentIndex(["All", "Mine"], "Mine"), 1)
  assert.equal(segmentIndex(["All", "Mine"], "Missing"), 0)
})

test("Button marks the filled action and keeps its icon", () => {
  const html = renderToStaticMarkup(<Button v="filled" icon="add">New Account</Button>)
  assert.match(html, /class="btn f"/)
  assert.match(html, />add</)
  assert.match(html, /New Account/)
  const plain = renderToStaticMarkup(<Button>Cancel</Button>)
  assert.match(plain, /class="btn"/)
  assert.doesNotMatch(plain, /class="btn f"/)
})

test("TextField renders an input and a picklist from the same component", () => {
  const input = renderToStaticMarkup(<TextField label="Account Name" value="Acme" onChange={() => {}} />)
  assert.match(input, /for="field-account-name"/)
  assert.match(input, /Account Name/)
  assert.match(input, /value="Acme"/)
  assert.match(input, /<input /)

  const select = renderToStaticMarkup(<TextField label="Industry" options={["Technology", "Retail"]} value="Retail" onChange={() => {}} />)
  assert.match(select, /<select /)
  assert.match(select, /Technology/)
  assert.match(select, /selected="">Retail/)
})

test("Segmented is one rounded group and the thumb follows the selection", () => {
  const html = renderToStaticMarkup(<Segmented items={["All", "Mine"]} value="Mine" onChange={() => {}} label="Record scope" />)
  assert.match(html, /role="group"/)
  assert.match(html, /aria-label="Record scope"/)
  assert.match(html, /class="segmented-thumb"/)
  assert.match(html, /--i:\s*1/)
  assert.match(html, /--n:\s*2/)
  assert.match(html, /aria-pressed="true"/)
  assert.match(html, /aria-pressed="false"/)
  assert.match(html, />All</)
  assert.match(html, />Mine</)
})

test("Dialog stays out of the page until it is open", () => {
  assert.equal(renderToStaticMarkup(<Dialog open={false} title="New account" onClose={() => {}}>Body</Dialog>), "")
  const html = renderToStaticMarkup(<Dialog open title="New account" onClose={() => {}}>Body</Dialog>)
  assert.match(html, /role="dialog"/)
  assert.match(html, /aria-modal="true"/)
  assert.match(html, /aria-label="New account"/)
  assert.match(html, /aria-label="Close"/)
  assert.match(html, /Body/)
})

test("RecordForm uses the same fields a list and a record share", () => {
  const html = renderToStaticMarkup(
    <RecordForm
      fields={[
        { name: "name", label: "Account Name", type: "text", required: true },
        { name: "industry", label: "Industry", type: "enum", options: ["Technology"] },
        { name: "revenue", label: "Annual Revenue", type: "currency" },
      ]}
      values={{ name: "Acme", industry: "Technology", revenue: "1200000" }}
      onChange={() => {}}
    />
  )
  assert.match(html, /Account Name/)
  assert.match(html, /required/)
  assert.match(html, /Industry/)
  assert.match(html, /<select /)
  assert.match(html, /Annual Revenue/)
  assert.match(html, /type="number"/)
})

test("plural labels stay regular for the standard objects", () => {
  assert.equal(pluralLabel("Account"), "Accounts")
  assert.equal(pluralLabel("Opportunity"), "Opportunities")
})

test("lookup filters the list and offers create only when nothing matches exactly", () => {
  const options = [
    { id: "1", label: "Northwind", hint: "Customer" },
    { id: "2", label: "Acme" },
  ]
  assert.deepEqual(lookupMatches(options, "cust").map((option) => option.id), ["1"])
  assert.equal(lookupMatches(options, "  ").length, 2)
  assert.equal(lookupCreateLabel(options, "northwind"), "")
  assert.equal(lookupCreateLabel(options, "  Hooli "), "Hooli")
  assert.equal(lookupCreateLabel(options, " "), "")

  const html = renderToStaticMarkup(
    <Lookup
      id="account"
      label="Account"
      value=""
      display=""
      query="Nor"
      open
      options={options}
      createLabel={'Create “Nor”'}
      onQuery={() => {}}
      onOpen={() => {}}
      onSelect={() => {}}
      onCreate={() => {}}
      onClear={() => {}}
    />
  )
  assert.match(html, /role="combobox"/)
  assert.match(html, /role="listbox"/)
  assert.match(html, /aria-autocomplete="list"/)
  assert.match(html, /Northwind/)
  assert.match(html, /Customer/)
  assert.doesNotMatch(html, />Acme</)
  assert.match(html, /class="lookup-create"/)
  assert.match(html, /type="button"/)
  assert.match(html, /Create “Nor”/)
})

test("RecordForm looks up an account instead of accepting a typed name", () => {
  const html = renderToStaticMarkup(
    <RecordForm
      live={false}
      fields={[
        { name: "account", label: "Account", type: "relation", to: "accounts" },
        { name: "owner", label: "Owner", type: "text" },
      ]}
      values={{ account: "", owner: "" }}
      onChange={() => {}}
    />
  )
  assert.match(html, /Account/)
  assert.match(html, /Owner/)
  assert.equal(html.match(/role="combobox"/g)?.length, 2)
  assert.doesNotMatch(html, /<input[^>]*type="text"/)
})

test("relation values stay record ids and lists show the related name", () => {
  assert.equal(relationObject({ name: "account", label: "Account", type: "relation", to: "accounts" }), "accounts")
  assert.equal(relationObject({ name: "owner", label: "Owner", type: "text" }), null)
  assert.equal(isOwnerField({ name: "owner", label: "Owner", type: "text" }), true)
  assert.deepEqual(payloadFromValues(
    [{ name: "account", label: "Account", type: "relation", to: "accounts" }],
    { account: "5ee51910-beda-412d-a82f-6ff3822e0084" }
  ), { account: "5ee51910-beda-412d-a82f-6ff3822e0084" })
  assert.deepEqual(payloadFromValues(
    [{ name: "account", label: "Account", type: "relation", to: "accounts" }],
    { account: "  " }
  ), { account: null })
  assert.deepEqual(applyNames(
    [{ id: "c1", name: "Ada", account: "a1" }],
    [{ name: "account", label: "Account", type: "relation", to: "accounts" }],
    { accounts: { a1: "Northwind" } }
  ), [{ id: "c1", name: "Ada", account: "Northwind" }])
})

test("account and user admin use the signed-in people", () => {
  assert.equal(initials("Ada"), "AD")
  assert.equal(initials("Ada Lovelace"), "AL")
  assert.equal(accountRole("owner"), "Workspace owner")
  const people = [
    { name: "Ada Lovelace", email: "ada@example.com", role: "owner" },
    { name: "Mia Chen", email: "mia@example.com", role: "member" },
  ]
  assert.deepEqual(memberCounts(people), { "All users": 2, Owners: 1, Members: 1 })
  assert.deepEqual(visibleMembers(people, "Members", "mia").map((person) => person.email), ["mia@example.com"])
  assert.equal(membersCsv([{ name: "Ada, Lovelace", email: "ada@example.com", role: "owner" }]), "name,email,role\n\"Ada, Lovelace\",ada@example.com,owner")
})

test("schema names and relationships come from the objects", () => {
  assert.equal(apiName("Sales Case"), "sales_case")
  assert.equal(apiName("123 Lead"), "n_123_lead")
  assert.equal(validApiName("sales_case"), true)
  assert.equal(validApiName("Sales"), false)
  assert.deepEqual(optionList("Open\n\nClosed "), ["Open", "Closed"])
  const objects = [
    { name: "accounts", label: "Account", fields: [] },
    { name: "contacts", label: "Contact", fields: [{ name: "account", type: "relation", to: "accounts" }] },
    { name: "notes", label: "Note", fields: [{ name: "account", type: "relation", to: "missing" }] },
  ]
  assert.deepEqual(relationEdges(objects), [{ from: "contacts", to: "accounts", field: "account" }])
  assert.deepEqual(relatedNames(objects, "accounts"), ["contacts"])
})

test("edit access keeps read on, and clearing read clears edit", () => {
  const grant = { object: "accounts", can_read: false, can_write: false }
  assert.deepEqual(nextGrant(grant, "can_write", true), { object: "accounts", can_read: true, can_write: true })
  assert.deepEqual(nextGrant({ object: "accounts", can_read: true, can_write: true }, "can_read", false), { object: "accounts", can_read: false, can_write: false })
  assert.deepEqual(grantFor([], "accounts"), { object: "accounts", can_read: false, can_write: false })
})

test("payloadFromValues sends numbers for currency and null for blanks", () => {
  assert.deepEqual(payloadFromValues(
    [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "revenue", label: "Revenue", type: "currency" },
      { name: "city", label: "City", type: "text" },
      { name: "active", label: "Active", type: "boolean" },
    ],
    { name: "Acme", revenue: "1200000", city: "  ", active: "true" }
  ), { name: "Acme", revenue: 1200000, city: null, active: true })
})
