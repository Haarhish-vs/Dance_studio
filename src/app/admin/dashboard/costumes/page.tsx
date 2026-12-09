import CostumeRentalAdmin from "@/admin/components/CostumeRentalAdmin";
import { getCostumeAdminData } from "@/features/costumes/costumes";

export const dynamic = "force-dynamic";

export default async function AdminCostumesPage() {
  const initialData = await getCostumeAdminData();
  return <CostumeRentalAdmin initialData={initialData} />;
}
