import VideosPage from "@/features/videos/components/VideosPage";
import { getVideosData } from "@/features/videos/data";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const data = await getVideosData();
  const firstVideo = data.videos[0];
  return createPageMetadata({
    title: "Videos & Performances",
    description:
      firstVideo?.description ||
      "Watch published performances and videos from Sri Abinayas.",
    path: "/videos",
    image: firstVideo?.thumbnail_url,
    imageAlt: firstVideo?.title,
  });
}

export default async function VideosRoute() {
  const data = await getVideosData();
  return <VideosPage data={data} />;
}