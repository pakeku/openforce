'use client'
import {useState} from 'react'
import Link from 'next/link'
import {schema,records,activity} from '@/lib/data'
import {PageHeader,Button,Card,Tabs,Field,Val,DataTable,Icon} from './ui'
export default function RecordView({ obj, id }: { obj: string; id: string }){const s=schema[obj],r=records[obj]?.find(x=>x.id===id),[t,setT]=useState('Details')
if(!s||!r)return <p>Record not found. <Link href="/dashboard">Back to dashboard</Link></p>
const si=s.stages?.indexOf(String(r.stage??""))??-1
return <><Link href={'/objects/'+obj} className="sub"><Icon n="arrow_back"/> {s.label}s</Link>
<PageHeader title={String(r.name??"")} sub={s.label}><Button icon="edit">Edit</Button><Button v="filled" icon="bolt">Run flow</Button></PageHeader>
{s.stages&&<div className="path">{s.stages.map((x,i)=><span key={x} className={i<si?'done':i===si?'on':''}>{x}</span>)}</div>}
<Tabs tabs={['Details','Related','Activity']} value={t} onChange={setT}/>
{t==='Details'&&<Card><div className="kv">{s.fields.map(f=><Field key={f.k} label={f.label} value={<Val v={r[f.k]} t={f.type}/>}/>)}</div></Card>}
{t==='Related'&&(s.rel?<div style={{display:'grid',gap:16}}>{s.rel.map(o=><Card key={o} o title={schema[o].label+'s'}><DataTable base={'/objects/'+o} cols={schema[o].fields.slice(0,4)} rows={records[o].filter(x=>x.account===r.name)}/></Card>)}</div>:<p className="sub">This object has no related lists.</p>)}
{t==='Activity'&&<Card>{activity.map(a=><p key={a}><Icon n="history"/> {a}</p>)}</Card>}</>}
