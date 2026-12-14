import "server-only";

import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { getImageAdjustmentMap } from "@/lib/images/adjustment-data";
import {
  getImageAdjustment,
  type ImageAdjustment,
} from "@/lib/images/adjustment-types";
import {
  CORE_SERVICE_DEFAULTS,
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_HERO_CONTENT,
  LEADERSHIP_ROLES,
} from "@/features/home/data";
import type { Database } from "@/types/database.types";

type Leader = Database["public"]["Tables"]["leadership_profiles"]["Row"];
type Service = Database["public"]["Tables"]["services"]["Row"];

export type HomepageService = {
  id?: string;
  slug: string;
  name: string;
  short_description: string;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  cloudinary_public_id: string | null;
  image_adjustments?: ImageAdjustment | null;
  is_published: boolean;
  sort_order: number;
};

export type HomepageLeader = {
  id?: string;
  designation: (typeof LEADERSHIP_ROLES)[number];
  full_name: string;
  image_url: string | null;
  cloudinary_public_id: string | null;
  image_adjustments?: ImageAdjustment | null;
  is_active: boolean;
  sort_order: number;
};

export type HomepageData = {
  hero: {
    id?: string;
    title: string;
    subtitle: string;
    description: string;
    seo_title: string | null;
    seo_description: string | null;
    image_alt_text: string | null;
    button_text: string;
    button_link: string;
    image_url: string | null;
    cloudinary_public_id: string | null;
    image_adjustments?: ImageAdjustment | null;
    is_active: boolean;
  };
  about: {
    id?: string;
    title: string;
    subtitle: string;
    description: string;
    seo_title: string | null;
    seo_description: string | null;
    image_alt_text: string | null;
    image_url: string | null;
    cloudinary_public_id: string | null;
    image_adjustments?: ImageAdjustment | null;
    is_visible: boolean;
  } | null;
  services: HomepageService[];
  leaders: HomepageLeader[];
};

function mapService(
  row: Pick<
    Service,
    | "id"
    | "slug"
    | "name"
    | "short_description"
    | "cover_image_url"
    | "cover_image_alt"
    | "cloudinary_public_id"
    | "is_published"
    | "sort_order"
  >,
  imageAdjustments: ImageAdjustment | null,
): HomepageService {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    short_description: row.short_description ?? "",
    cover_image_url: row.cover_image_url,
    cover_image_alt: row.cover_image_alt,
    cloudinary_public_id: row.cloudinary_public_id,
    image_adjustments: imageAdjustments,
    is_published: row.is_published ?? false,
    sort_order: row.sort_order ?? 0,
  };
}

function mapLeader(
  row: Pick<
    Leader,
    | "id"
    | "full_name"
    | "image_url"
    | "cloudinary_public_id"
    | "is_active"
    | "sort_order"
  >,
  designation: HomepageLeader["designation"],
  imageAdjustments: ImageAdjustment | null,
): HomepageLeader {
  return {
    id: row.id,
    designation,
    full_name: row.full_name,
    image_url: row.image_url,
    cloudinary_public_id: row.cloudinary_public_id,
    image_adjustments: imageAdjustments,
    is_active: row.is_active ?? false,
    sort_order: row.sort_order ?? 0,
  };
}

