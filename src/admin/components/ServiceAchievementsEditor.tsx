"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import ImageUploader from "@/admin/components/ImageUploader";
import type {
  AchievementImage,
  ServiceAchievement,
} from "@/features/services/data";

type AchievementImageDraft = Omit<AchievementImage, "id"> & {
  id?: string;
  clientKey: string;
};

type AchievementDraft = Omit<ServiceAchievement, "id" | "images"> & {
  id?: string;
  clientKey: string;
  images: AchievementImageDraft[];
};

type ResponseBody = {
  id: string | null;
  error: string | null;
  warning: string | null;
};

function toDraft(achievement: ServiceAchievement): AchievementDraft {
  return {
    ...achievement,
    clientKey: achievement.id,
    images: achievement.images.map((image) => ({
      ...image,
      clientKey: image.id,
    })),
  };
}

async function readResponse(response: Response): Promise<ResponseBody> {
  try {
    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null) {
      return { id: null, error: null, warning: null };
    }

    const property = (key: string) =>
      Object.getOwnPropertyDescriptor(body, key)?.value;
    const id = property("id");
    const error = property("error");
    const warning = property("warning");
    return {
      id: typeof id === "string" ? id : null,
      error: typeof error === "string" ? error : null,
      warning: typeof warning === "string" ? warning : null,
    };
  } catch {
    return { id: null, error: null, warning: null };
  }
}

