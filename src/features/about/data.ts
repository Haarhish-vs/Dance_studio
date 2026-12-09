export const ABOUT_SECTION_KEYS = [
  "about-hero",
  "about-intro",
  "about-journey",
  "about-leadership",
  "about-vision",
  "about-mission",
  "about-cta",
] as const;

export const ABOUT_SECTION_DEFINITIONS = [
  { key: ABOUT_SECTION_KEYS[0], label: "Page heading", defaultOrder: 0 },
  { key: ABOUT_SECTION_KEYS[1], label: "Who We Are", defaultOrder: 1 },
  { key: ABOUT_SECTION_KEYS[2], label: "Our Journey", defaultOrder: 2 },
  { key: ABOUT_SECTION_KEYS[3], label: "Leadership", defaultOrder: 3 },
  { key: ABOUT_SECTION_KEYS[4], label: "Our Vision", defaultOrder: 4 },
  { key: ABOUT_SECTION_KEYS[5], label: "Our Mission", defaultOrder: 5 },
  { key: ABOUT_SECTION_KEYS[6], label: "Closing call to action", defaultOrder: 6 },
] as const;

export type AboutSectionKey = (typeof ABOUT_SECTION_KEYS)[number];

export const ABOUT_LEADERSHIP_ROLES = [
  "Director",
  "Managing Director",
] as const;

export type AboutLeadershipRole = (typeof ABOUT_LEADERSHIP_ROLES)[number];

export function isAboutSectionKey(value: string): value is AboutSectionKey {
  return ABOUT_SECTION_KEYS.some((key) => key === value);
}

export function isAboutLeadershipRole(
  value: string,
): value is AboutLeadershipRole {
  return ABOUT_LEADERSHIP_ROLES.some((role) => role === value);
}
