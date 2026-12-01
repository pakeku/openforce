'use client'
import {useState} from 'react'
import {schema,records} from '@/lib/data'
import {PageHeader,Button,Card,DataTable,Chips,SearchBox} from './ui'
export default function ObjectList({ obj }: { obj: string }){const s=schema[obj],[q,setQ]=useState(''),[v,setV]=useState('All')
if(!s)return <p>Unknown object.</p>
const rows=(records[obj]||[]).filter(r=>JSON.stringify(r).toLowerCase().includes(q.toLowerCase())&&(v==='All'||r.owner==='Maya Chen'))
return <><PageHeader title={s.label+'s'} sub={rows.length+' items, sorted by name'}><Button icon="upload">Import</Button><Button v="filled" icon="add">New {s.label}</Button></PageHeader>
<Card o><div style={{display:'flex',gap:12,flexWrap:'wrap',marginBottom:12}}><SearchBox value={q} onChange={setQ} placeholder={'Search '+s.label.toLowerCase()+'s'}/>{s.fields.some(f=>f.k==='owner')&&<Chips items={['All','Mine']} value={v} onChange={setV}/>}</div>
<DataTable base={'/objects/'+obj} cols={s.fields.slice(0,5)} rows={rows}/></Card></>}
