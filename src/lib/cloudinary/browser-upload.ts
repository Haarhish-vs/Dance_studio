"use client";

import { z } from "zod";
import type { CloudinaryFolderKey } from "@/config/cloudinary-folders";

const signatureResponseSchema = z
  .object({
    apiKey: z.string(),
    cloudName: z.string(),
    folder: z.string(),
    signature: z.string(),
    timestamp: z.number().int(),
  })
  .strict();

const uploadResponseSchema = z
  .object({
    secure_url: z.string().url(),
    public_id: z.string(),
  })
  .passthrough();

export async function uploadImage(
  file: File,
  folder: CloudinaryFolderKey,
): Promise<{ secureUrl: string; publicId: string }> {
  if (!file.type.startsWith("image/")) {
    throw new TypeError("Only image files can be uploaded.");
  }

  const signatureResponse = await fetch("/api/cloudinary/signature", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ folder }),
  });

  if (!signatureResponse.ok) {
    throw new Error(
      `Cloudinary signing failed (HTTP ${signatureResponse.status}).`,
    );
  }

  let signatureInput: unknown;

  try {
    signatureInput = await signatureResponse.json();
  } catch {
    throw new Error("Cloudinary returned an invalid signing response.");
  }

  const signature = signatureResponseSchema.safeParse(signatureInput);

  if (!signature.success) {
    throw new Error("Cloudinary returned an invalid signing response.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signature.data.apiKey);
  formData.append("folder", signature.data.folder);
  formData.append("signature", signature.data.signature);
  formData.append("timestamp", String(signature.data.timestamp));

  const uploadResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.data.cloudName)}/image/upload`,
    { method: "POST", body: formData },
  );

  if (!uploadResponse.ok) {
    throw new Error(`Cloudinary upload failed (HTTP ${uploadResponse.status}).`);
  }

  let uploadInput: unknown;

  try {
    uploadInput = await uploadResponse.json();
  } catch {
    throw new Error("Cloudinary returned an invalid upload response.");
  }

  const uploaded = uploadResponseSchema.safeParse(uploadInput);

  if (!uploaded.success) {
    throw new Error("Cloudinary returned an invalid upload response.");
  }

  return {
    secureUrl: uploaded.data.secure_url,
    publicId: uploaded.data.public_id,
  };
}
