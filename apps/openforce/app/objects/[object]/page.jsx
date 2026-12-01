import ObjectList from '@/components/ObjectList'
export default async function P({params}){const {object}=await params;return <ObjectList obj={object}/>}
