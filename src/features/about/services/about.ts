import "server-only";

import { cache } from "react";
import {
  ABOUT_LEADERSHIP_ROLES,
  ABOUT_SECTION_DEFINITIONS,
  isAboutLeadershipRole,
  isAboutSectionKey,
  type AboutLeadershipRole,
  type AboutSectionKey,
} from "@/features/about/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeSupabaseQuery } from "@/lib/supabase/query";
import { getImageAdjustmentMap } from "@/lib/images/adjustment-data";
import {
  getImageAdjustment,
  type ImageAdjustment,
} from "@/lib/images/adjustment-types";
import type { Database } from "@/types/database.types";

type SectionRow = Database["public"]["Tables"]["homepage_sections"]["Row"];
type LeaderRow = Database["public"]["Tables"]["leadership_profiles"]["Row"];

export type AboutSection = Omit<
  Pick<
    SectionRow,
    | "id"
    | "section_key"
    | "title"
    | "subtitle"
    | "description"
    | "seo_title"
    | "seo_description"
    | "image_url"
    | "image_alt_text"
    | "cloudinary_public_id"
    | "is_visible"
    | "sort_order"
  >,
  "section_key" | "is_visible" | "sort_order"
> & {
  section_key: AboutSectionKey;
  is_visible: boolean;
  sort_order: number;
  image_adjustments?: ImageAdjustment | null;
};

export type AboutLeader = Omit<
  Pick<
    LeaderRow,
    | "id"
    | "designation"
    | "full_name"
    | "biography"
    | "experience"
    | "image_url"
    | "cloudinary_public_id"
    | "is_active"
    | "sort_order"
  >,
  "designation" | "is_active" | "sort_order"
> & {
  designation: AboutLeadershipRole;
  is_active: boolean;
  sort_order: number;
  image_adjustments?: ImageAdjustment | null;
};

export type AboutPageData = {
  sections: AboutSection[];
  leaders: AboutLeader[];
};

async function getAboutRows(): Promise<AboutPageData> {
  const supabase = createAdminClient();
  const sectionKeys = ABOUT_SECTION_DEFINITIONS.map(({ key }) => key);

  const [sections, leaders] = await Promise.all([
    executeSupabaseQuery(
      supabase
        .from("homepage_sections")
        .select(
          "id, section_key, title, subtitle, description, seo_title, seo_description, image_alt_text, image_url, cloudinary_public_id, is_visible, sort_order",
        )
        .in("section_key", sectionKeys)
        .order("sort_order", { ascending: true }),
    ),
    executeSupabaseQuery(
      supabase
        .from("leadership_profiles")
        .select(
          "id, designation, full_name, biography, experience, image_url, cloudinary_public_id, is_active, sort_order",
        )
        .in("designation", [...ABOUT_LEADERSHIP_ROLES])
        .order("sort_order", { ascending: true }),
    ),
  ]);

  if (!sections || !leaders) {
    throw new Error("Supabase returned incomplete About page content.");
  }
  const imageAdjustments = await getImageAdjustmentMap(supabase, [
    ...sections.map((section) => ({
      cloudinaryPublicId: section.cloudinary_public_id,
      placementKey: section.section_key === "about-hero"
        ? ("about.hero" as const)
        : ("about.section" as const),
    })),
    ...leaders.map((leader) => ({
      cloudinaryPublicId: leader.cloudinary_public_id,
      placementKey: "leadership.profile" as const,
    })),
  ]);

  return {
    sections: sections
      .filter(
        (section): section is typeof section & { section_key: AboutSectionKey } =>
          isAboutSectionKey(section.section_key),
      )
      .map((section) => ({
        ...section,
        is_visible: section.is_visible ?? false,
        sort_order: section.sort_order ?? 0,
        image_adjustments: getImageAdjustment(
          imageAdjustments,
          section.cloudinary_public_id,
          section.section_key === "about-hero" ? "about.hero" : "about.section",
        ),
      })),
    leaders: leaders
      .filter(
        (leader): leader is typeof leader & { designation: AboutLeadershipRole } =>
          isAboutLeadershipRole(leader.designation),
      )
      .map((leader) => ({
        ...leader,
        is_active: leader.is_active ?? false,
        sort_order: leader.sort_order ?? 0,
        image_adjustments: getImageAdjustment(
          imageAdjustments,
          leader.cloudinary_public_id,
          "leadership.profile",
        ),
      })),
  };
}

const loadAboutPageData = cache(async (): Promise<AboutPageData> => {
  const data = await getAboutRows();

  return {
    sections: data.sections.filter((section) => section.is_visible),
    leaders: data.leaders.filter((leader) => leader.is_active),
  };
});

export function getAboutPageData() {
  return loadAboutPageData();
}

export async function getAboutEditorData(): Promise<AboutPageData> {
  return getAboutRows();
}
