'use client'
import {useState} from 'react'
import {schema} from '@/lib/data'
import {PageHeader,Button,Card,Icon,Badge,DataTable} from '@/components/ui'
const pos: Record<string, [number, number]> ={accounts:[20,70],contacts:[270,10],opportunities:[270,130]}
export default function Schemas(){const [k,setK]=useState('accounts'),s=schema[k]
return <><PageHeader title="Schema Builder" sub="Objects, fields and relationships"><Button v="filled" icon="add">New object</Button></PageHeader>
<div className="split"><Card>{Object.entries(schema).map(([o,x])=><a key={o} className={'nav'+(o===k?' on':'')} style={{cursor:'pointer'}} onClick={()=>setK(o)}><Icon n={x.icon}/>{x.label}</a>)}</Card>
<div style={{display:'grid',gap:16}}><Card title="Entity relationships"><svg viewBox="0 0 420 190" width="100%">{['contacts','opportunities'].map(o=><line key={o} x1="150" y1="95" x2={pos[o][0]} y2={pos[o][1]+25} stroke="#9aa0a6" strokeWidth="2"/>)}{Object.entries(pos).map(([o,[x,y]])=><g key={o} style={{cursor:'pointer'}} onClick={()=>setK(o)}><rect x={x} y={y} width="130" height="50" rx="12" fill={o===k?'#d3e3fd':'#fff'} stroke="#0b57d0"/><text x={x+65} y={y+30} textAnchor="middle" fontSize="14">{schema[o].label}</text></g>)}</svg></Card>
<Card o title={s.label+' fields'} action={<Badge>{s.fields.length} fields</Badge>}><DataTable cols={[{k:'label',label:'Label'},{k:'api',label:'API name'},{k:'type',label:'Type'}]} rows={s.fields.map(f=>({...f,id:f.k,api:f.k+'__c'}))}/></Card></div></div></>}
