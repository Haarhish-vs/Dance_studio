"use client";

import { Plus, Save, Trash2, ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import ImageUploader from "@/admin/components/ImageUploader";
import type {
  Achievement,
  AchievementCategory,
  AchievementImage,
  AchievementsPageData,
} from "@/features/achievements/data";

type CategoryDraft = Omit<AchievementCategory, "id"> & {
  id?: string;
  clientKey: string;
};

type ImageDraft = AchievementImage & {
  clientKey: string;
};

type AchievementDraft = Omit<
  Achievement,
  "id" | "images" | "category_name"
> & {
  id?: string;
  clientKey: string;
  category_name: string | null;
  images: ImageDraft[];
};

type MutationResponse = {
  id: string | null;
  warning: string | null;
  error: string | null;
};

function toCategoryDraft(category: AchievementCategory): CategoryDraft {
  return { ...category, clientKey: category.id };
}

function toAchievementDraft(achievement: Achievement): AchievementDraft {
  return {
    ...achievement,
    clientKey: achievement.id,
    images: achievement.images.map((image) => ({
      ...image,
      clientKey: image.id,
    })),
  };
}

async function readResponse(response: Response): Promise<MutationResponse> {
  try {
    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null) {
      return { id: null, warning: null, error: null };
    }
    const property = (key: string) =>
      Object.getOwnPropertyDescriptor(body, key)?.value;
    const id = property("id");
    const warning = property("warning");
    const error = property("error");
    return {
      id: typeof id === "string" ? id : null,
      warning: typeof warning === "string" ? warning : null,
      error: typeof error === "string" ? error : null,
    };
  } catch {
    return { id: null, warning: null, error: null };
  }
}

