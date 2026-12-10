import GalleryAdmin from "@/admin/components/GalleryAdmin";
import { getGalleryData } from "@/features/gallery/data";

export default async function AdminGalleryPage() {
  const initialData = await getGalleryData(true);
  return <GalleryAdmin initialData={initialData} />;
}
