'use client'
import Link from 'next/link'
export const Icon=({n})=><i className="ms">{n}</i>
export const Button=({v,icon,children,...p})=><button className={'btn'+(v==='filled'?' f':'')} {...p}>{icon&&<Icon n={icon}/>}{children}</button>
export const Badge=({tone,children})=><span className={'badge '+(tone||'')}>{children}</span>
export const tone=v=>({Customer:'ok','Closed Won':'ok',Active:'ok',Prospect:'in',Negotiation:'wn',Proposal:'wn',Inactive:'er'}[v])
export const Val=({v,t})=>t==='Currency'?'$'+Number(v).toLocaleString():t==='Picklist'?<Badge tone={tone(v)}>{v}</Badge>:v
export const Card=({title,action,children,o})=><section className={'card'+(o?' o':'')}>{title&&<h3>{title}{action}</h3>}{children}</section>
export const PageHeader=({title,sub,children})=><div className="ph"><div><h1>{title}</h1><div className="sub">{sub}</div></div><div>{children}</div></div>
export const Stat=({label,value,icon,delta})=><Card><div className="stat"><span className="sub"><Icon n={icon}/> {label}</span><b>{value}</b><Badge tone={delta<0?'er':'ok'}>{delta>0?'+':''}{delta}%</Badge></div></Card>
export const Tabs=({tabs,value,onChange})=><div className="tabs">{tabs.map(t=><button key={t} className={t===value?'on':''} onClick={()=>onChange(t)}>{t}</button>)}</div>
export const Chips=({items,value,onChange})=><div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{items.map(t=><button key={t} className={'chip'+(t===value?' on':'')} onClick={()=>onChange(t)}>{t}</button>)}</div>
export const Field=({label,value})=><div><small>{label}</small>{value}</div>
export const SearchBox=({value,onChange,placeholder})=><label className="search" style={{height:40,maxWidth:320}}><Icon n="search"/><input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/></label>
export function DataTable({cols,rows,base}){return <div className="tw"><table className="tbl"><thead><tr>{cols.map(c=><th key={c.k}>{c.label}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id}>{cols.map((c,i)=><td key={c.k}>{i===0&&base?<Link href={`${base}/${r.id}`} style={{color:'var(--pri)'}}>{r[c.k]}</Link>:<Val v={r[c.k]} t={c.type}/>}</td>)}</tr>)}</tbody></table></div>}
export const Bars=({data})=>{const m=Math.max(...data.map(d=>d.v));return <div style={{display:'grid',gap:10}}>{data.map(d=><div key={d.l} style={{display:'grid',gridTemplateColumns:'100px 1fr 40px',alignItems:'center',gap:8}}><span className="sub">{d.l}</span><div style={{background:'var(--sf2)',borderRadius:8,height:16}}><div style={{width:d.v/m*100+'%',height:'100%',borderRadius:8,background:'var(--pri)'}}/></div><b>{d.v}</b></div>)}</div>}
export const Donut=({data})=>{const t=data.reduce((a,d)=>a+d.v,0),C=['#0b57d0','#1e8e3e','#f9ab00','#d93025'];let o=0
return <div style={{display:'flex',gap:24,alignItems:'center',flexWrap:'wrap'}}><svg viewBox="0 0 42 42" width="140"><circle cx="21" cy="21" r="15.9" fill="none" stroke="#e9eef6" strokeWidth="6"/>{data.map((d,i)=>{const p=d.v/t*100,e=<circle key={d.l} cx="21" cy="21" r="15.9" fill="none" stroke={C[i%4]} strokeWidth="6" strokeDasharray={`${p} ${100-p}`} strokeDashoffset={25-o}/>;o+=p;return e})}</svg><div>{data.map((d,i)=><div key={d.l}><span style={{color:C[i%4]}}>●</span> {d.l}: {d.v}%</div>)}</div></div>}
