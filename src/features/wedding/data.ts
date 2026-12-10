import type { Database, Json } from "@/types/database.types";
import type { ImageAdjustment } from "@/lib/images/adjustment-types";

type ContentRow =
  Database["public"]["Tables"]["wedding_planner_content"]["Row"];
type CategoryRow =
  Database["public"]["Tables"]["wedding_service_categories"]["Row"];
type ServiceRow = Database["public"]["Tables"]["wedding_services"]["Row"];
type ServiceImageRow =
  Database["public"]["Tables"]["wedding_service_images"]["Row"];
type HighlightRow =
  Database["public"]["Tables"]["wedding_planner_highlights"]["Row"];

export type WeddingHeroHighlight = {
  label: string;
  icon: "calendar" | "people" | "diamond" | "star" | "heart";
};

export type WeddingWhyItem = {
  title: string;
  description: string;
  icon: "star" | "handshake" | "award" | "calendar" | "heart";
};

export type WeddingSectionVisibility = {
  hero: boolean;
  services: boolean;
  highlights: boolean;
  why_choose_us: boolean;
  cta: boolean;
};

export type WeddingPlannerContent = Pick<
  ContentRow,
  | "hero_title"
  | "hero_subtitle"
  | "hero_description"
  | "hero_image_url"
  | "hero_cloudinary_public_id"
  | "services_heading"
  | "services_description"
  | "highlights_heading"
  | "why_heading"
  | "cta_heading"
  | "cta_description"
  | "cta_button_text"
> & {
  hero_highlights: WeddingHeroHighlight[];
  why_items: WeddingWhyItem[];
  section_visibility: WeddingSectionVisibility;
  hero_image_adjustments?: ImageAdjustment | null;
};

export type WeddingServiceCategory = Pick<
  CategoryRow,
  "id" | "name" | "slug" | "description" | "is_active" | "sort_order"
> & {
  is_active: boolean;
  sort_order: number;
};

export type WeddingServiceImage = Pick<
  ServiceImageRow,
  | "id"
  | "wedding_service_id"
  | "image_url"
  | "cloudinary_public_id"
  | "alt_text"
  | "is_primary"
  | "sort_order"
> & {
  is_primary: boolean;
  sort_order: number;
  image_adjustments?: ImageAdjustment | null;
};

export type WeddingService = Pick<
  ServiceRow,
  | "id"
  | "category_id"
  | "name"
  | "slug"
  | "short_description"
  | "description"
  | "cover_image_url"
  | "cloudinary_public_id"
  | "is_featured"
  | "is_published"
  | "sort_order"
> & {
  category_id: string | null;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  category_name: string | null;
  images: WeddingServiceImage[];
  image_adjustments?: ImageAdjustment | null;
};

export type WeddingHighlight = Omit<
  Pick<
    HighlightRow,
    | "id"
    | "image_url"
    | "cloudinary_public_id"
    | "alt_text"
    | "caption"
    | "sort_order"
    | "is_published"
  >,
  "sort_order" | "is_published"
> & {
  sort_order: number;
  is_published: boolean;
  image_adjustments?: ImageAdjustment | null;
};

export type WeddingPlannerData = {
  content: WeddingPlannerContent;
  categories: WeddingServiceCategory[];
  services: WeddingService[];
  highlights: WeddingHighlight[];
};

