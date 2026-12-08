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
} as const;

export type CloudinaryFolderKey = keyof typeof cloudinaryFolders;