import "server-only";

import { cloudinaryFolders, type CloudinaryFolderKey } from "@/config/cloudinary-folders";
import { getCloudinaryClient } from "@/lib/cloudinary/client";
import { deleteImageAdjustmentMetadata } from "@/lib/images/adjustment-data";

export async function deleteCloudinaryImage(
  publicId: string,
  folder: CloudinaryFolderKey,
) {
  const expectedPrefix = `${cloudinaryFolders[folder]}/`;

  if (!publicId.startsWith(expectedPrefix)) {
    throw new Error("Cloudinary asset is outside the expected folder.");
  }

  const result = await getCloudinaryClient().uploader.destroy(publicId, {
    invalidate: true,
    resource_type: "image",
  });

  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error("Cloudinary could not delete the image.");
  }
  await deleteImageAdjustmentMetadata(publicId);
}
