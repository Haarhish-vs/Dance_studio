"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import ImageUploader from "@/admin/components/ImageUploader";
import { omitImageAdjustment } from "@/lib/images/adjustment-types";
import {
  ABOUT_LEADERSHIP_ROLES,
  ABOUT_SECTION_DEFINITIONS,
  type AboutSectionKey,
} from "@/features/about/data";
import type {
  AboutLeader,
  AboutPageData,
  AboutSection,
} from "@/features/about/services/about";

type SectionDraft = Omit<
  AboutSection,
  "id" | "title" | "subtitle" | "description"
> & {
  id?: string;
  title: string;
  subtitle: string;
  description: string;
};

type LeaderDraft = Omit<
  AboutLeader,
  "id" | "full_name" | "biography" | "experience"
> & {
  id?: string;
  full_name: string;
  biography: string;
  experience: string;
};

type Status = { kind: "success" | "warning" | "error"; message: string };

function toSectionDraft(section: AboutSection): SectionDraft {
  return {
    ...section,
    title: section.title ?? "",
    subtitle: section.subtitle ?? "",
    description: section.description ?? "",
  };
}

function toLeaderDraft(leader: AboutLeader): LeaderDraft {
  return {
    ...leader,
    full_name: leader.full_name ?? "",
    biography: leader.biography ?? "",
    experience: leader.experience ?? "",
  };
}

async function getResponseData(response: Response) {
  try {
    const body: unknown = await response.json();
    return typeof body === "object" && body !== null ? body : null;
  } catch {
    return null;
  }
}

function responseMessage(body: object | null, key: "error" | "warning") {
  if (!body) return null;

  const value =
    key === "error" && "error" in body
      ? body.error
      : key === "warning" && "warning" in body
        ? body.warning
        : null;
  return typeof value === "string" ? value : null;
}

function responseId(body: object | null) {
  if (!body || !("id" in body) || typeof body.id !== "string") {
    return null;
  }

  return body.id;
}

