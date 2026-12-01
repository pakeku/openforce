type Field = { k: string; label: string; type: string }
type ObjectSchema = { label: string; icon: string; rel?: string[]; stages?: string[]; fields: Field[] }
export type Rec = { id: string; [key: string]: string | number | undefined }

const F = (a: [string, string, string][]): Field[] => a.map(([k, label, type]) => ({ k, label, type }))
const mk = (a: readonly string[], f: (x: string, i: number) => Record<string, string | number | undefined>): Rec[] =>
  a.map((x, i) => ({ id: String(i + 1), ...f(x, i) }))

const own = ["Maya Chen", "Sam Ortiz", "Priya Nair", "Leo Park"]
const names = ["Acme Corp", "Globex", "Initech", "Umbrella", "Stark Industries", "Wayne Enterprises", "Hooli", "Soylent"]
const stages = ["Prospecting", "Qualification", "Proposal", "Negotiation", "Closed Won"]

export const schema: Record<string, ObjectSchema> = {
  accounts: { label: "Account", icon: "apartment", rel: ["contacts", "opportunities"], fields: F([["name", "Account Name", "Text"], ["industry", "Industry", "Picklist"], ["status", "Type", "Picklist"], ["revenue", "Annual Revenue", "Currency"], ["owner", "Owner", "Lookup(User)"], ["city", "Billing City", "Text"]]) },
  contacts: { label: "Contact", icon: "group", fields: F([["name", "Full Name", "Text"], ["account", "Account", "Lookup(Account)"], ["title", "Title", "Text"], ["email", "Email", "Email"], ["status", "Status", "Picklist"]]) },
  opportunities: { label: "Opportunity", icon: "paid", stages, fields: F([["name", "Opportunity", "Text"], ["account", "Account", "Lookup(Account)"], ["stage", "Stage", "Picklist"], ["amount", "Amount", "Currency"], ["close", "Close Date", "Date"], ["owner", "Owner", "Lookup(User)"]]) },
}

export const records: Record<string, Rec[]> = {
  accounts: mk(names, (n, i) => ({ name: n, industry: ["Technology", "Retail", "Pharma", "Finance"][i % 4], status: i % 3 ? "Customer" : "Prospect", revenue: (i + 3) * 1200000, owner: own[i % 4], city: ["Boston", "Austin", "Denver", "Seattle"][i % 4] })),
  contacts: mk(["Ada Lovelace", "Alan Turing", "Grace Hopper", "Linus Torvalds", "Tim Berners-Lee", "Margaret Hamilton"], (n, i) => ({ name: n, account: names[i], title: ["CTO", "VP Engineering", "Director", "CEO", "Architect", "Product Lead"][i], email: n.split(" ")[0].toLowerCase() + "@example.com", status: i % 4 ? "Active" : "Inactive" })),
  opportunities: mk(names.slice(0, 6), (n, i) => ({ name: n + " renewal", account: n, stage: stages[i % 5], amount: (i + 2) * 18000, close: "2027-0" + (i + 1) + "-15", owner: own[i % 4] })),
}

export const pipeline = [{ l: "Prospecting", v: 42 }, { l: "Qualification", v: 31 }, { l: "Proposal", v: 22 }, { l: "Negotiation", v: 14 }, { l: "Closed Won", v: 9 }]
export const industries = [{ l: "Technology", v: 40 }, { l: "Finance", v: 25 }, { l: "Retail", v: 20 }, { l: "Pharma", v: 15 }]
export const activity = ["Maya closed Globex renewal for $36,000", "Flow \"Opportunity Closed Won\" ran 12 times today", "Sam added 3 contacts to Initech", "Schema change: Account.city__c is now required"]
export const flows: { name: string; status: string; nodes: [string, string][] }[] = [
  { name: "Opportunity Closed Won", status: "Active", nodes: [["start", "Record updated: Opportunity"], ["decision", "Stage is Closed Won?"], ["action", "Create task: Kickoff call"], ["action", "Update account: Type = Customer"], ["end", "End"]] },
  { name: "New lead routing", status: "Draft", nodes: [["start", "Record created: Lead"], ["decision", "Region is EMEA?"], ["action", "Assign to EMEA queue"], ["end", "End"]] },
  { name: "Case escalation", status: "Active", nodes: [["start", "Scheduled: every hour"], ["action", "Get open cases older than 48h"], ["action", "Notify support manager"], ["end", "End"]] },
]
export const logs: [string, string, string, string][] = [
  ["09:41:02", "INFO", "Flow", "Started \"Opportunity Closed Won\" for record 4"],
  ["09:41:02", "DEBUG", "SOQL", "SELECT Id, Name FROM Account WHERE Id = :accId (1 row, 12 ms)"],
  ["09:41:03", "WARN", "Limits", "SOQL queries: 78 of 100 used"],
  ["09:41:03", "ERROR", "Flow", "Create task failed: required field \"Subject\" is missing"],
  ["09:41:04", "INFO", "Flow", "Finished with 1 fault"],
]
