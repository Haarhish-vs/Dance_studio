import HomepageEditor from "@/admin/components/HomepageEditor";
import {
  CORE_SERVICE_DEFAULTS,
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_HERO_CONTENT,
  LEADERSHIP_ROLES,
} from "@/features/home/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import type {
  HomepageData,
  HomepageLeader,
  HomepageService,
} from "@/features/home/services/homepage";

export default async function AdminHomepagePage() {
  const supabase = createAdminClient();
  const serviceSlugs = CORE_SERVICE_DEFAULTS.map((service) => service.slug);

  const [banners, sections, leaders, serviceCategory] = await Promise.all([
    executeSupabaseQuery(
      supabase
        .from("homepage_banners")
        .select(
          "id, title, subtitle, description, button_text, button_link, image_url, cloudinary_public_id, is_active, sort_order",
        )
        .order("sort_order", { ascending: true })
        .limit(1),
    ),
    executeSupabaseQuery(
      supabase
        .from("homepage_sections")
        .select(
          "id, section_key, title, subtitle, description, image_url, cloudinary_public_id, is_visible, sort_order",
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
    throw new Error("Supabase returned incomplete homepage administration data.");
  }

  const services = serviceCategory
    ? await executeSupabaseQuery(
        supabase
          .from("services")
          .select(
            "id, slug, name, short_description, cover_image_url, cloudinary_public_id, is_featured, is_published, sort_order",
          )
          .eq("category_id", serviceCategory.id)
          .in("slug", serviceSlugs)
          .order("sort_order", { ascending: true }),
      )
    : [];

  if (!services) {
    throw new Error("Supabase returned incomplete homepage service data.");
  }

  const heroRow = banners[0];
  const aboutRow = sections[0];
  const leaderRows = leaders;
  const serviceRows = services;

  const initialData: {
    hero: HomepageData["hero"];
    about: NonNullable<HomepageData["about"]>;
    services: HomepageService[];
    leaders: HomepageLeader[];
  } = {
    hero: heroRow
      ? {
          id: heroRow.id,
          title: heroRow.title,
          subtitle: heroRow.subtitle ?? "",
          description: heroRow.description ?? "",
          button_text: heroRow.button_text ?? DEFAULT_HERO_CONTENT.button_text,
          button_link:
            heroRow.button_link ?? DEFAULT_HERO_CONTENT.button_link,
          image_url: heroRow.image_url,
          cloudinary_public_id: heroRow.cloudinary_public_id,
          is_active: heroRow.is_active ?? false,
        }
      : {
          ...DEFAULT_HERO_CONTENT,
          image_url: null,
          cloudinary_public_id: null,
          is_active: true,
        },
    about: aboutRow
      ? {
          id: aboutRow.id,
          title: aboutRow.title ?? DEFAULT_ABOUT_CONTENT.title,
          subtitle: aboutRow.subtitle ?? "",
          description:
            aboutRow.description ?? DEFAULT_ABOUT_CONTENT.description,
          image_url: aboutRow.image_url,
          cloudinary_public_id: aboutRow.cloudinary_public_id,
          is_visible: aboutRow.is_visible ?? false,
        }
      : {
          ...DEFAULT_ABOUT_CONTENT,
          image_url: null,
          cloudinary_public_id: null,
          is_visible: true,
        },
    services: CORE_SERVICE_DEFAULTS.map((service) => {
      const row = serviceRows.find((item) => item.slug === service.slug);

      return row
        ? {
            id: row.id,
            slug: row.slug,
            name: row.name,
            short_description: row.short_description ?? "",
            cover_image_url: row.cover_image_url,
            cloudinary_public_id: row.cloudinary_public_id,
            is_published: row.is_published ?? false,
            sort_order: row.sort_order ?? service.sort_order,
          }
        : { ...service };
    }),
    leaders: LEADERSHIP_ROLES.map((designation, index) => {
      const row = leaderRows.find(
        (item) => item.designation === designation,
      );

      return row
        ? {
            id: row.id,
            designation,
            full_name: row.full_name,
            image_url: row.image_url,
            cloudinary_public_id: row.cloudinary_public_id,
            is_active: row.is_active ?? false,
            sort_order: row.sort_order ?? index,
          }
        : {
            designation,
            full_name: "",
            image_url: null,
            cloudinary_public_id: null,
            is_active: true,
            sort_order: index,
          };
    }),
  };

  return <HomepageEditor initialData={initialData} />;
}