export default function AboutEditor({
  initialData,
}: {
  initialData: AboutPageData;
}) {
  const [sections, setSections] = useState<SectionDraft[]>(
    initialData.sections.map(toSectionDraft),
  );
  const [leaders, setLeaders] = useState<LeaderDraft[]>(
    initialData.leaders.map(toLeaderDraft),
  );
  const [saving, setSaving] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);

  const sectionByKey = new Map(
    sections.map((section) => [section.section_key, section]),
  );
  const orderedSections = [...sections].sort(
    (first, second) => first.sort_order - second.sort_order,
  );
  const missingSections = ABOUT_SECTION_DEFINITIONS.filter(
    ({ key }) => !sectionByKey.has(key),
  );
  const presentRoles = new Set(leaders.map((leader) => leader.designation));
  const missingRoles = ABOUT_LEADERSHIP_ROLES.filter(
    (role) => !presentRoles.has(role),
  );

  function updateSection(key: AboutSectionKey, update: Partial<SectionDraft>) {
    setSections((current) =>
      current.map((section) =>
        section.section_key === key ? { ...section, ...update } : section,
      ),
    );
  }

  function updateLeader(
    designation: LeaderDraft["designation"],
    update: Partial<LeaderDraft>,
  ) {
    setLeaders((current) =>
      current.map((leader) =>
        leader.designation === designation ? { ...leader, ...update } : leader,
      ),
    );
  }

  function addSection(key: AboutSectionKey) {
    const definition = ABOUT_SECTION_DEFINITIONS.find((item) => item.key === key);
    if (!definition) return;

    setSections((current) => [
      ...current,
      {
        section_key: key,
        title: definition.label,
        subtitle: "",
        description: "",
        seo_title: null,
        seo_description: null,
        image_alt_text: null,
        image_url: null,
        cloudinary_public_id: null,
        is_visible: false,
        sort_order: definition.defaultOrder,
      },
    ]);
  }

  function addLeader(designation: (typeof ABOUT_LEADERSHIP_ROLES)[number]) {
    setLeaders((current) => [
      ...current,
      {
        designation,
        full_name: "",
        biography: "",
        experience: "",
        image_url: null,
        cloudinary_public_id: null,
        is_active: false,
        sort_order: current.length,
      },
    ]);
  }

  async function saveSection(section: SectionDraft) {
    await saveItem(`section:${section.section_key}`, section);
  }

  async function saveLeader(leader: LeaderDraft) {
    if (!leader.full_name.trim()) {
      setStatus({ kind: "error", message: "Enter the leader's name before saving." });
      return;
    }

    await saveItem(`leader:${leader.designation}`, leader);
  }

  async function saveItem(
    key: string,
    input: SectionDraft | LeaderDraft,
  ) {
    setSaving(key);
    setStatus(null);

    try {
      const kind = "section_key" in input ? "section" : "leader";
      const { id, ...content } = omitImageAdjustment(input);
      const response = await fetch("/api/admin/about", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ kind, ...content, ...(id ? { id } : {}) }),
      });
      const body = await getResponseData(response);

      if (!response.ok) {
        setStatus({
          kind: "error",
          message:
            responseMessage(body, "error") ??
            `Save failed (HTTP ${response.status}).`,
        });
        return;
      }

      const savedId = responseId(body);
      if (!savedId) {
        setStatus({
          kind: "error",
          message: "The save response was incomplete. Reload to verify the saved content.",
        });
        return;
      }

      if ("section_key" in input) {
        setSections((current) =>
          current.map((section) =>
            section.section_key === input.section_key
              ? { ...section, id: savedId }
              : section,
          ),
        );
      } else {
        setLeaders((current) =>
          current.map((leader) =>
            leader.designation === input.designation
              ? { ...leader, id: savedId }
              : leader,
          ),
        );
      }

      const warning = responseMessage(body, "warning");
      setStatus(
        warning
          ? { kind: "warning", message: warning }
          : { kind: "success", message: "About content saved." },
      );
    } catch {
      setStatus({
        kind: "error",
        message: "Unable to reach the save service. Try again.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function deleteItem(item: SectionDraft | LeaderDraft) {
    if (!item.id) {
      if ("section_key" in item) {
        setSections((current) =>
          current.filter(
            (section) => section.section_key !== item.section_key,
          ),
        );
      } else {
        setLeaders((current) =>
          current.filter(
            (leader) => leader.designation !== item.designation,
          ),
        );
      }
      return;
    }

    const isSection = "section_key" in item;
    const kind = isSection ? "section" : "leader";
    const label = isSection
      ? ABOUT_SECTION_DEFINITIONS.find(
          (section) => section.key === item.section_key,
        )?.label ?? "section"
      : item.designation;
    if (
      !window.confirm(
        `Delete this ${label}? Its Cloudinary image will also be removed.`,
      )
    ) {
      return;
    }

    setSaving(`delete:${kind}:${item.id}`);
    setStatus(null);

    try {
      const response = await fetch("/api/admin/about", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(
          isSection
            ? { kind, id: item.id, section_key: item.section_key }
            : { kind, id: item.id },
        ),
      });
      const body = await getResponseData(response);

      if (!response.ok) {
        setStatus({
          kind: "error",
          message:
            responseMessage(body, "error") ??
            `Delete failed (HTTP ${response.status}).`,
        });
        return;
      }

      const warning = responseMessage(body, "warning");
      setStatus(
        warning
          ? { kind: "warning", message: warning }
          : { kind: "success", message: `${label} deleted.` },
      );
      if (isSection) {
        setSections((current) =>
          current.filter(
            (section) => section.section_key !== item.section_key,
          ),
        );
      } else {
        setLeaders((current) =>
          current.filter(
            (leader) => leader.designation !== item.designation,
          ),
        );
      }
    } catch {
      setStatus({
        kind: "error",
        message: "Unable to reach the delete service. Try again.",
      });
    } finally {
      setSaving(null);
    }
  }

  return (
    <main className="theme-page min-h-screen px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              className="mb-3 inline-flex items-center gap-2 text-sm text-muted hover:text-accent"
              href="/admin/dashboard"
            >
              <ArrowLeft aria-hidden="true" size={16} /> Dashboard
            </Link>
            <h1 className="font-heading text-3xl text-accent sm:text-4xl">
              About Us content
            </h1>
            <p className="mt-2 text-sm text-muted">
              Edit page sections, leadership profiles, images and publishing order.
            </p>
          </div>
          <Link
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm text-ivory hover:bg-accent/10"
            href="/about"
            target="_blank"
          >
            View About page <ExternalLink aria-hidden="true" size={15} />
          </Link>
        </div>

        {status && (
          <p
            className={`mb-6 rounded-lg border px-4 py-3 text-sm ${
              status.kind === "error"
                ? "border-red-500/40 bg-red-950/30 text-red-200"
                : status.kind === "warning"
                  ? "border-amber-400/40 bg-amber-950/30 text-amber-100"
                  : "border-border bg-surface text-accent"
            }`}
            role={status.kind === "error" ? "alert" : "status"}
          >
            {status.message}
          </p>
        )}

        <div className="space-y-8">
          <section aria-labelledby="about-sections-title" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-2xl text-ivory" id="about-sections-title">
                Page sections
              </h2>
              <span className="text-sm text-muted">
                {sections.length} of {ABOUT_SECTION_DEFINITIONS.length} sections
              </span>
            </div>

            {orderedSections.map((section) => {
              const definition = ABOUT_SECTION_DEFINITIONS.find(
                (item) => item.key === section.section_key,
              );
              const key = `section:${section.section_key}`;
              const subtitleLabel =
                section.section_key === "about-hero"
                  ? "Tagline"
                  : section.section_key === "about-journey"
                    ? "Founding year"
                    : section.section_key === "about-cta"
                      ? "Button label"
                      : "Supporting line";
              const descriptionLabel =
                section.section_key === "about-cta"
                  ? "Supporting text"
                  : section.section_key === "about-journey"
                    ? "Journey milestones (one per line)"
                    : "Description";

              return (
                <article
                  className="rounded-xl border border-border bg-surface p-5 sm:p-6"
                  key={section.id ?? section.section_key}
                >
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-heading text-xl text-accent">
                      {definition?.label ?? section.section_key}
                    </h3>
                    <label className="flex items-center gap-2 text-sm text-ivory">
                      <input
                        checked={section.is_visible ?? false}
                        onChange={(event) =>
                          updateSection(section.section_key, {
                            is_visible: event.currentTarget.checked,
                          })
                        }
                        type="checkbox"
                      />
                      Published
                    </label>
                  </div>

                  <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)]">
                    <div className="space-y-4">
                      <label className="block space-y-2 text-sm text-muted">
                        <span>Heading</span>
                        <input
                          className="w-full rounded border border-border bg-background px-3 py-2 text-ivory"
                          maxLength={160}
                          onChange={(event) =>
                            updateSection(section.section_key, {
                              title: event.currentTarget.value,
                            })
                          }
                          value={section.title}
                        />
                      </label>
                      <label className="block space-y-2 text-sm text-muted">
                        <span>{subtitleLabel}</span>
                        <input
                          className="w-full rounded border border-border bg-background px-3 py-2 text-ivory"
                          maxLength={300}
                          onChange={(event) =>
                            updateSection(section.section_key, {
                              subtitle: event.currentTarget.value,
                            })
                          }
                          value={section.subtitle}
                        />
                      </label>
                      <label className="block space-y-2 text-sm text-muted">
                        <span>{descriptionLabel}</span>
                        <textarea
                          className="min-h-28 w-full rounded border border-border bg-background px-3 py-2 text-ivory"
                          maxLength={5000}
                          onChange={(event) =>
                            updateSection(section.section_key, {
                              description: event.currentTarget.value,
                            })
                          }
                          value={section.description}
                        />
                      </label>
                      <label className="block space-y-2 text-sm text-muted">
                        <span>SEO title</span>
                        <input
                          className="w-full rounded border border-border bg-background px-3 py-2 text-ivory"
                          maxLength={160}
                          onChange={(event) =>
                            updateSection(section.section_key, {
                              seo_title: event.currentTarget.value,
                            })
                          }
                          value={section.seo_title ?? ""}
                        />
                      </label>
                      <label className="block space-y-2 text-sm text-muted">
                        <span>Meta description</span>
                        <textarea
                          className="min-h-20 w-full rounded border border-border bg-background px-3 py-2 text-ivory"
                          maxLength={320}
                          onChange={(event) =>
                            updateSection(section.section_key, {
                              seo_description: event.currentTarget.value,
                            })
                          }
                          value={section.seo_description ?? ""}
                        />
                      </label>
                    </div>

                    <div className="space-y-4">
                      <ImageUploader
                        aspectRatio={
                          section.section_key === "about-hero" ? "16:9" : "4:3"
                        }
                        folder="about"
                        label="Supporting image"
                        onChange={(image_url, cloudinary_public_id) =>
                          updateSection(section.section_key, {
                            image_url,
                            cloudinary_public_id,
                          })
                        }
                        placementKey={
                          section.section_key === "about-hero"
                            ? "about.hero"
                            : "about.section"
                        }
                        publicId={section.cloudinary_public_id}
                        value={section.image_url}
                      />
                      <label className="block space-y-2 text-sm text-muted">
                        <span>Image alt text</span>
                        <input
                          className="w-full rounded border border-border bg-background px-3 py-2 text-ivory"
                          maxLength={200}
                          onChange={(event) =>
                            updateSection(section.section_key, {
                              image_alt_text: event.currentTarget.value,
                            })
                          }
                          value={section.image_alt_text ?? ""}
                        />
                      </label>
                      {section.image_url && (
                        <button
                          className="text-sm text-red-300 hover:text-red-200"
                          onClick={() =>
                            updateSection(section.section_key as AboutSectionKey, {
                              image_url: null,
                              cloudinary_public_id: null,
                            })
                          }
                          type="button"
                        >
                          Remove image on save
                        </button>
                      )}
                      <label className="block space-y-2 text-sm text-muted">
                        <span>Display order</span>
                        <input
                          className="w-28 rounded border border-border bg-background px-3 py-2 text-ivory"
                          max={1000}
                          min={0}
                          onChange={(event) =>
                            updateSection(section.section_key as AboutSectionKey, {
                              sort_order: Number(event.currentTarget.value),
                            })
                          }
                          type="number"
                          value={section.sort_order}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap justify-end gap-3">
                    <button
                      aria-busy={saving === `delete:section:${section.id}`}
                      className="inline-flex items-center gap-2 rounded-md border border-red-500/40 px-4 py-2 text-sm text-red-200 disabled:opacity-50"
                      disabled={saving !== null}
                      onClick={() => void deleteItem(section)}
                      type="button"
                    >
                      <Trash2 aria-hidden="true" size={15} />
                      {saving === `delete:section:${section.id}` ? "Deleting…" : "Delete"}
                    </button>
                    <button
                      className="button-gold min-h-10 px-4 text-sm disabled:opacity-50"
                      disabled={saving !== null || !section.title.trim()}
                      onClick={() => void saveSection(section)}
                      type="button"
                    >
                      <Save aria-hidden="true" size={15} />
                      {saving === key ? "Saving…" : "Save section"}
                    </button>
                  </div>
                </article>
              );
            })}

            {missingSections.length > 0 && (
              <div className="rounded-xl border border-dashed border-border bg-surface/60 p-5">
                <h3 className="mb-3 font-medium text-ivory">Add a section</h3>
                <div className="flex flex-wrap gap-2">
                  {missingSections.map((section) => (
                    <button
                      className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-accent hover:bg-accent/10"
                      disabled={saving !== null}
                      key={section.key}
                      onClick={() => addSection(section.key)}
                      type="button"
                    >
                      <Plus aria-hidden="true" size={15} /> {section.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section aria-labelledby="about-leaders-title" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-2xl text-ivory" id="about-leaders-title">
                  Leadership profiles
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Profile changes are shared with the homepage leadership area.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {missingRoles.map((role) => (
                  <button
                    className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-accent hover:bg-accent/10"
                    key={role}
                    onClick={() => addLeader(role)}
                    type="button"
                  >
                    <Plus aria-hidden="true" size={15} /> Add {role}
                  </button>
                ))}
              </div>
            </div>

            {leaders.length ? (
              [...leaders]
                .sort((first, second) => first.sort_order - second.sort_order)
                .map((leader) => {
                  const key = `leader:${leader.designation}`;

                  return (
                    <article
                      className="rounded-xl border border-border bg-surface p-5 sm:p-6"
                      key={leader.id ?? leader.designation}
                    >
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-heading text-xl text-accent">
                          {leader.designation}
                        </h3>
                        <label className="flex items-center gap-2 text-sm text-ivory">
                          <input
                            checked={leader.is_active ?? false}
                            onChange={(event) =>
                              updateLeader(leader.designation, {
                                is_active: event.currentTarget.checked,
                              })
                            }
                            type="checkbox"
                          />
                          Published
                        </label>
                      </div>
                      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)]">
                        <div className="space-y-4">
                          <label className="block space-y-2 text-sm text-muted">
                            <span>Name</span>
                            <input
                              className="w-full rounded border border-border bg-background px-3 py-2 text-ivory"
                              maxLength={120}
                              onChange={(event) =>
                                updateLeader(leader.designation, {
                                  full_name: event.currentTarget.value,
                                })
                              }
                              value={leader.full_name}
                            />
                          </label>
                          <label className="block space-y-2 text-sm text-muted">
                            <span>Experience</span>
                            <input
                              className="w-full rounded border border-border bg-background px-3 py-2 text-ivory"
                              maxLength={500}
                              onChange={(event) =>
                                updateLeader(leader.designation, {
                                  experience: event.currentTarget.value,
                                })
                              }
                              value={leader.experience}
                            />
                          </label>
                          <label className="block space-y-2 text-sm text-muted">
                            <span>Biography</span>
                            <textarea
                              className="min-h-28 w-full rounded border border-border bg-background px-3 py-2 text-ivory"
                              maxLength={3000}
                              onChange={(event) =>
                                updateLeader(leader.designation, {
                                  biography: event.currentTarget.value,
                                })
                              }
                              value={leader.biography}
                            />
                          </label>
                        </div>
                        <div className="space-y-4">
                          <ImageUploader
                            aspectRatio="3:4"
                            folder="leadership"
                            label="Portrait"
                            onChange={(image_url, cloudinary_public_id) =>
                              updateLeader(leader.designation, {
                                image_url,
                                cloudinary_public_id,
                              })
                            }
                            placementKey="leadership.profile"
                            publicId={leader.cloudinary_public_id}
                            value={leader.image_url}
                          />
                          {leader.image_url && (
                            <button
                              className="text-sm text-red-300 hover:text-red-200"
                              onClick={() =>
                                updateLeader(leader.designation, {
                                  image_url: null,
                                  cloudinary_public_id: null,
                                })
                              }
                              type="button"
                            >
                              Remove image on save
                            </button>
                          )}
                          <label className="block space-y-2 text-sm text-muted">
                            <span>Display order</span>
                            <input
                              className="w-28 rounded border border-border bg-background px-3 py-2 text-ivory"
                              max={1000}
                              min={0}
                              onChange={(event) =>
                                updateLeader(leader.designation, {
                                  sort_order: Number(event.currentTarget.value),
                                })
                              }
                              type="number"
                              value={leader.sort_order}
                            />
                          </label>
                        </div>
                      </div>
                      <div className="mt-5 flex flex-wrap justify-end gap-3">
                        <button
                          aria-busy={saving === `delete:leader:${leader.id}`}
                          className="inline-flex items-center gap-2 rounded-md border border-red-500/40 px-4 py-2 text-sm text-red-200 disabled:opacity-50"
                          disabled={saving !== null}
                          onClick={() => void deleteItem(leader)}
                          type="button"
                        >
                          <Trash2 aria-hidden="true" size={15} />
                          {saving === `delete:leader:${leader.id}` ? "Deleting…" : "Delete profile"}
                        </button>
                        <button
                          className="button-gold min-h-10 px-4 text-sm disabled:opacity-50"
                          disabled={
                            saving !== null ||
                            !leader.full_name.trim()
                          }
                          onClick={() => void saveLeader(leader)}
                          type="button"
                        >
                          <Save aria-hidden="true" size={15} />
                          {saving === key ? "Saving…" : "Save profile"}
                        </button>
                      </div>
                    </article>
                  );
                })
            ) : (
              <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted">
                No leadership profiles are configured.
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
