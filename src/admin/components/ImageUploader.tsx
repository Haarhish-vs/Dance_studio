"use client";

import { ImagePlus, LoaderCircle, Upload } from "lucide-react";
import { useState } from "react";
import { uploadImage } from "@/lib/cloudinary/browser-upload";
import type { CloudinaryFolderKey } from "@/config/cloudinary-folders";

type ImageUploaderProps = {
  label: string;
  folder: CloudinaryFolderKey;
  value: string | null;
  publicId: string | null;
  onChange: (imageUrl: string, cloudinaryPublicId: string) => void;
};

export default function ImageUploader({
  label,
  folder,
  value,
  publicId,
  onChange,
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleUpload(file: File | undefined) {
    if (!file) return;

    setError("");
    setUploading(true);

    try {
      const uploaded = await uploadImage(file, folder);
      onChange(uploaded.secureUrl, uploaded.publicId);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Image upload failed.",
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-ivory">{label}</span>
        {publicId && (
          <span className="max-w-40 truncate text-xs text-muted">
            {publicId}
          </span>
        )}
      </div>
      {value ? (
        <img
          alt={`${label} preview`}
          className="h-36 w-full rounded-lg border border-border object-cover"
          src={value}
        />
      ) : (
        <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-border bg-background text-muted">
          <ImagePlus aria-hidden="true" size={30} strokeWidth={1.3} />
        </div>
      )}
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-accent transition hover:bg-accent/10">
        {uploading ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
        ) : (
          <Upload aria-hidden="true" size={16} />
        )}
        {uploading ? "Uploading…" : value ? "Replace image" : "Upload image"}
        <input
          accept="image/*"
          className="sr-only"
          disabled={uploading}
          onChange={(event) => {
            void handleUpload(event.currentTarget.files?.[0]);
            event.currentTarget.value = "";
          }}
          type="file"
        />
      </label>
      {error && (
        <p className="text-sm text-red-300" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}