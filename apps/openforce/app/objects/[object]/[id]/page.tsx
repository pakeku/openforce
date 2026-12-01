import RecordView from '@/components/RecordView'
export default async function P({ params }: { params: Promise<{ object: string; id: string }> }){const {object,id}=await params;return <RecordView obj={object} id={id}/>}