export default function AchievementsAdmin({
  initialData,
}: {
  initialData: AchievementsPageData;
}) {
  const [categories, setCategories] = useState<CategoryDraft[]>(
    initialData.categories.map(toCategoryDraft),
  );
  const [achievements, setAchievements] = useState<AchievementDraft[]>(
    initialData.achievements.map(toAchievementDraft),
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  async function mutate(
    method: "POST" | "PATCH" | "DELETE",
    payload: object,
    key: string,
  ) {
    setBusy(key);
    setNotice("");
    try {
      const response = await fetch("/api/admin/achievements", {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const result = await readResponse(response);
      if (!response.ok) {
        setNotice(result.error ?? `Request failed (HTTP ${response.status}).`);
        return null;
      }
      if (result.warning) setNotice(result.warning);
      return result;
    } catch {
      setNotice("Unable to reach the achievements API. Try again.");
      return null;
    } finally {
      setBusy(null);
    }
  }

  function updateCategory(clientKey: string, patch: Partial<CategoryDraft>) {
    setCategories((current) =>
      current.map((category) =>
        category.clientKey === clientKey ? { ...category, ...patch } : category,
      ),
    );
  }

  function updateAchievement(
    clientKey: string,
    patch: Partial<AchievementDraft>,
  ) {
    setAchievements((current) =>
      current.map((achievement) =>
        achievement.clientKey === clientKey
          ? { ...achievement, ...patch }
          : achievement,
      ),
    );
  }

  function addCategory() {
    const clientKey = `category-${Date.now()}`;
    setCategories((current) => [
      ...current,
      {
        id: clientKey,
        clientKey,
        name: "",
        slug: "",
        description: null,
        is_active: true,
        sort_order: current.length * 10 + 10,
      },
    ]);
  }

  async function saveCategory(category: CategoryDraft) {
    if (!category.name.trim()) {
      setNotice("Enter a category name before saving.");
      return;
    }
    const isNew = !category.id || category.id === category.clientKey;
    const payload = {
      kind: "category",
      ...(isNew ? {} : { id: category.id }),
      name: category.name,
      description: category.description ?? "",
      is_active: category.is_active,
      sort_order: category.sort_order,
    };
    const result = await mutate(
      isNew ? "POST" : "PATCH",
      payload,
      `category:${category.clientKey}`,
    );
    if (!result?.id) {
      if (result) setNotice("The category response was incomplete. Reload to verify.");
      return;
    }
    const savedId = result.id;
    setCategories((current) =>
      current.map((item) =>
        item.clientKey === category.clientKey
            ? { ...item, id: savedId, slug: item.slug || "" }
          : item,
      ),
    );
    if (!result.warning) setNotice("Achievement category saved.");
  }

  async function deleteCategory(category: CategoryDraft) {
    if (!category.id || category.id === category.clientKey) {
      setCategories((current) =>
        current.filter((item) => item.clientKey !== category.clientKey),
      );
      return;
    }
    if (
      !window.confirm(
        "Delete this category? Achievements will remain and become uncategorized.",
      )
    ) {
      return;
    }
    const result = await mutate(
      "DELETE",
      { kind: "category", id: category.id },
      `category:${category.clientKey}`,
    );
    if (!result) return;
    setCategories((current) =>
      current.filter((item) => item.id !== category.id),
    );
    setAchievements((current) =>
      current.map((item) =>
        item.category_id === category.id
          ? { ...item, category_id: null, category_name: null }
          : item,
      ),
    );
    setNotice("Category deleted; achievement records were kept.");
  }

  function addAchievement() {
    const clientKey = `achievement-${Date.now()}`;
    const defaultCategory = categories.find(
      (category) => category.id !== category.clientKey && category.is_active,
    );
    setAchievements((current) => [
      ...current,
      {
        clientKey,
        category_id: defaultCategory?.id ?? null,
        title: "",
        description: null,
        supporting_text: null,
        recognition_details: null,
        awarding_body: null,
        recipient_name: null,
        achievement_date: null,
        year: null,
        cover_image_url: null,
        cloudinary_public_id: null,
        is_featured: false,
        is_published: false,
        sort_order: current.length * 10 + 10,
        category_name: defaultCategory?.name ?? null,
        images: [],
      },
    ]);
  }

  function achievementPayload(achievement: AchievementDraft) {
    return {
      kind: "achievement",
      ...(achievement.id ? { id: achievement.id } : {}),
      category_id: achievement.category_id,
      title: achievement.title,
      description: achievement.description ?? "",
      supporting_text: achievement.supporting_text ?? "",
      recognition_details: achievement.recognition_details ?? "",
      awarding_body: achievement.awarding_body ?? "",
      recipient_name: achievement.recipient_name ?? "",
      achievement_date: achievement.achievement_date ?? "",
      year: achievement.year,
      cover_image_url: achievement.cover_image_url,
      cloudinary_public_id: achievement.cloudinary_public_id,
      is_featured: achievement.is_featured,
      is_published: achievement.is_published,
      sort_order: achievement.sort_order,
    };
  }

  async function saveAchievement(achievement: AchievementDraft) {
    if (!achievement.title.trim()) {
      setNotice("Enter an achievement title before saving.");
      return null;
    }
    const result = await mutate(
      achievement.id ? "PATCH" : "POST",
      achievementPayload(achievement),
      `achievement:${achievement.clientKey}`,
    );
    if (!result?.id) {
      if (result) setNotice("The achievement response was incomplete. Reload to verify.");
      return null;
    }
    updateAchievement(achievement.clientKey, { id: result.id });
    if (!result.warning) setNotice("Achievement saved.");
    return result.id;
  }

  async function deleteAchievement(achievement: AchievementDraft) {
    if (!achievement.id) {
      setAchievements((current) =>
        current.filter((item) => item.clientKey !== achievement.clientKey),
      );
      return;
    }
    if (!window.confirm(`Delete "${achievement.title}" and its photographs?`)) {
      return;
    }
    const result = await mutate(
      "DELETE",
      { kind: "achievement", id: achievement.id },
      `achievement:${achievement.clientKey}`,
    );
    if (!result) return;
    setAchievements((current) =>
      current.filter((item) => item.id !== achievement.id),
    );
    setNotice(result.warning ?? "Achievement and its photographs deleted.");
  }

  async function addImage(
    achievement: AchievementDraft,
    imageUrl: string,
    publicId: string,
  ) {
    if (!achievement.id) {
      setNotice("Save the achievement before uploading its photographs.");
      return;
    }
    const sortOrder = achievement.images.length * 10 + 10;
    const result = await mutate(
      "POST",
      {
        kind: "image",
        achievement_id: achievement.id,
        image_url: imageUrl,
        cloudinary_public_id: publicId,
        alt_text: achievement.title,
        sort_order: sortOrder,
      },
      `image:${achievement.clientKey}`,
    );
    if (!result?.id) {
      if (result) setNotice("The photograph response was incomplete. Reload to verify.");
      return;
    }
    updateAchievement(achievement.clientKey, {
      images: [
        ...achievement.images,
        {
          id: result.id,
          clientKey: result.id,
          achievement_id: achievement.id,
          image_url: imageUrl,
          cloudinary_public_id: publicId,
          alt_text: achievement.title,
          sort_order: sortOrder,
        },
      ],
    });
    setNotice("Photograph uploaded and saved.");
  }

  async function replaceImage(
    achievement: AchievementDraft,
    image: ImageDraft,
    imageUrl: string,
    publicId: string,
  ) {
    if (!image.id || !achievement.id) return;
    const result = await mutate(
      "PATCH",
      {
        kind: "image",
        id: image.id,
        achievement_id: achievement.id,
        image_url: imageUrl,
        cloudinary_public_id: publicId,
        alt_text: image.alt_text,
        sort_order: image.sort_order,
      },
      `image:${image.clientKey}`,
    );
    if (!result) return;
    updateAchievement(achievement.clientKey, {
      images: achievement.images.map((item) =>
        item.clientKey === image.clientKey
          ? { ...item, image_url: imageUrl, cloudinary_public_id: publicId }
          : item,
      ),
    });
    setNotice(result.warning ?? "Photograph replaced.");
  }

  async function deleteImage(
    achievement: AchievementDraft,
    image: ImageDraft,
  ) {
    if (!image.id || !achievement.id) return;
    const result = await mutate(
      "DELETE",
      {
        kind: "image",
        id: image.id,
        achievement_id: achievement.id,
      },
      `image:${image.clientKey}`,
    );
    if (!result) return;
    const remaining = achievement.images.filter(
      (item) => item.clientKey !== image.clientKey,
    );
    updateAchievement(achievement.clientKey, {
      images: remaining,
    });
    setNotice(result.warning ?? "Photograph deleted.");
  }

  async function moveImage(
    achievement: AchievementDraft,
    imageIndex: number,
    direction: -1 | 1,
  ) {
    if (!achievement.id) return;
    const targetIndex = imageIndex + direction;
    if (targetIndex < 0 || targetIndex >= achievement.images.length) return;
    const reordered = [...achievement.images];
    [reordered[imageIndex], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[imageIndex],
    ];
    const nextImages = reordered.map((image, index) => ({
      ...image,
      sort_order: (index + 1) * 10,
    }));
    for (const image of nextImages) {
      if (!image.id) continue;
      const result = await mutate(
        "PATCH",
        {
          kind: "image",
          id: image.id,
          achievement_id: achievement.id,
          image_url: image.image_url,
          cloudinary_public_id: image.cloudinary_public_id,
          alt_text: image.alt_text,
          sort_order: image.sort_order,
        },
        `image-order:${achievement.clientKey}`,
      );
      if (!result) return;
    }
    updateAchievement(achievement.clientKey, { images: nextImages });
    setNotice("Photograph order saved.");
  }

  async function saveCover(
    achievement: AchievementDraft,
    imageUrl: string,
    publicId: string,
  ) {
    if (!achievement.id) return;
    const updated = {
      ...achievement,
      cover_image_url: imageUrl,
      cloudinary_public_id: publicId,
    };
    const result = await mutate(
      "PATCH",
      achievementPayload(updated),
      `cover:${achievement.clientKey}`,
    );
    if (!result) return;
    updateAchievement(achievement.clientKey, {
      cover_image_url: imageUrl,
      cloudinary_public_id: publicId,
    });
    setNotice(result.warning ?? "Cover photograph saved.");
  }

  async function clearCover(achievement: AchievementDraft) {
    if (!achievement.id || !achievement.cover_image_url) return;
    const updated = {
      ...achievement,
      cover_image_url: null,
      cloudinary_public_id: null,
    };
    const result = await mutate(
      "PATCH",
      achievementPayload(updated),
      `cover:${achievement.clientKey}`,
    );
    if (!result) return;
    updateAchievement(achievement.clientKey, {
      cover_image_url: null,
      cloudinary_public_id: null,
    });
    setNotice(result.warning ?? "Cover photograph deleted.");
  }

  async function saveImageAltText(
    achievement: AchievementDraft,
    image: ImageDraft,
  ) {
    if (!achievement.id || !image.id) return;
    const result = await mutate(
      "PATCH",
      {
        kind: "image",
        id: image.id,
        achievement_id: achievement.id,
        image_url: image.image_url,
        cloudinary_public_id: image.cloudinary_public_id,
        alt_text: image.alt_text,
        sort_order: image.sort_order,
      },
      `image:${image.clientKey}`,
    );
    if (result && !result.warning) setNotice("Photograph details saved.");
  }

  return (
    <main className="theme-page min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="achievement-admin-header">
          <div>
            <p className="achievement-eyebrow">Admin dashboard</p>
            <h1>Achievements &amp; Recognition</h1>
            <p>
              Enter verified details only. Unpublished items remain private.
            </p>
          </div>
          <Link className="achievement-admin-public-link" href="/achievements">
            View public page
          </Link>
        </header>

        {notice && (
          <p aria-live="polite" className="achievement-admin-notice">
            {notice}
          </p>
        )}

        <section aria-labelledby="achievement-categories-title" className="achievement-admin-panel">
          <div className="achievement-admin-panel__heading">
            <div>
              <p className="achievement-eyebrow">Manage filters</p>
              <h2 id="achievement-categories-title">Achievement categories</h2>
            </div>
            <button
              className="achievement-admin-button"
              onClick={addCategory}
              type="button"
            >
              <Plus aria-hidden="true" size={17} /> Add category
            </button>
          </div>
          <div className="achievement-admin-categories">
            {categories.map((category) => (
              <article className="achievement-admin-category" key={category.clientKey}>
                <label>
                  Category name
                  <input
                    maxLength={120}
                    onChange={(event) =>
                      updateCategory(category.clientKey, {
                        name: event.currentTarget.value,
                      })
                    }
                    value={category.name}
                  />
                </label>
                <label>
                  Supporting description
                  <input
                    maxLength={2000}
                    onChange={(event) =>
                      updateCategory(category.clientKey, {
                        description: event.currentTarget.value || null,
                      })
                    }
                    value={category.description ?? ""}
                  />
                </label>
                <label>
                  Display order
                  <input
                    min={0}
                    onChange={(event) =>
                      updateCategory(category.clientKey, {
                        sort_order: Number(event.currentTarget.value),
                      })
                    }
                    type="number"
                    value={category.sort_order}
                  />
                </label>
                <label className="achievement-admin-checkbox">
                  <input
                    checked={category.is_active}
                    onChange={(event) =>
                      updateCategory(category.clientKey, {
                        is_active: event.currentTarget.checked,
                      })
                    }
                    type="checkbox"
                  />
                  Visible on public page
                </label>
                <div className="achievement-admin-actions">
                  <button
                    className="achievement-admin-button"
                    disabled={busy !== null}
                    onClick={() => void saveCategory(category)}
                    type="button"
                  >
                    <Save aria-hidden="true" size={16} /> Save category
                  </button>
                  <button
                    aria-label={`Delete ${category.name || "category"}`}
                    className="achievement-admin-icon-button"
                    disabled={busy !== null}
                    onClick={() => void deleteCategory(category)}
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={17} />
                  </button>
                </div>
              </article>
            ))}
            {!categories.length && (
              <p className="achievement-admin-empty">
                No categories yet. Add one to organize achievements.
              </p>
            )}
          </div>
        </section>

        <section aria-labelledby="achievement-records-title" className="achievement-admin-panel">
          <div className="achievement-admin-panel__heading">
            <div>
              <p className="achievement-eyebrow">Verified content</p>
              <h2 id="achievement-records-title">Achievements</h2>
            </div>
            <button
              className="achievement-admin-button"
              onClick={addAchievement}
              type="button"
            >
              <Plus aria-hidden="true" size={17} /> Add achievement
            </button>
          </div>

          <div className="achievement-admin-records">
            {achievements.map((achievement) => (
              <article
                className="achievement-admin-record"
                key={achievement.clientKey}
              >
                <div className="achievement-admin-record__top">
                  <p>
                    {achievement.id ? "Achievement record" : "New draft"}
                    {achievement.is_published ? " · Published" : " · Draft"}
                  </p>
                  <button
                    aria-label={`Delete ${achievement.title || "achievement"}`}
                    className="achievement-admin-icon-button"
                    disabled={busy !== null}
                    onClick={() => void deleteAchievement(achievement)}
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={17} />
                  </button>
                </div>

                <div className="achievement-admin-fields">
                  <label>
                    Achievement title
                    <input
                      maxLength={180}
                      onChange={(event) =>
                        updateAchievement(achievement.clientKey, {
                          title: event.currentTarget.value,
                        })
                      }
                      value={achievement.title}
                    />
                  </label>
                  <label>
                    Category
                    <select
                      onChange={(event) => {
                        const selected = categories.find(
                          (category) => category.id === event.currentTarget.value,
                        );
                        updateAchievement(achievement.clientKey, {
                          category_id: event.currentTarget.value || null,
                          category_name: selected?.name ?? null,
                        });
                      }}
                      value={achievement.category_id ?? ""}
                    >
                      <option value="">Uncategorized</option>
                      {categories.map((category) => (
                        <option
                          disabled={category.id === category.clientKey}
                          key={category.clientKey}
                          value={category.id}
                        >
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Awarding organization
                    <input
                      maxLength={200}
                      onChange={(event) =>
                        updateAchievement(achievement.clientKey, {
                          awarding_body: event.currentTarget.value || null,
                        })
                      }
                      value={achievement.awarding_body ?? ""}
                    />
                  </label>
                  <label>
                    Recipient
                    <input
                      maxLength={200}
                      onChange={(event) =>
                        updateAchievement(achievement.clientKey, {
                          recipient_name: event.currentTarget.value || null,
                        })
                      }
                      value={achievement.recipient_name ?? ""}
                    />
                  </label>
                  <label>
                    Date
                    <input
                      maxLength={40}
                      onChange={(event) =>
                        updateAchievement(achievement.clientKey, {
                          achievement_date: event.currentTarget.value || null,
                        })
                      }
                      placeholder="Enter the verified date"
                      value={achievement.achievement_date ?? ""}
                    />
                  </label>
                  <label>
                    Year
                    <input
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
                  <label className="achievement-admin-fields__wide">
                    Description
                    <textarea
                      maxLength={5000}
                      onChange={(event) =>
                        updateAchievement(achievement.clientKey, {
                          description: event.currentTarget.value || null,
                        })
                      }
                      rows={3}
                      value={achievement.description ?? ""}
                    />
                  </label>
                  <label className="achievement-admin-fields__wide">
                    Supporting text
                    <textarea
                      maxLength={3000}
                      onChange={(event) =>
                        updateAchievement(achievement.clientKey, {
                          supporting_text: event.currentTarget.value || null,
                        })
                      }
                      rows={2}
                      value={achievement.supporting_text ?? ""}
                    />
                  </label>
                  <label className="achievement-admin-fields__wide">
                    Recognition details
                    <textarea
                      maxLength={5000}
                      onChange={(event) =>
                        updateAchievement(achievement.clientKey, {
                          recognition_details: event.currentTarget.value || null,
                        })
                      }
                      rows={3}
                      value={achievement.recognition_details ?? ""}
                    />
                  </label>
                  <label>
                    Display order
                    <input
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
                  <label className="achievement-admin-checkbox">
                    <input
                      checked={achievement.is_published}
                      onChange={(event) =>
                        updateAchievement(achievement.clientKey, {
                          is_published: event.currentTarget.checked,
                        })
                      }
                      type="checkbox"
                    />
                    Published on public page
                  </label>
                </div>

                <div className="achievement-admin-save-row">
                  <button
                    className="achievement-admin-button achievement-admin-button--gold"
                    disabled={busy !== null}
                    onClick={() => void saveAchievement(achievement)}
                    type="button"
                  >
                    <Save aria-hidden="true" size={16} />
                    {busy === `achievement:${achievement.clientKey}`
                      ? "Saving…"
                      : "Save achievement"}
                  </button>
                  <span>
                    {achievement.images.length} photograph
                    {achievement.images.length === 1 ? "" : "s"}
                  </span>
                </div>

                {achievement.id && (
                  <div className="achievement-admin-images">
                    <h3>Achievement photographs</h3>
                    <div className="achievement-admin-image-grid">
                      {achievement.images.map((image, index) => (
                        <div
                          className="achievement-admin-image"
                          key={image.clientKey}
                        >
                          <ImageUploader
                            aspectRatio="3:2"
                            folder="achievements"
                            label={`Photograph ${index + 1}`}
                            onChange={(url, publicId) =>
                              void replaceImage(
                                achievement,
                                image,
                                url,
                                publicId,
                              )
                            }
                            placementKey="achievement.gallery"
                            publicId={image.cloudinary_public_id}
                            value={image.image_url}
                          />
                          <label>
                            Image description
                            <input
                              maxLength={200}
                              onChange={(event) =>
                                updateAchievement(achievement.clientKey, {
                                  images: achievement.images.map((item) =>
                                    item.clientKey === image.clientKey
                                      ? {
                                          ...item,
                                          alt_text:
                                            event.currentTarget.value || null,
                                        }
                                      : item,
                                  ),
                                })
                              }
                              value={image.alt_text ?? ""}
                            />
                          </label>
                          <div className="achievement-admin-actions">
                            <button
                              aria-label="Move photograph up"
                              className="achievement-admin-icon-button"
                              disabled={index === 0 || busy !== null}
                              onClick={() =>
                                void moveImage(achievement, index, -1)
                              }
                              type="button"
                            >
                              <ArrowUp aria-hidden="true" size={16} />
                            </button>
                            <button
                              aria-label="Move photograph down"
                              className="achievement-admin-icon-button"
                              disabled={
                                index === achievement.images.length - 1 ||
                                busy !== null
                              }
                              onClick={() =>
                                void moveImage(achievement, index, 1)
                              }
                              type="button"
                            >
                              <ArrowDown aria-hidden="true" size={16} />
                            </button>
                            <button
                              className="achievement-admin-button"
                              disabled={busy !== null}
                              onClick={() =>
                                void saveImageAltText(achievement, image)
                              }
                              type="button"
                            >
                              <Save aria-hidden="true" size={15} /> Save details
                            </button>
                            <button
                              className="achievement-admin-button achievement-admin-button--danger"
                              disabled={busy !== null}
                              onClick={() =>
                                void deleteImage(achievement, image)
                              }
                              type="button"
                            >
                              <Trash2 aria-hidden="true" size={15} /> Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <ImageUploader
                      aspectRatio="4:3"
                      folder="achievements"
                      label="Cover photograph"
                      onChange={(url, publicId) =>
                        void saveCover(achievement, url, publicId)
                      }
                      placementKey="achievement.cover"
                      publicId={achievement.cloudinary_public_id}
                      value={achievement.cover_image_url}
                    />
                    {achievement.cover_image_url && (
                      <button
                        className="achievement-admin-button achievement-admin-button--danger"
                        disabled={busy !== null}
                        onClick={() => void clearCover(achievement)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={15} /> Delete cover
                      </button>
                    )}
                    <ImageUploader
                      aspectRatio="3:2"
                      folder="achievements"
                      label="Add photograph"
                      onChange={(url, publicId) =>
                        void addImage(achievement, url, publicId)
                      }
                      placementKey="achievement.gallery"
                      publicId={null}
                      value={null}
                    />
                  </div>
                )}
              </article>
            ))}
            {!achievements.length && (
              <p className="achievement-admin-empty">
                No achievements yet. Add verified content when it is ready.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
