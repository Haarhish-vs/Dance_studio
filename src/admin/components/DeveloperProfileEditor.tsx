"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink, Save } from "lucide-react";
import { useState, type FormEvent } from "react";
import ImageUploader from "@/admin/components/ImageUploader";
import { sendAdminMutation } from "@/admin/components/admin-api";
import type { DeveloperProfile } from "@/features/developer/data";

type EditableTextField =
  | "full_name"
  | "designation"
  | "experience"
  | "headline"
  | "bio"
  | "contact_link";

type EditableDeveloperProfile = Omit<
  DeveloperProfile,
  "designation" | "experience" | "bio" | "headline"
> & {
  designation: string;
  experience: string;
  bio: string;
  headline: string;
};

export default function DeveloperProfileEditor({
  initialData,
}: {
  initialData: DeveloperProfile;
}) {
  const [data, setData] = useState<EditableDeveloperProfile>({
    ...initialData,
    designation: initialData.designation ?? "",
    experience: initialData.experience ?? "",
    bio: initialData.bio ?? "",
    headline: initialData.headline ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  function updateText(field: EditableTextField, value: string) {
    setData((current) => ({ ...current, [field]: value }));
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setNotice(null);
    try {
      const result = await sendAdminMutation(
        "/api/admin/developer-profile",
        "PATCH",
        {
          ...(data.id ? { id: data.id } : {}),
          full_name: data.full_name.trim(),
          designation: data.designation.trim(),
          experience: data.experience.trim(),
          bio: data.bio.trim(),
          headline: data.headline.trim(),
          clients_count: data.clients_count,
          contact_link: data.contact_link?.trim() || null,
          profile_image_url: data.profile_image_url,
          cloudinary_public_id: data.cloudinary_public_id,
          banner_image_url: data.banner_image_url,
          banner_cloudinary_public_id: data.banner_cloudinary_public_id,
          is_published: data.is_published,
        },
      );
      setNotice({
        type: "success",
        message: result.warning ?? "Developer profile saved.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to save the developer profile.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="theme-page min-h-screen px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              className="mb-3 inline-flex items-center gap-2 text-sm text-muted hover:text-accent"
              href="/admin/dashboard"
            >
              <ArrowLeft aria-hidden="true" size={16} />
              Dashboard
            </Link>
            <h1 className="font-heading text-3xl text-accent sm:text-4xl">
              Software Developer Profile
            </h1>
            <p className="mt-2 text-sm text-muted">
              Manage the public introduction and contact details for the
              Software &amp; Digital Solutions service.
            </p>
          </div>
          <Link
            className="inline-flex items-center gap-2 rounded border border-border px-4 py-3 text-accent hover:bg-accent/10"
            href="/software-digital-solutions"
            rel="noreferrer"
            target="_blank"
          >
            View public page
            <ExternalLink aria-hidden="true" size={16} />
          </Link>
        </div>

        {notice && (
          <p
            aria-live="polite"
            className={`mb-6 rounded-lg border px-4 py-3 text-sm ${
              notice.type === "error"
                ? "border-red-500/40 bg-red-950/30 text-red-200"
                : "border-border bg-surface text-accent"
            }`}
            role={notice.type === "error" ? "alert" : "status"}
          >
            {notice.message}
          </p>
        )}

        <form
          className="grid gap-6 rounded-xl border border-border bg-surface p-5 sm:p-8"
          onSubmit={saveProfile}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-sm text-muted">
              Developer name
              <input
                className="rounded border border-border bg-background px-3 py-2 text-ivory"
                maxLength={120}
                onChange={(event) =>
                  updateText("full_name", event.currentTarget.value)
                }
                required
                value={data.full_name}
              />
            </label>
            <label className="grid gap-2 text-sm text-muted">
              Designation
              <input
                className="rounded border border-border bg-background px-3 py-2 text-ivory"
                maxLength={120}
                onChange={(event) =>
                  updateText("designation", event.currentTarget.value)
                }
                required
                value={data.designation}
              />
            </label>
            <label className="grid gap-2 text-sm text-muted">
              Experience
              <input
                className="rounded border border-border bg-background px-3 py-2 text-ivory"
                maxLength={200}
                onChange={(event) =>
                  updateText("experience", event.currentTarget.value)
                }
                required
                value={data.experience}
              />
            </label>
            <label className="grid gap-2 text-sm text-muted">
              Clients served
              <input
                className="rounded border border-border bg-background px-3 py-2 text-ivory"
                max={9999}
                min={0}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setData((current) => ({
                    ...current,
                    clients_count: value === "" ? null : Number(value),
                  }));
                }}
                type="number"
                value={data.clients_count ?? ""}
              />
            </label>
          </div>

          <label className="grid gap-2 text-sm text-muted">
            Headline
            <input
              className="rounded border border-border bg-background px-3 py-2 text-ivory"
              maxLength={200}
              onChange={(event) =>
                updateText("headline", event.currentTarget.value)
              }
              required
              value={data.headline}
            />
          </label>

          <label className="grid gap-2 text-sm text-muted">
            Professional introduction
            <textarea
              className="min-h-36 rounded border border-border bg-background px-3 py-2 text-ivory"
              maxLength={5000}
              onChange={(event) => updateText("bio", event.currentTarget.value)}
              required
              value={data.bio}
            />
          </label>

          <label className="grid gap-2 text-sm text-muted">
            Hire Me contact link
            <input
              className="rounded border border-border bg-background px-3 py-2 text-ivory"
              maxLength={500}
              onChange={(event) =>
                updateText("contact_link", event.currentTarget.value)
              }
              placeholder="https://…, mailto:…, or tel:… (blank uses WhatsApp)"
              type="text"
              value={data.contact_link ?? ""}
            />
          </label>

          <div className="grid gap-6 rounded-lg border border-border p-4 sm:grid-cols-2">
            <div className="grid content-start gap-3">
              <ImageUploader
                aspectRatio="1:1"
                folder="developer"
                label="Developer profile photo"
                onChange={(imageUrl, publicId) =>
                  setData((current) => ({
                    ...current,
                    profile_image_url: imageUrl,
                    cloudinary_public_id: publicId,
                  }))
                }
                placementKey="developer.profile"
                publicId={data.cloudinary_public_id}
                value={data.profile_image_url}
              />
              {data.profile_image_url && (
                <button
                  className="justify-self-start text-sm text-red-300 hover:text-red-200"
                  onClick={() =>
                    setData((current) => ({
                      ...current,
                      profile_image_url: null,
                      cloudinary_public_id: null,
                      image_adjustments: null,
                    }))
                  }
                  type="button"
                >
                  Remove profile photo
                </button>
              )}
            </div>
            <div className="grid content-start gap-3">
              <ImageUploader
                aspectRatio="21:9"
                folder="developer"
                label="Cover / banner image"
                onChange={(imageUrl, publicId) =>
                  setData((current) => ({
                    ...current,
                    banner_image_url: imageUrl,
                    banner_cloudinary_public_id: publicId,
                  }))
                }
                placementKey="developer.banner"
                publicId={data.banner_cloudinary_public_id}
                value={data.banner_image_url}
              />
              {data.banner_image_url && (
                <button
                  className="justify-self-start text-sm text-red-300 hover:text-red-200"
                  onClick={() =>
                    setData((current) => ({
                      ...current,
                      banner_image_url: null,
                      banner_cloudinary_public_id: null,
                      banner_image_adjustments: null,
                    }))
                  }
                  type="button"
                >
                  Remove banner image
                </button>
              )}
            </div>
          </div>

          <label className="flex items-center gap-3 text-sm text-ivory">
            <input
              checked={data.is_published}
              onChange={(event) =>
                setData((current) => ({
                  ...current,
                  is_published: event.currentTarget.checked,
                }))
              }
              type="checkbox"
            />
            Publish developer introduction
          </label>

          <button
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-accent px-6 font-semibold text-black disabled:cursor-wait disabled:opacity-60 sm:justify-self-start"
            disabled={saving}
            type="submit"
          >
            <Save aria-hidden="true" size={17} />
            {saving ? "Saving…" : "Save developer profile"}
          </button>
        </form>
      </div>
    </main>
  );
}