export const DEFAULT_WEDDING_CONTENT: WeddingPlannerContent = {
  hero_title: "Wedding Planner",
  hero_subtitle: "Complete Wedding & Event Arrangements",
  hero_description:
    "From traditional ceremonies to grand celebrations, we plan, organise and execute memorable weddings with perfection and creativity.",
  hero_image_url: null,
  hero_cloudinary_public_id: null,
  hero_image_adjustments: null,
  hero_highlights: [
    { label: "Complete Planning", icon: "calendar" },
    { label: "Professional Team", icon: "people" },
    { label: "Memorable Celebrations", icon: "diamond" },
  ],
  services_heading: "Our Wedding Services",
  services_description:
    "End-to-end wedding arrangements customized to your needs.",
  highlights_heading: "Wedding Highlights",
  why_heading: "Why Choose Sri Abinayas?",
  why_items: [
    { title: "Experienced Team", description: "", icon: "star" },
    { title: "Customized Packages", description: "", icon: "handshake" },
    { title: "Quality Service", description: "", icon: "award" },
    { title: "On-Time Execution", description: "", icon: "calendar" },
    { title: "Memorable Experience", description: "", icon: "heart" },
  ],
  cta_heading: "Plan Your Dream Wedding with Us",
  cta_description:
    "Get in touch for customized wedding planning and event arrangements.",
  cta_button_text: "Enquire Now on WhatsApp",
  section_visibility: {
    hero: true,
    services: true,
    highlights: true,
    why_choose_us: true,
    cta: true,
  },
};

function isRecord(value: Json): value is { [key: string]: Json | undefined } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseHeroHighlights(value: Json): WeddingHeroHighlight[] {
  if (!Array.isArray(value)) return [];
  const allowedIcons = new Set<WeddingHeroHighlight["icon"]>([
    "calendar",
    "people",
    "diamond",
    "star",
    "heart",
  ]);
  return value.flatMap((entry) => {
    if (!isRecord(entry)) return [];
    const label = entry.label;
    const icon = entry.icon;
    if (
      typeof label !== "string" ||
      typeof icon !== "string" ||
      !allowedIcons.has(icon as WeddingHeroHighlight["icon"])
    ) {
      return [];
    }
    return [{ label, icon: icon as WeddingHeroHighlight["icon"] }];
  });
}

function parseWhyItems(value: Json): WeddingWhyItem[] {
  if (!Array.isArray(value)) return [];
  const allowedIcons = new Set<WeddingWhyItem["icon"]>([
    "star",
    "handshake",
    "award",
    "calendar",
    "heart",
  ]);
  return value.flatMap((entry) => {
    if (!isRecord(entry)) return [];
    const title = entry.title;
    const description = entry.description;
    const icon = entry.icon;
    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      typeof icon !== "string" ||
      !allowedIcons.has(icon as WeddingWhyItem["icon"])
    ) {
      return [];
    }
    return [{ title, description, icon: icon as WeddingWhyItem["icon"] }];
  });
}

function parseVisibility(value: Json): WeddingSectionVisibility {
  if (!isRecord(value)) return DEFAULT_WEDDING_CONTENT.section_visibility;
  const defaults = DEFAULT_WEDDING_CONTENT.section_visibility;
  return {
    hero: typeof value.hero === "boolean" ? value.hero : defaults.hero,
    services:
      typeof value.services === "boolean" ? value.services : defaults.services,
    highlights:
      typeof value.highlights === "boolean"
        ? value.highlights
        : defaults.highlights,
    why_choose_us:
      typeof value.why_choose_us === "boolean"
        ? value.why_choose_us
        : defaults.why_choose_us,
    cta: typeof value.cta === "boolean" ? value.cta : defaults.cta,
  };
}

export function mapWeddingContent(row: ContentRow): WeddingPlannerContent {
  return {
    hero_title: row.hero_title,
    hero_subtitle: row.hero_subtitle,
    hero_description: row.hero_description,
    hero_image_url: row.hero_image_url,
    hero_cloudinary_public_id: row.hero_cloudinary_public_id,
    hero_highlights: parseHeroHighlights(row.hero_highlights),
    services_heading: row.services_heading,
    services_description: row.services_description,
    highlights_heading: row.highlights_heading,
    why_heading: row.why_heading,
    why_items: parseWhyItems(row.why_items),
    cta_heading: row.cta_heading,
    cta_description: row.cta_description,
    cta_button_text: row.cta_button_text,
    section_visibility: parseVisibility(row.section_visibility),
  };
}
