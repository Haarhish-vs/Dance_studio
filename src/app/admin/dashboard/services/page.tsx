import ServicesEditor from "@/admin/components/ServicesEditor";
import { getServicesEditorData } from "@/features/services/services";

export default async function AdminServicesPage() {
  const initialData = await getServicesEditorData();
  return <ServicesEditor initialData={initialData} />;
}
