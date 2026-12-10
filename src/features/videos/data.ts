import "server-only";

import type { Database } from "@/types/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { extractYouTubeVideoId } from "@/features/videos/youtube";
import { getImageAdjustmentMap } from "@/lib/images/adjustment-data";
import { getImageAdjustment, type ImageAdjustment } from "@/lib/images/adjustment-types";

type CategoryRow = Database["public"]["Tables"]["video_categories"]["Row"];
type VideoRow = Database["public"]["Tables"]["videos"]["Row"];

const CATEGORY_COLUMNS =
  "id, name, slug, description, is_active, sort_order";
const VIDEO_COLUMNS =
  "id, title, description, youtube_url, youtube_video_id, thumbnail_url, thumbnail_cloudinary_public_id, category_id, is_featured, is_published, sort_order";

export type VideoCategory = Pick<
  CategoryRow,
  "id" | "name" | "slug" | "description" | "is_active" | "sort_order"
> & {
  is_active: boolean;
  sort_order: number;
};

export type Video = Pick<
  VideoRow,
  | "id"
  | "title"
  | "description"
  | "youtube_url"
  | "youtube_video_id"
  | "thumbnail_url"
  | "thumbnail_cloudinary_public_id"
  | "category_id"
  | "is_featured"
  | "is_published"
  | "sort_order"
> & {
  category_id: string | null;
  youtube_video_id: string | null;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  category_name: string | null;
  image_adjustments?: ImageAdjustment | null;
};

export type VideosPageData = {
  categories: VideoCategory[];
  videos: Video[];
};

export async function getVideosData(
  includeUnpublished = false,
): Promise<VideosPageData> {
  const supabase = createAdminClient();
  const [categoryRows, videoRows] = await Promise.all([
    executeSupabaseQuery(
      supabase
        .from("video_categories")
        .select(CATEGORY_COLUMNS)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
    ),
    executeSupabaseQuery(
      supabase
        .from("videos")
        .select(VIDEO_COLUMNS)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ),
  ]);

  const categories = (categoryRows as CategoryRow[])
    .filter((category) => includeUnpublished || category.is_active)
    .map(
      (category): VideoCategory => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        is_active: category.is_active,
        sort_order: category.sort_order,
      }),
    );
  const categoryById = new Map(
    categories.map((category) => [category.id, category]),
  );
  const visibleVideoRows = (videoRows as VideoRow[]).filter((video) => {
    if (includeUnpublished) return true;
    return (
      video.is_published === true &&
      video.category_id !== null &&
      categoryById.has(video.category_id) &&
      extractYouTubeVideoId(video.youtube_url) !== null
    );
  });
  const adjustmentMap = await getImageAdjustmentMap(
    supabase,
    visibleVideoRows.map((video) => ({
      cloudinaryPublicId: video.thumbnail_cloudinary_public_id,
      placementKey: "video.thumbnail",
    })),
  );
  const videos = visibleVideoRows.map(
      (video): Video => ({
        id: video.id,
        title: video.title,
        description: video.description,
        youtube_url: video.youtube_url,
        youtube_video_id:
          video.youtube_video_id ??
          extractYouTubeVideoId(video.youtube_url),
        thumbnail_url: video.thumbnail_url,
        thumbnail_cloudinary_public_id:
          video.thumbnail_cloudinary_public_id,
        category_id: video.category_id,
        is_featured: video.is_featured ?? false,
        is_published: video.is_published ?? false,
        sort_order: video.sort_order ?? 0,
        category_name: video.category_id
          ? (categoryById.get(video.category_id)?.name ?? null)
          : null,
        image_adjustments: getImageAdjustment(
          adjustmentMap,
          video.thumbnail_cloudinary_public_id,
          "video.thumbnail",
        ),
      }),
    );

  return { categories, videos };
}
