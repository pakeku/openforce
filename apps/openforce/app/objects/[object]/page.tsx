import ObjectList from '@/components/ObjectList'
export default async function P({ params }: { params: Promise<{ object: string }> }){const {object}=await params;return <ObjectList obj={object}/>}
