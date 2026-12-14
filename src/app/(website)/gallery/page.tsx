import GalleryPage from "@/features/gallery/components/GalleryPage";
import { getGalleryData } from "@/features/gallery/data";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const data = await getGalleryData(false, { page: 1, pageSize: 10 });
  const image = data.items[0];
  return createPageMetadata({
    title: "Photo Gallery",
    description:
      image?.description ||
      "Browse published photographs from Sri Abinayas classes, performances and events.",
    path: "/gallery",
    image: image?.image_url,
    imageAlt: image?.alt_text || image?.title,
  });
}

export default async function GalleryRoute() {
  const data = await getGalleryData(false, { page: 1, pageSize: 20 });
  return <GalleryPage data={data} />;
}