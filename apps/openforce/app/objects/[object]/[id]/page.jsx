import RecordView from '@/components/RecordView'
export default async function P({params}){const {object,id}=await params;return <RecordView obj={object} id={id}/>}
