import DeveloperProfileEditor from "@/admin/components/DeveloperProfileEditor";
import { getDeveloperAdminData } from "@/features/developer/services/developer";

export const dynamic = "force-dynamic";

export default async function AdminDeveloperPage() {
  const initialData = await getDeveloperAdminData();
  return <DeveloperProfileEditor initialData={initialData} />;
}
