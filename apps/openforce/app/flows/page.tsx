'use client'
import {useState} from 'react'
import {flows} from '@/lib/data'
import {PageHeader,Button,Card,Badge} from '@/components/ui'
export default function Flows(){const [i,setI]=useState(0),f=flows[i]
return <><PageHeader title="Flows" sub="Automate business processes"><Button v="filled" icon="add">New flow</Button></PageHeader>
<div className="split"><Card>{flows.map((x,j)=><a key={x.name} className={'nav'+(i===j?' on':'')} style={{cursor:'pointer',height:'auto',padding:'8px 16px',justifyContent:'space-between'}} onClick={()=>setI(j)}>{x.name}<Badge tone={x.status==='Active'?'ok':'wn'}>{x.status}</Badge></a>)}</Card>
<Card o title={f.name} action={<Button icon="bug_report">Debug</Button>}><div style={{display:'grid',justifyItems:'center'}}>{f.nodes.map(([t,l],n)=><div key={n} style={{display:'grid',justifyItems:'center'}}>{n>0&&<div className="line"/>}<div className={'node '+t}>{l}</div></div>)}</div></Card></div></>}
