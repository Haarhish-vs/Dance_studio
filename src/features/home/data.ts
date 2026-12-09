export const DEFAULT_HERO_CONTENT = {
  title: "Where Art Meets Tradition & Excellence",
  subtitle: "ART · CULTURE · EDUCATION · CELEBRATION",
  description:
    "A complete destination for Dance, Music, Cultural Learning, Celebrations and Costume Services.",
  button_text: "Explore Our Services",
  button_link: "/services",
};

export const DEFAULT_ABOUT_CONTENT = {
  title: "About Sri Abinayas",
  subtitle: "",
  description:
    "A premier cultural institution nurturing talent in dance, music and fine arts since 1989. We are committed to preserving tradition, encouraging creativity and creating memorable celebrations for every occasion.",
};

export const CORE_SERVICE_DEFAULTS = [
  {
    slug: "dance-classes",
    name: "Dance Classes",
    short_description: "Bharatham · Western",
    cover_image_url: null,
    cloudinary_public_id: null,
    is_published: true,
    sort_order: 1,
  },
  {
    slug: "music-classes",
    name: "Music Classes",
    short_description: "Vocal · Keyboard · Flute · Guitar",
    cover_image_url: null,
    cloudinary_public_id: null,
    is_published: true,
    sort_order: 2,
  },
  {
    slug: "other-activities",
    name: "Other Activities",
    short_description:
      "Silambam · Karate · Hindi Handwriting · Tailoring · Aari",
    cover_image_url: null,
    cloudinary_public_id: null,
    is_published: true,
    sort_order: 3,
  },
  {
    slug: "wedding-planner",
    name: "Wedding Planner",
    short_description:
      "Decor · Catering · Events · Makeup · Entertainment",
    cover_image_url: null,
    cloudinary_public_id: null,
    is_published: true,
    sort_order: 4,
  },
  {
    slug: "fancy-dress-rental",
    name: "Fancy Dress Rental",
    short_description: "Costumes for every occasion",
    cover_image_url: null,
    cloudinary_public_id: null,
    is_published: true,
    sort_order: 5,
  },
  {
    slug: "bharatham-costumes",
    name: "Bharatham Costumes",
    short_description: "Traditional dance attire",
    cover_image_url: null,
    cloudinary_public_id: null,
    is_published: true,
    sort_order: 6,
  },
] as const;

export const LEADERSHIP_ROLES = ["Director", "Managing Director"] as const;

export const HOMEPAGE_QUICK_LINKS = [
  { label: "Dance Classes", href: "/services", icon: "dance" },
  { label: "Music Classes", href: "/services", icon: "music" },
  { label: "Silambam & Karate", href: "/services", icon: "shield" },
  { label: "Tailoring & Aari Work", href: "/services", icon: "needle" },
  { label: "Wedding Planner", href: "/wedding-planner", icon: "heart" },
  { label: "Fancy Dress Rental", href: "/fancy-dress", icon: "costume" },
  { label: "Bharatham Costumes", href: "/bharatham-costumes", icon: "lotus" },
] as const;
