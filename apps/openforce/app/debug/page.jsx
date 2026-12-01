'use client'
import {useState} from 'react'
import {logs} from '@/lib/data'
import {PageHeader,Button,Card,Chips} from '@/components/ui'
export default function Debug(){const [L,setL]=useState(logs),[f,setF]=useState('ALL'),[q,setQ]=useState('SELECT Id, Name FROM Account LIMIT 5')
const run=()=>setL([...L,[new Date().toLocaleTimeString(),'DEBUG','SOQL','Executed: '+q+' (5 rows)']])
return <><PageHeader title="Debug Console" sub="Logs, queries and limits"><Button icon="delete" onClick={()=>setL([])}>Clear</Button></PageHeader>
<Chips items={['ALL','INFO','DEBUG','WARN','ERROR']} value={f} onChange={setF}/>
<div className="con">{L.filter(l=>f==='ALL'||l[1]===f).map((l,i)=><div key={i}><span style={{opacity:.5}}>{l[0]}</span> <b className={l[1]}>{l[1]}</b> [{l[2]}] {l[3]}</div>)}</div>
<Card o title="Execute query"><textarea rows={3} value={q} onChange={e=>setQ(e.target.value)}/><Button v="filled" icon="play_arrow" onClick={run}>Execute</Button></Card></>}
