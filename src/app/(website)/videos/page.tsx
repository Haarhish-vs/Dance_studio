import VideosPage from "@/features/videos/components/VideosPage";
import { getVideosData } from "@/features/videos/data";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Videos & Performances | Sri Abinayas",
  description:
    "Browse Sri Abinayas performances and watch selected videos on YouTube.",
};

export default async function VideosRoute() {
  const data = await getVideosData();
  return <VideosPage data={data} />;
}