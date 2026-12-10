import VideosAdmin from "@/admin/components/VideosAdmin";
import { getVideosData } from "@/features/videos/data";

export default async function AdminVideosPage() {
  const initialData = await getVideosData(true);
  return <VideosAdmin initialData={initialData} />;
}
