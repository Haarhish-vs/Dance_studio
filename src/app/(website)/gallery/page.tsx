import GalleryPage from "@/features/gallery/components/GalleryPage";
import { getGalleryData } from "@/features/gallery/data";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Photo Gallery | Sri Abinayas",
  description:
    "Browse photographs from Western Dance, Bharatham and other Sri Abinayas collections.",
};

export default async function GalleryRoute() {
  const data = await getGalleryData(false, { page: 1, pageSize: 20 });
  return <GalleryPage data={data} />;
}