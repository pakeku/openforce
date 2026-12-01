'use client'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {useState} from 'react'
import {Icon} from './ui'
const groups=[
 {label:'Workspace',items:[['/dashboard','dashboard','Dashboard'],['/objects/accounts','apartment','Accounts'],['/objects/contacts','group','Contacts'],['/objects/opportunities','paid','Opportunities'],['/flows','account_tree','Flows']]},
 {label:'Build',items:[['/schemas','schema','Schema Builder'],['/components','widgets','Component Library']]},
 {label:'Administration',items:[['/users','manage_accounts','Users & roles'],['/admin','admin_panel_settings','Administration'],['/account','account_circle','My account']]}
]
export default function Shell({children}){const p=usePathname(),[o,setO]=useState(false)
return <div className="shell"><header className="top"><button className="menu" aria-label="Menu" onClick={()=>setO(!o)}><Icon n="menu"/></button><Link href="/dashboard" className="logo"><Icon n="cloud"/>Openforce</Link><label className="search"><Icon n="search"/><input placeholder="Search records, flows and settings"/></label><Link className="avatar" href="/account" title="My account">MC</Link></header>
<aside className={'side'+(o?' open':'')} onClick={()=>setO(false)}>{groups.map(g=><div className="nav-group" key={g.label}><div className="nav-label">{g.label}</div>{g.items.map(([h,i,l])=><Link key={h} href={h} className={'nav'+(p===h||p.startsWith(h+'/')?' on':'')}><Icon n={i}/>{l}</Link>)}</div>)}<div className="side-foot"><span className="status-dot"/> All systems operational</div></aside><main className="main">{children}</main></div>}
