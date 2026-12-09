import AboutEditor from "@/admin/components/AboutEditor";
import { getAboutEditorData } from "@/features/about/services/about";

export default async function AdminAboutPage() {
  const initialData = await getAboutEditorData();

  return <AboutEditor initialData={initialData} />;
}