const loadHomepageData = cache(async (): Promise<HomepageData> => {
  const supabase = createAdminClient();
  const coreServiceSlugs = CORE_SERVICE_DEFAULTS.map((service) => service.slug);

  const [banners, sections, leaders, serviceCategory] = await Promise.all([
    executeSupabaseQuery(
      supabase
        .from("homepage_banners")
        .select(
          "id, title, subtitle, description, seo_title, seo_description, image_alt_text, button_text, button_link, image_url, cloudinary_public_id, is_active, sort_order",
        )
        .order("sort_order", { ascending: true })
        .limit(1),
    ),
    executeSupabaseQuery(
      supabase
        .from("homepage_sections")
        .select(
          "id, section_key, title, subtitle, description, seo_title, seo_description, image_alt_text, image_url, cloudinary_public_id, is_visible, sort_order",
        )
        .eq("section_key", "about")
        .order("sort_order", { ascending: true })
        .limit(1),
    ),
    executeSupabaseQuery(
      supabase
        .from("leadership_profiles")
        .select(
          "id, full_name, designation, image_url, cloudinary_public_id, is_active, sort_order",
        )
        .in("designation", [...LEADERSHIP_ROLES])
        .order("sort_order", { ascending: true }),
    ),
    executeSupabaseQuery(
      supabase
        .from("service_categories")
        .select("id")
        .eq("slug", "homepage")
        .maybeSingle(),
    ),
  ]);

  if (!banners || !sections || !leaders) {
    throw new Error("Supabase returned incomplete homepage content.");
  }

  const services = serviceCategory
    ? await executeSupabaseQuery(
        supabase
          .from("services")
          .select(
            "id, slug, name, short_description, cover_image_url, cover_image_alt, cloudinary_public_id, is_featured, is_published, sort_order",
          )
          .eq("category_id", serviceCategory.id)
          .in("slug", coreServiceSlugs)
          .eq("is_featured", true)
          .order("sort_order", { ascending: true }),
      )
    : [];

  if (!services) {
    throw new Error("Supabase returned incomplete homepage services.");
  }

  const banner = banners[0];
  const aboutSection = sections[0];
  const serviceRows = services;
  const leaderRows = leaders;
  const imageAdjustments = await getImageAdjustmentMap(supabase, [
    { cloudinaryPublicId: banner?.cloudinary_public_id ?? null, placementKey: "homepage.hero" },
    { cloudinaryPublicId: aboutSection?.cloudinary_public_id ?? null, placementKey: "homepage.about" },
    ...serviceRows.map((service) => ({
      cloudinaryPublicId: service.cloudinary_public_id,
      placementKey: "service.cover" as const,
    })),
    ...leaderRows.map((leader) => ({
      cloudinaryPublicId: leader.cloudinary_public_id,
      placementKey: "leadership.profile" as const,
    })),
  ]);

  const about: HomepageData["about"] = aboutSection
    ? aboutSection.is_visible
      ? {
          id: aboutSection.id,
          title: aboutSection.title ?? DEFAULT_ABOUT_CONTENT.title,
          subtitle: aboutSection.subtitle ?? "",
          description:
            aboutSection.description ?? DEFAULT_ABOUT_CONTENT.description,
          seo_title: aboutSection.seo_title,
          seo_description: aboutSection.seo_description,
          image_alt_text: aboutSection.image_alt_text,
          image_url: aboutSection.image_url,
          cloudinary_public_id: aboutSection.cloudinary_public_id,
          image_adjustments: getImageAdjustment(
            imageAdjustments,
            aboutSection.cloudinary_public_id,
            "homepage.about",
          ),
          is_visible: true,
        }
      : null
    : {
        ...DEFAULT_ABOUT_CONTENT,
        image_url: null,
        cloudinary_public_id: null,
        seo_title: null,
        seo_description: null,
        image_alt_text: null,
        image_adjustments: null,
        is_visible: true,
      };

  const publishedServices = serviceRows
    .filter((service) => service.is_published)
    .map((service) =>
      mapService(
        service,
        getImageAdjustment(
          imageAdjustments,
          service.cloudinary_public_id,
          "service.cover",
        ),
      ),
    );
  const homepageServices =
    !serviceCategory
      ? CORE_SERVICE_DEFAULTS.map((service) => ({
          ...service,
        cover_image_alt: null,
          image_adjustments: null,
        }))
      : publishedServices;

  const activeLeaders = leaderRows.flatMap((leader) => {
    const designation = LEADERSHIP_ROLES.find(
      (role) => role === leader.designation,
    );

    return leader.is_active && designation
      ? [
          mapLeader(
            leader,
            designation,
            getImageAdjustment(
              imageAdjustments,
              leader.cloudinary_public_id,
              "leadership.profile",
            ),
          ),
        ]
      : [];
  });
  const homepageLeaders = LEADERSHIP_ROLES.map(
    (designation, index): HomepageLeader =>
      activeLeaders.find((leader) => leader.designation === designation) ?? {
        designation,
        full_name: "",
        image_url: null,
        cloudinary_public_id: null,
        image_adjustments: null,
        is_active: true,
        sort_order: index,
      },
  );

  return {
    hero: banner
      ? {
          id: banner.id,
          title: banner.title,
          subtitle: banner.subtitle ?? "",
          description: banner.description ?? "",
          seo_title: banner.seo_title,
          seo_description: banner.seo_description,
          image_alt_text: banner.image_alt_text,
          button_text: banner.button_text ?? DEFAULT_HERO_CONTENT.button_text,
          button_link:
            banner.button_link ?? DEFAULT_HERO_CONTENT.button_link,
          image_url: banner.image_url,
          cloudinary_public_id: banner.cloudinary_public_id,
          image_adjustments: getImageAdjustment(
            imageAdjustments,
            banner.cloudinary_public_id,
            "homepage.hero",
          ),
          is_active: banner.is_active ?? false,
        }
      : {
          ...DEFAULT_HERO_CONTENT,
          image_url: null,
          cloudinary_public_id: null,
          seo_title: null,
          seo_description: null,
          image_alt_text: null,
          image_adjustments: null,
          is_active: true,
        },
    about,
    services: homepageServices,
    leaders: homepageLeaders,
  };
});

export function getHomepageData() {
  return loadHomepageData();
}