export default function ServiceAchievementsEditor({
  serviceId,
  initialAchievements,
}: {
  serviceId: string | undefined;
  initialAchievements: ServiceAchievement[];
}) {
  const [achievements, setAchievements] = useState<AchievementDraft[]>(
    initialAchievements.map(toDraft),
  );
  const [saving, setSaving] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function mutate(
    method: "POST" | "PATCH" | "DELETE",
    key: string,
    payload: object,
  ) {
    setSaving(key);
    setStatus(null);
    try {
      const response = await fetch("/api/admin/services", {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const body = await readResponse(response);
      if (!response.ok) {
        setStatus(body.error ?? `Request failed (HTTP ${response.status}).`);
        return null;
      }
      if (body.warning) setStatus(body.warning);
      return body;
    } catch {
      setStatus("Unable to reach the services API. Try again.");
      return null;
    } finally {
      setSaving(null);
    }
  }

  function addAchievement() {
    if (!serviceId) return;
    const clientKey = `achievement-${Date.now()}`;
    setAchievements((current) => [
      ...current,
      {
        clientKey,
        service_id: serviceId,
        title: "",
        description: "",
        awarding_body: "",
        recipient_name: "",
        achievement_date: null,
        year: null,
        cover_image_url: null,
        cloudinary_public_id: null,
        is_featured: false,
        is_published: false,
        sort_order: current.length,
        images: [],
      },
    ]);
  }

  async function saveAchievement(achievement: AchievementDraft) {
    if (!serviceId || !achievement.title.trim()) return;
    const key = `achievement:${achievement.clientKey}`;
    const body = await mutate(achievement.id ? "PATCH" : "POST", key, {
      kind: "achievement",
      ...(achievement.id ? { id: achievement.id } : {}),
      service_id: serviceId,
      title: achievement.title,
      description: achievement.description ?? "",
      awarding_body: achievement.awarding_body ?? "",
      recipient_name: achievement.recipient_name ?? "",
      achievement_date: achievement.achievement_date,
      year: achievement.year,
      cover_image_url: achievement.cover_image_url,
      cloudinary_public_id: achievement.cloudinary_public_id,
      is_featured: achievement.is_featured,
      is_published: achievement.is_published,
      sort_order: achievement.sort_order,
    });
    if (!body?.id) {
      if (body) setStatus("The achievement response was incomplete. Reload to verify.");
      return;
    }

    const savedId = body.id;
    setAchievements((current) =>
      current.map((item) =>
        item.clientKey === achievement.clientKey
          ? { ...item, id: savedId }
          : item,
      ),
    );
    if (!body.warning) setStatus("Achievement saved.");
  }

  async function addImage(
    achievement: AchievementDraft,
    imageUrl: string,
    publicId: string,
  ) {
    if (!achievement.id) {
      setStatus("Save this achievement before adding gallery images.");
      return;
    }
    const body = await mutate("POST", `achievement-image:${achievement.id}`, {
      kind: "achievement_image",
      achievement_id: achievement.id,
      image_url: imageUrl,
      cloudinary_public_id: publicId,
      alt_text: achievement.title,
      sort_order: achievement.images.length,
    });
    if (!body?.id) return;

    const image: AchievementImageDraft = {
      id: body.id,
      clientKey: body.id,
      achievement_id: achievement.id,
      image_url: imageUrl,
      cloudinary_public_id: publicId,
      alt_text: achievement.title,
      sort_order: achievement.images.length,
    };
    setAchievements((current) =>
      current.map((item) =>
        item.clientKey === achievement.clientKey
          ? { ...item, images: [...item.images, image] }
          : item,
      ),
    );
    if (!body.warning) setStatus("Achievement image uploaded and saved.");
  }

  async function saveImage(
    achievement: AchievementDraft,
    image: AchievementImageDraft,
  ) {
    if (!achievement.id || !image.id) return;
    const body = await mutate("PATCH", `achievement-image:${image.clientKey}`, {
      kind: "achievement_image",
      id: image.id,
      achievement_id: achievement.id,
      image_url: image.image_url,
      cloudinary_public_id: image.cloudinary_public_id,
      alt_text: image.alt_text ?? "",
      sort_order: image.sort_order,
    });
    if (body && !body.warning) setStatus("Achievement image saved.");
  }

  async function deleteItem(
    kind: "achievement" | "achievement_image",
    item: AchievementDraft | AchievementImageDraft,
  ) {
    if (!item.id || !window.confirm(`Delete this ${kind.replace("_", " ")}?`)) {
      return;
    }
    let payload: object;
    let achievementId: string | null = null;
    if (kind === "achievement") {
      if (!serviceId) return;
      payload = {
          kind,
          id: item.id,
          service_id: serviceId,
        };
    } else {
      if (!("achievement_id" in item)) return;
      achievementId = item.achievement_id;
      payload = {
        kind,
        id: item.id,
        achievement_id: achievementId,
      };
    }

    const body = await mutate("DELETE", `delete:${kind}:${item.id}`, payload);
    if (!body) return;

    if (kind === "achievement") {
      setAchievements((current) =>
        current.filter((achievement) => achievement.id !== item.id),
      );
    } else {
      setAchievements((current) =>
        current.map((achievement) =>
          achievement.id === achievementId
            ? {
                ...achievement,
                images: achievement.images.filter(
                  (image) => image.id !== item.id,
                ),
              }
            : achievement,
        ),
      );
    }
    if (!body.warning) setStatus("Achievement content deleted.");
  }

  function updateAchievement(
    clientKey: string,
    update: Partial<AchievementDraft>,
  ) {
    setAchievements((current) =>
      current.map((achievement) =>
        achievement.clientKey === clientKey
          ? { ...achievement, ...update }
          : achievement,
      ),
    );
  }

  function updateImage(
    achievementKey: string,
    imageKey: string,
    update: Partial<AchievementImageDraft>,
  ) {
    setAchievements((current) =>
      current.map((achievement) =>
        achievement.clientKey === achievementKey
          ? {
              ...achievement,
              images: achievement.images.map((image) =>
                image.clientKey === imageKey
                  ? { ...image, ...update }
                  : image,
              ),
            }
          : achievement,
      ),
    );
  }

  return (
    <section className="mt-6 rounded-lg border border-border/70 bg-background/40 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-heading text-lg text-accent">Achievements</h4>
          <p className="mt-1 text-xs text-muted">
            Manage service-specific achievement entries and images.
          </p>
        </div>
        <button
          className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-accent disabled:opacity-50"
          disabled={!serviceId || saving !== null}
          onClick={addAchievement}
          type="button"
        >
          <Plus aria-hidden="true" size={15} /> Add achievement
        </button>
      </div>

      {status && (
        <p className="mb-4 rounded-md border border-border px-3 py-2 text-sm text-accent" role="status">
          {status}
        </p>
      )}

      {!serviceId ? (
        <p className="text-sm text-muted">Save the service before managing achievements.</p>
      ) : achievements.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted">
          No achievements have been added to this service.
        </p>
      ) : (
        <div className="space-y-4">
          {achievements.map((achievement) => (
            <article
              className="rounded-lg border border-border p-4"
              key={achievement.clientKey}
            >
              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-2 text-sm text-muted">
                  Achievement heading
                  <input
                    className="rounded border border-border bg-surface px-3 py-2 text-ivory"
                    maxLength={160}
                    onChange={(event) =>
                      updateAchievement(achievement.clientKey, {
                        title: event.currentTarget.value,
                      })
                    }
                    value={achievement.title}
                  />
                </label>
                <label className="grid gap-2 text-sm text-muted">
                  Awarding body
                  <input
                    className="rounded border border-border bg-surface px-3 py-2 text-ivory"
                    maxLength={160}
                    onChange={(event) =>
                      updateAchievement(achievement.clientKey, {
                        awarding_body: event.currentTarget.value,
                      })
                    }
                    value={achievement.awarding_body ?? ""}
                  />
                </label>
                <label className="grid gap-2 text-sm text-muted md:col-span-2">
                  Description
                  <textarea
                    className="min-h-20 rounded border border-border bg-surface px-3 py-2 text-ivory"
                    maxLength={2000}
                    onChange={(event) =>
                      updateAchievement(achievement.clientKey, {
                        description: event.currentTarget.value,
                      })
                    }
                    value={achievement.description ?? ""}
                  />
                </label>
                <label className="grid gap-2 text-sm text-muted">
                  Recipient
                  <input
                    className="rounded border border-border bg-surface px-3 py-2 text-ivory"
                    maxLength={160}
                    onChange={(event) =>
                      updateAchievement(achievement.clientKey, {
                        recipient_name: event.currentTarget.value,
                      })
                    }
                    value={achievement.recipient_name ?? ""}
                  />
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <label className="grid gap-2 text-sm text-muted">
                    Year
                    <input
                      className="min-w-0 rounded border border-border bg-surface px-3 py-2 text-ivory"
                      max={2200}
                      min={1900}
                      onChange={(event) =>
                        updateAchievement(achievement.clientKey, {
                          year: event.currentTarget.value
                            ? Number(event.currentTarget.value)
                            : null,
                        })
                      }
                      type="number"
                      value={achievement.year ?? ""}
                    />
                  </label>
                  <label className="col-span-2 grid gap-2 text-sm text-muted">
                    Achievement date
                    <input
                      className="min-w-0 rounded border border-border bg-surface px-3 py-2 text-ivory"
                      onChange={(event) =>
                        updateAchievement(achievement.clientKey, {
                          achievement_date: event.currentTarget.value || null,
                        })
                      }
                      type="date"
                      value={achievement.achievement_date ?? ""}
                    />
                  </label>
                </div>
                <label className="grid w-28 gap-2 text-sm text-muted">
                  Display order
                  <input
                    className="rounded border border-border bg-surface px-3 py-2 text-ivory"
                    max={1000}
                    min={0}
                    onChange={(event) =>
                      updateAchievement(achievement.clientKey, {
                        sort_order: Number(event.currentTarget.value),
                      })
                    }
                    type="number"
                    value={achievement.sort_order}
                  />
                </label>
                <label className="flex items-center gap-2 text-sm text-ivory">
                  <input
                    checked={achievement.is_published}
                    className="accent-accent"
                    onChange={(event) =>
                      updateAchievement(achievement.clientKey, {
                        is_published: event.currentTarget.checked,
                      })
                    }
                    type="checkbox"
                  />
                  Published
                </label>
              </div>

              <div className="mt-4">
                <ImageUploader
                  aspectRatio="4:3"
                  folder="achievements"
                  label="Achievement cover image"
                  onChange={(cover_image_url, cloudinary_public_id) =>
                    updateAchievement(achievement.clientKey, {
                      cover_image_url,
                      cloudinary_public_id,
                    })
                  }
                  placementKey="achievement.cover"
                  publicId={achievement.cloudinary_public_id}
                  value={achievement.cover_image_url}
                />
                {achievement.cover_image_url && (
                  <button
                    className="mt-2 text-sm text-red-300 hover:text-red-200"
                    onClick={() =>
                      updateAchievement(achievement.clientKey, {
                        cover_image_url: null,
                        cloudinary_public_id: null,
                      })
                    }
                    type="button"
                  >
                    Remove cover image on save
                  </button>
                )}
              </div>

              {achievement.id && (
                <div className="mt-5 space-y-3">
                  <h5 className="text-sm font-medium text-ivory">Achievement gallery</h5>
                  <ImageUploader
                    aspectRatio="3:2"
                    folder="achievements"
                    label="Add achievement image"
                    onChange={(image_url, cloudinary_public_id) =>
                      void addImage(achievement, image_url, cloudinary_public_id)
                    }
                    placementKey="achievement.gallery"
                    publicId={null}
                    value={null}
                  />
                  {achievement.images.map((image) => (
                    <div
                      className="grid gap-3 rounded-md border border-border p-3 md:grid-cols-[minmax(0,1fr)_120px_auto]"
                      key={image.clientKey}
                    >
                      <ImageUploader
                        aspectRatio="3:2"
                        folder="achievements"
                        label="Gallery image"
                        onChange={(image_url, cloudinary_public_id) =>
                          updateImage(achievement.clientKey, image.clientKey, {
                            image_url,
                            cloudinary_public_id,
                          })
                        }
                        placementKey="achievement.gallery"
                        publicId={image.cloudinary_public_id}
                        value={image.image_url}
                      />
                      <label className="grid gap-2 text-sm text-muted">
                        Order
                        <input
                          className="rounded border border-border bg-surface px-2 py-2 text-ivory"
                          max={1000}
                          min={0}
                          onChange={(event) =>
                            updateImage(achievement.clientKey, image.clientKey, {
                              sort_order: Number(event.currentTarget.value),
                            })
                          }
                          type="number"
                          value={image.sort_order}
                        />
                      </label>
                      <div className="flex flex-wrap items-end gap-2">
                        <button
                          className="button-gold inline-flex items-center gap-2 px-3 py-2 text-sm disabled:opacity-50"
                          disabled={saving !== null}
                          onClick={() => void saveImage(achievement, image)}
                          type="button"
                        >
                          <Save aria-hidden="true" size={14} /> Save image
                        </button>
                        <button
                          className="rounded-md border border-red-500/40 px-3 py-2 text-sm text-red-200 disabled:opacity-50"
                          disabled={saving !== null}
                          onClick={() =>
                            void deleteItem("achievement_image", image)
                          }
                          type="button"
                        >
                          Delete image
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                {achievement.id && achievement.images.length === 0 && (
                  <button
                    className="inline-flex items-center gap-2 rounded-md border border-red-500/40 px-3 py-2 text-sm text-red-200 disabled:opacity-50"
                    disabled={saving !== null}
                    onClick={() =>
                      void deleteItem("achievement", achievement)
                    }
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={14} /> Delete achievement
                  </button>
                )}
                <button
                  className="button-gold inline-flex items-center gap-2 px-3 py-2 text-sm disabled:opacity-50"
                  disabled={
                    saving !== null || !achievement.title.trim()
                  }
                  onClick={() => void saveAchievement(achievement)}
                  type="button"
                >
                  <Save aria-hidden="true" size={14} />
                  {saving === `achievement:${achievement.clientKey}`
                    ? "Saving…"
                    : "Save achievement"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
