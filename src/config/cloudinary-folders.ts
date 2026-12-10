export const cloudinaryFolderKeys = [
  "homepage",
  "services",
  "wedding",
  "fancyDress",
  "bharatham",
  "achievements",
  "videos",
  "gallery",
  "leadership",
  "about",
  "developer",
] as const;

export type CloudinaryFolderKey = (typeof cloudinaryFolderKeys)[number];

export const cloudinaryFolders = {
  homepage: "Sri_Abinayas/homepage",
  services: "Sri_Abinayas/services",
  wedding: "Sri_Abinayas/wedding",
  fancyDress: "Sri_Abinayas/fancy-dress",
  bharatham: "Sri_Abinayas/bharatham",
  achievements: "Sri_Abinayas/achievements",
  videos: "Sri_Abinayas/videos",
  gallery: "Sri_Abinayas/gallery",
  leadership: "Sri_Abinayas/leadership",
  about: "Sri_Abinayas/about",
  developer: "Sri_Abinayas/developer",
} satisfies Record<CloudinaryFolderKey, string>;