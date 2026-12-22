import ManagedPackageForm from '@/components/dashboard/ManagedPackageForm';
export default async function EditPackagePage({params}:{params:Promise<{id:string}>}){const {id}=await params;return <ManagedPackageForm packageId={id}/>}
