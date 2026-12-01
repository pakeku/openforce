import {Stat,Card,PageHeader,Button,Bars,Donut,Icon} from '@/components/ui'
import {pipeline,industries,activity} from '@/lib/data'
export default function Dashboard(){return <><PageHeader title="Sales dashboard" sub="Maya's team, updated just now"><Button icon="refresh">Refresh</Button><Button v="filled" icon="add">Add widget</Button></PageHeader>
<div className="grid"><Stat label="Open pipeline" value="$1.2M" icon="paid" delta={12}/><Stat label="Won this quarter" value="$480K" icon="emoji_events" delta={8}/><Stat label="New accounts" value="24" icon="apartment" delta={-3}/><Stat label="Open cases" value="17" icon="support_agent" delta={-9}/></div>
<div className="grid" style={{marginTop:16}}><Card title="Pipeline by stage"><Bars data={pipeline}/></Card><Card title="Revenue by industry"><Donut data={industries}/></Card><Card title="Recent activity">{activity.map(a=><p key={a} style={{margin:'0 0 8px'}}><Icon n="history"/> {a}</p>)}</Card></div></>}
