"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ImageUploader from "@/admin/components/ImageUploader";
import { omitImageAdjustment } from "@/lib/images/adjustment-types";
import { LEADERSHIP_ROLES } from "@/features/home/data";
import type {
  HomepageData,
  HomepageLeader,
  HomepageService,
} from "@/features/home/services/homepage";

type HomepageEditorData = {
  hero: HomepageData["hero"];
  about: NonNullable<HomepageData["about"]>;
  services: HomepageService[];
  leaders: HomepageLeader[];
};

type SaveKind = "hero" | "about" | `service:${string}` | `leader:${string}`;

export default function HomepageEditor({
  initialData,
}: {
  initialData: HomepageEditorData;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [saving, setSaving] = useState<SaveKind | null>(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  async function save(kind: SaveKind, payload: Record<string, unknown>) {
    setSaving(kind);
    setStatus("");

    try {
      const response = await fetch("/api/admin/homepage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let errorMessage = `Save failed (HTTP ${response.status}).`;

        try {
          const result: unknown = await response.json();

          if (
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
          ) {
            errorMessage = result.error;
          }
        } catch {
          setStatus(errorMessage);
          return;
        }

        setStatus(errorMessage);
        return;
      }

      setStatus("Homepage content saved.");
      router.refresh();
    } catch {
      setStatus("Unable to reach the save service. Try again.");
    } finally {
      setSaving(null);
    }
  }

  async function remove(
    kind: "hero" | "about" | "leader" | "service",
    id: string | undefined,
    slug?: string,
  ) {
    if (!id || !window.confirm("Delete this homepage content?")) return;

    const saveKey: SaveKind =
      kind === "service"
        ? `service:${slug ?? ""}`
        : kind === "leader"
          ? `leader:${slug ?? ""}`
          : kind;
    setSaving(saveKey);
    setStatus("");

    try {
      const response = await fetch("/api/admin/homepage", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(
          kind === "service" ? { kind, id, slug } : { kind, id },
        ),
      });

      if (!response.ok) {
        let errorMessage = `Delete failed (HTTP ${response.status}).`;

        try {
          const result: unknown = await response.json();

          if (
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
          ) {
            errorMessage = result.error;
          }
        } catch {
          setStatus(errorMessage);
          return;
        }

        setStatus(errorMessage);
        return;
      }

      setStatus("Homepage content deleted.");
      router.refresh();
    } catch {
      setStatus("Unable to reach the delete service. Try again.");
    } finally {
      setSaving(null);
    }
  }

  function updateHero<K extends keyof HomepageEditorData["hero"]>(
    key: K,
    value: HomepageEditorData["hero"][K],
  ) {
    setData((current) => ({
      ...current,
      hero: { ...current.hero, [key]: value },
    }));
  }

  function updateAbout<K extends keyof HomepageEditorData["about"]>(
    key: K,
    value: HomepageEditorData["about"][K],
  ) {
    setData((current) => ({
      ...current,
      about: { ...current.about, [key]: value },
    }));
  }

  function updateService(
    slug: HomepageService["slug"],
    update: Partial<HomepageService>,
  ) {
    setData((current) => ({
      ...current,
      services: current.services.map((service) =>
        service.slug === slug ? { ...service, ...update } : service,
      ),
    }));
  }

  function updateLeader(
    designation: HomepageLeader["designation"],
    update: Partial<HomepageLeader>,
  ) {
    setData((current) => ({
      ...current,
      leaders: current.leaders.map((leader) =>
        leader.designation === designation
          ? { ...leader, ...update }
          : leader,
      ),
    }));
  }

  return (
    <main className="theme-page min-h-screen px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              className="mb-3 inline-flex items-center gap-2 text-sm text-muted hover:text-accent"
              href="/admin/dashboard"
            >
              <ArrowLeft aria-hidden="true" size={16} /> Dashboard
            </Link>
            <h1 className="font-heading text-3xl text-accent sm:text-4xl">
              Homepage content
            </h1>
            <p className="mt-2 text-sm text-muted">
              Edit public copy, publish cards and replace images.
            </p>
          </div>
          <Link
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm text-ivory hover:bg-accent/10"
            href="/"
            target="_blank"
          >
            View homepage <ExternalLink aria-hidden="true" size={15} />
          </Link>
        </div>

        {status && (
          <p
            className="mb-6 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-accent"
            role="status"
          >
            {status}
          </p>
        )}

        <section className="mb-8 rounded-xl border border-border bg-surface p-5 sm:p-7">
          <div className="mb-5">
            <h2 className="font-heading text-2xl">Hero</h2>
            <p className="mt-1 text-sm text-muted">
              Upload an optional hero banner; the central studio logo remains
              unchanged.
            </p>
          </div>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              void save("hero", {
                kind: "hero",
                ...omitImageAdjustment(data.hero),
              });
            }}
          >
            <label className="grid gap-2 text-sm">
              Heading
              <input
                className="rounded-md border border-border bg-background px-3 py-2 text-text"
                maxLength={160}
                onChange={(event) => updateHero("title", event.target.value)}
                required
                value={data.hero.title}
              />
            </label>
            <label className="grid gap-2 text-sm">
              Eyebrow
              <input
                className="rounded-md border border-border bg-background px-3 py-2 text-text"
                maxLength={180}
                onChange={(event) => updateHero("subtitle", event.target.value)}
                value={data.hero.subtitle}
              />
            </label>
            <label className="grid gap-2 text-sm md:col-span-2">
              Introductory text
              <textarea
                className="min-h-24 rounded-md border border-border bg-background px-3 py-2 text-text"
                maxLength={1200}
                onChange={(event) =>
                  updateHero("description", event.target.value)
                }
                value={data.hero.description}
              />
            </label>
            <div className="md:col-span-2">
              <ImageUploader
                aspectRatio="21:9"
                folder="homepage"
                label="Hero banner image"
                onChange={(image_url, cloudinary_public_id) => {
                  updateHero("image_url", image_url);
                  updateHero("cloudinary_public_id", cloudinary_public_id);
                }}
                placementKey="homepage.hero"
                publicId={data.hero.cloudinary_public_id}
                value={data.hero.image_url}
              />
            </div>
            <label className="grid gap-2 text-sm">
              SEO title
              <input
                className="rounded-md border border-border bg-background px-3 py-2 text-text"
                maxLength={160}
                onChange={(event) =>
                  updateHero("seo_title", event.currentTarget.value)
                }
                value={data.hero.seo_title ?? ""}
              />
            </label>
            <label className="grid gap-2 text-sm">
              Hero image alt text
              <input
                className="rounded-md border border-border bg-background px-3 py-2 text-text"
                maxLength={200}
                onChange={(event) =>
                  updateHero("image_alt_text", event.currentTarget.value)
                }
                value={data.hero.image_alt_text ?? ""}
              />
            </label>
            <label className="grid gap-2 text-sm md:col-span-2">
              Meta description
              <textarea
                className="min-h-20 rounded-md border border-border bg-background px-3 py-2 text-text"
                maxLength={320}
                onChange={(event) =>
                  updateHero("seo_description", event.currentTarget.value)
                }
                value={data.hero.seo_description ?? ""}
              />
            </label>
            <label className="grid gap-2 text-sm">
              Call-to-action label
              <input
                className="rounded-md border border-border bg-background px-3 py-2 text-text"
                maxLength={60}
                onChange={(event) =>
                  updateHero("button_text", event.target.value)
                }
                required
                value={data.hero.button_text}
              />
            </label>
            <label className="grid gap-2 text-sm">
              Call-to-action path
              <input
                className="rounded-md border border-border bg-background px-3 py-2 text-text"
                onChange={(event) =>
                  updateHero("button_link", event.target.value)
                }
                required
                value={data.hero.button_link}
              />
            </label>
            <label className="flex items-center gap-3 text-sm text-ivory md:col-span-2">
              <input
                checked={data.hero.is_active}
                className="accent-accent"
                onChange={(event) =>
                  updateHero("is_active", event.target.checked)
                }
                type="checkbox"
              />
              Show hero section
            </label>
            <button
              className="inline-flex w-fit items-center gap-2 rounded-md bg-accent px-4 py-2 font-semibold text-black disabled:opacity-60"
              disabled={saving === "hero"}
              type="submit"
            >
              <Save aria-hidden="true" size={16} />
              {saving === "hero" ? "Saving…" : "Save hero"}
            </button>
            {data.hero.id && (
              <button
                className="w-fit rounded-md border border-red-400/50 px-4 py-2 text-sm text-red-200 hover:bg-red-400/10 disabled:opacity-60"
                disabled={saving === "hero"}
                onClick={() => void remove("hero", data.hero.id)}
                type="button"
              >
                Delete hero
              </button>
            )}
          </form>
        </section>

        <section className="mb-8 rounded-xl border border-border bg-surface p-5 sm:p-7">
          <div className="mb-5">
            <h2 className="font-heading text-2xl">About Sri Abinayas</h2>
            <p className="mt-1 text-sm text-muted">
              Image uploads are signed on the server and stored in the
              homepage folder.
            </p>
          </div>
          <form
            className="grid gap-5 md:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              void save("about", {
                kind: "about",
                ...omitImageAdjustment(data.about),
              });
            }}
          >
            <div className="grid content-start gap-4">
              <label className="grid gap-2 text-sm">
                Heading
                <input
                  className="rounded-md border border-border bg-background px-3 py-2 text-text"
                  maxLength={160}
                  onChange={(event) => updateAbout("title", event.target.value)}
                  required
                  value={data.about.title}
                />
              </label>
              <label className="grid gap-2 text-sm">
                Eyebrow
                <input
                  className="rounded-md border border-border bg-background px-3 py-2 text-text"
                  maxLength={180}
                  onChange={(event) =>
                    updateAbout("subtitle", event.target.value)
                  }
                  value={data.about.subtitle}
                />
              </label>
              <label className="grid gap-2 text-sm">
                About copy
                <textarea
                  className="min-h-40 rounded-md border border-border bg-background px-3 py-2 text-text"
                  maxLength={2000}
                  onChange={(event) =>
                    updateAbout("description", event.target.value)
                  }
                  required
                  value={data.about.description}
                />
              </label>
              <label className="grid gap-2 text-sm">
                SEO title
                <input
                  className="rounded-md border border-border bg-background px-3 py-2 text-text"
                  maxLength={160}
                  onChange={(event) =>
                    updateAbout("seo_title", event.currentTarget.value)
                  }
                  value={data.about.seo_title ?? ""}
                />
              </label>
              <label className="grid gap-2 text-sm">
                Meta description
                <textarea
                  className="min-h-20 rounded-md border border-border bg-background px-3 py-2 text-text"
                  maxLength={320}
                  onChange={(event) =>
                    updateAbout("seo_description", event.currentTarget.value)
                  }
                  value={data.about.seo_description ?? ""}
                />
              </label>
              <label className="flex items-center gap-3 text-sm text-ivory">
                <input
                  checked={data.about.is_visible}
                  className="accent-accent"
                  onChange={(event) =>
                    updateAbout("is_visible", event.target.checked)
                  }
                  type="checkbox"
                />
                Show About section
              </label>
            </div>
            <ImageUploader
              aspectRatio="4:3"
              folder="homepage"
              label="About image"
              onChange={(image_url, cloudinary_public_id) => {
                updateAbout("image_url", image_url);
                updateAbout("cloudinary_public_id", cloudinary_public_id);
              }}
              placementKey="homepage.about"
              publicId={data.about.cloudinary_public_id}
              value={data.about.image_url}
            />
            <label className="grid gap-2 text-sm">
              About image alt text
              <input
                className="rounded-md border border-border bg-background px-3 py-2 text-text"
                maxLength={200}
                onChange={(event) =>
                  updateAbout("image_alt_text", event.currentTarget.value)
                }
                value={data.about.image_alt_text ?? ""}
              />
            </label>
            <button
              className="inline-flex w-fit items-center gap-2 rounded-md bg-accent px-4 py-2 font-semibold text-black disabled:opacity-60 md:col-span-2"
              disabled={saving === "about"}
              type="submit"
            >
              <Save aria-hidden="true" size={16} />
              {saving === "about" ? "Saving…" : "Save About section"}
            </button>
            {data.about.id && (
              <button
                className="w-fit rounded-md border border-red-400/50 px-4 py-2 text-sm text-red-200 hover:bg-red-400/10 disabled:opacity-60 md:col-span-2"
                disabled={saving === "about"}
                onClick={() => void remove("about", data.about.id)}
                type="button"
              >
                Delete About section
              </button>
            )}
          </form>
        </section>

        <section className="mb-8 rounded-xl border border-border bg-surface p-5 sm:p-7">
          <div className="mb-5">
            <h2 className="font-heading text-2xl">Leadership portraits</h2>
            <p className="mt-1 text-sm text-muted">
              Add the correct names, then upload or replace each portrait.
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {LEADERSHIP_ROLES.map((designation) => {
              const leader = data.leaders.find(
                (item) => item.designation === designation,
              );
              if (!leader) return null;
              const saveKey = `leader:${designation}` as const;

              return (
                <form
                  className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-2"
                  key={designation}
                  onSubmit={(event) => {
                    event.preventDefault();
                    void save(saveKey, {
                      kind: "leader",
                      ...omitImageAdjustment(leader),
                    });
                  }}
                >
                  <label className="grid content-start gap-2 text-sm">
                    {designation} name
                    <input
                      className="rounded-md border border-border bg-background px-3 py-2 text-text"
                      maxLength={100}
                      onChange={(event) =>
                        updateLeader(designation, {
                          full_name: event.target.value,
                        })
                      }
                      required
                      value={leader.full_name}
                    />
                    <span className="text-xs text-muted">
                      This exact role label is shown with the portrait.
                    </span>
                  </label>
                  <ImageUploader
                    aspectRatio="3:4"
                    folder="leadership"
                    label={`${designation} portrait`}
                    onChange={(image_url, cloudinary_public_id) =>
                      updateLeader(designation, {
                        image_url,
                        cloudinary_public_id,
                      })
                    }
                    placementKey="leadership.profile"
                    publicId={leader.cloudinary_public_id}
                    value={leader.image_url}
                  />
                  <label className="flex items-center gap-3 text-sm text-ivory sm:col-span-2">
                    <input
                      checked={leader.is_active}
                      className="accent-accent"
                      onChange={(event) =>
                        updateLeader(designation, {
                          is_active: event.target.checked,
                        })
                      }
                      type="checkbox"
                    />
                    Publish this profile
                  </label>
                  <button
                    className="inline-flex w-fit items-center gap-2 rounded-md bg-accent px-4 py-2 font-semibold text-black disabled:opacity-60 sm:col-span-2"
                    disabled={saving === saveKey}
                    type="submit"
                  >
                    <Save aria-hidden="true" size={16} />
                    {saving === saveKey ? "Saving…" : `Save ${designation}`}
                  </button>
                  {leader.id && (
                    <button
                      className="w-fit rounded-md border border-red-400/50 px-4 py-2 text-sm text-red-200 hover:bg-red-400/10 disabled:opacity-60 sm:col-span-2"
                      disabled={saving === saveKey}
                      onClick={() => void remove("leader", leader.id, designation)}
                      type="button"
                    >
                      Delete {designation}
                    </button>
                  )}
                </form>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface p-5 sm:p-7">
          <div className="mb-5">
            <h2 className="font-heading text-2xl">Core services</h2>
            <p className="mt-1 text-sm text-muted">
              Each service saves independently. Unpublished services are hidden
              from the public homepage.
            </p>
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            {data.services.map((service) => {
              const saveKey = `service:${service.slug}` as const;

              return (
                <form
                  className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-2"
                  key={service.slug}
                  onSubmit={(event) => {
                    event.preventDefault();
                    void save(saveKey, {
                      kind: "service",
                      ...omitImageAdjustment(service),
                    });
                  }}
                >
                  <div className="grid content-start gap-4">
                    <label className="grid gap-2 text-sm">
                      Service title
                      <input
                        className="rounded-md border border-border bg-background px-3 py-2 text-text"
                        maxLength={100}
                        onChange={(event) =>
                          updateService(service.slug, {
                            name: event.target.value,
                          })
                        }
                        required
                        value={service.name}
                      />
                    </label>
                    <label className="grid gap-2 text-sm">
                      Description
                      <textarea
                        className="min-h-20 rounded-md border border-border bg-background px-3 py-2 text-text"
                        maxLength={240}
                        onChange={(event) =>
                          updateService(service.slug, {
                            short_description: event.target.value,
                          })
                        }
                        value={service.short_description}
                      />
                    </label>
                    <label className="flex items-center gap-3 text-sm text-ivory">
                      <input
                        checked={service.is_published}
                        className="accent-accent"
                        onChange={(event) =>
                          updateService(service.slug, {
                            is_published: event.target.checked,
                          })
                        }
                        type="checkbox"
                      />
                      Publish this card
                    </label>
                    <button
                      className="inline-flex w-fit items-center gap-2 rounded-md bg-accent px-4 py-2 font-semibold text-black disabled:opacity-60"
                      disabled={saving === saveKey}
                      type="submit"
                    >
                      <Save aria-hidden="true" size={16} />
                      {saving === saveKey ? "Saving…" : "Save service"}
                    </button>
                    {service.id && (
                      <button
                        className="w-fit rounded-md border border-red-400/50 px-4 py-2 text-sm text-red-200 hover:bg-red-400/10 disabled:opacity-60"
                        disabled={saving === saveKey}
                        onClick={() =>
                          void remove("service", service.id, service.slug)
                        }
                        type="button"
                      >
                        Delete service
                      </button>
                    )}
                  </div>
                  <ImageUploader
                    aspectRatio="4:3"
                    folder="services"
                    label={`${service.name} image`}
                    onChange={(cover_image_url, cloudinary_public_id) =>
                      updateService(service.slug, {
                        cover_image_url,
                        cloudinary_public_id,
                      })
                    }
                    placementKey="service.cover"
                    publicId={service.cloudinary_public_id}
                    value={service.cover_image_url}
                  />
                  <label className="grid gap-2 text-sm sm:col-span-2">
                    Service image alt text
                    <input
                      className="rounded-md border border-border bg-background px-3 py-2 text-text"
                      maxLength={200}
                      onChange={(event) =>
                        updateService(service.slug, {
                          cover_image_alt: event.currentTarget.value,
                        })
                      }
                      value={service.cover_image_alt ?? ""}
                    />
                  </label>
                </form>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
