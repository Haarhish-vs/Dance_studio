"use client";

import { LoaderCircle, Plus, Trash2, Video as VideoIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import ImageUploader from "@/admin/components/ImageUploader";
import { omitImageAdjustment } from "@/lib/images/adjustment-types";
import { sendAdminMutation } from "@/admin/components/admin-api";
import type {
  Video,
  VideoCategory,
  VideosPageData,
} from "@/features/videos/data";
import { extractYouTubeVideoId } from "@/features/videos/youtube";

type VideoDraft = Omit<Video, "category_name">;
const UNCATEGORIZED_CATEGORY_ID = "__uncategorized__";

function VideoEditor({
  video,
  categories,
  position,
  count,
  onSave,
  onDelete,
  onMove,
}: {
  video: Video;
  categories: VideoCategory[];
  position: number;
  count: number;
  onSave: (video: VideoDraft) => Promise<string | null>;
  onDelete: (video: Video) => Promise<string | null>;
  onMove: (video: Video, direction: -1 | 1) => Promise<void>;
}) {
  const [draft, setDraft] = useState<VideoDraft>(video);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const youtubeVideoId = extractYouTubeVideoId(draft.youtube_url);

  useEffect(() => setDraft(video), [video]);

  async function save() {
    setBusy(true);
    setNotice("");
    try {
      const warning = await onSave(draft);
      setNotice(warning || "Video saved.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to save video.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this video and its Cloudinary thumbnail?")) {
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const warning = await onDelete(video);
      setNotice(warning || "Video deleted.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to delete video.");
    } finally {
      setBusy(false);
    }
  }

  async function move(direction: -1 | 1) {
    setBusy(true);
    setNotice("");
    try {
      await onMove(video, direction);
      setNotice("Video order saved.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to reorder video.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="media-admin-item media-admin-item--video">
      <ImageUploader
        aspectRatio="16:9"
        folder="videos"
        label="YouTube cover / thumbnail"
        onChange={(thumbnailUrl, thumbnailPublicId) =>
          setDraft((current) => ({
            ...current,
            thumbnail_url: thumbnailUrl,
            thumbnail_cloudinary_public_id: thumbnailPublicId,
          }))
        }
        placementKey="video.thumbnail"
        publicId={draft.thumbnail_cloudinary_public_id}
        value={draft.thumbnail_url}
      />
      <div className="media-admin-fields">
        <label>
          Video title
          <input
            maxLength={180}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                title: event.currentTarget.value,
              }))
            }
            required
            value={draft.title}
          />
        </label>
        <label>
          Description
          <textarea
            maxLength={3000}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                description: event.currentTarget.value || null,
              }))
            }
            rows={3}
            value={draft.description ?? ""}
          />
        </label>
        <label>
          YouTube URL
          <input
            autoComplete="url"
            maxLength={500}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                youtube_url: event.currentTarget.value,
              }))
            }
            placeholder="https://youtu.be/..."
            required
            type="url"
            value={draft.youtube_url}
          />
          <small>
            {youtubeVideoId
              ? `YouTube video ID: ${youtubeVideoId}`
              : "Use a standard YouTube, youtu.be, Shorts, or embed URL."}
          </small>
        </label>
        <label>
          Category
          <select
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                category_id: event.currentTarget.value || null,
              }))
            }
            value={draft.category_id ?? ""}
          >
            <option value="">Uncategorized</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="media-admin-checkbox">
          <input
            checked={draft.is_published}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                is_published: event.currentTarget.checked,
              }))
            }
            type="checkbox"
          />
          Published on the public page
        </label>
        <label className="media-admin-checkbox">
          <input
            checked={draft.is_featured}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                is_featured: event.currentTarget.checked,
              }))
            }
            type="checkbox"
          />
          Featured video
        </label>
        <div className="media-admin-actions">
          <button
            disabled={busy || position === 0}
            onClick={() => void move(-1)}
            type="button"
          >
            Move up
          </button>
          <button
            disabled={busy || position === count - 1}
            onClick={() => void move(1)}
            type="button"
          >
            Move down
          </button>
          <button
            className="media-admin-primary"
            disabled={busy || !youtubeVideoId}
            onClick={() => void save()}
            type="button"
          >
            {busy ? <LoaderCircle className="animate-spin" size={16} /> : null}
            Save video
          </button>
          <button
            className="media-admin-danger"
            disabled={busy}
            onClick={() => void remove()}
            type="button"
          >
            <Trash2 aria-hidden="true" size={16} />
            Delete
          </button>
        </div>
        {notice && <p className="media-admin-notice">{notice}</p>}
      </div>
    </article>
  );
}

export default function VideosAdmin({
  initialData,
}: {
  initialData: VideosPageData;
}) {
  const [categories, setCategories] = useState(initialData.categories);
  const [videos, setVideos] = useState(initialData.videos);
  const [selectedId, setSelectedId] = useState(
    initialData.categories[0]?.id ?? "",
  );
  const [categoryDraft, setCategoryDraft] = useState({
    name: "",
    description: "",
    is_active: true,
    sort_order: 0,
  });
  const [newCategory, setNewCategory] = useState({
    name: "",
    description: "",
  });
  const [newVideo, setNewVideo] = useState({
    title: "",
    description: "",
    category_id: initialData.categories[0]?.id ?? "",
    youtube_url: "",
    thumbnail_url: null as string | null,
    thumbnail_cloudinary_public_id: null as string | null,
  });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const selectedCategory = categories.find(
    (category) => category.id === selectedId,
  );
  const isUncategorizedSelected = selectedId === UNCATEGORIZED_CATEGORY_ID;
  const categoryVideos = useMemo(
    () =>
      videos
        .filter((video) =>
          isUncategorizedSelected
            ? video.category_id === null
            : video.category_id === selectedId,
        )
        .sort((a, b) => a.sort_order - b.sort_order),
    [isUncategorizedSelected, videos, selectedId],
  );

  useEffect(() => {
    if (!selectedCategory) return;
    setCategoryDraft({
      name: selectedCategory.name,
      description: selectedCategory.description ?? "",
      is_active: selectedCategory.is_active,
      sort_order: selectedCategory.sort_order,
    });
    setNewVideo((current) => ({
      ...current,
      category_id: selectedCategory.id,
    }));
  }, [selectedCategory]);

  async function createCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const result = await sendAdminMutation("/api/admin/videos", "POST", {
        kind: "category",
        name: newCategory.name,
        description: newCategory.description || null,
        is_active: true,
        sort_order: categories.length,
      });
      if (!result.id || !result.slug) throw new Error("Category was not saved.");
      const category: VideoCategory = {
        id: result.id,
        slug: result.slug,
        name: newCategory.name.trim(),
        description: newCategory.description.trim() || null,
        is_active: true,
        sort_order: categories.length,
      };
      setCategories((current) => [...current, category]);
      setSelectedId(category.id);
      setNewCategory({ name: "", description: "" });
      setNotice("Video category created.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to create category.");
    } finally {
      setBusy(false);
    }
  }

  async function saveCategory() {
    if (!selectedCategory) return;
    setBusy(true);
    setNotice("");
    try {
      await sendAdminMutation("/api/admin/videos", "PATCH", {
        kind: "category",
        id: selectedCategory.id,
        ...categoryDraft,
        description: categoryDraft.description || null,
      });
      setCategories((current) =>
        current.map((category) =>
          category.id === selectedCategory.id
            ? {
                ...category,
                ...categoryDraft,
                name: categoryDraft.name.trim(),
                description: categoryDraft.description.trim() || null,
              }
            : category,
        ),
      );
      setVideos((current) =>
        current.map((video) =>
          video.category_id === selectedCategory.id
            ? { ...video, category_name: categoryDraft.name.trim() }
            : video,
        ),
      );
      setNotice("Video category saved.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to save category.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteCategory() {
    if (!selectedCategory) return;
    if (
      !window.confirm(
        "Delete this category? Its videos will be preserved as uncategorized and hidden from public.",
      )
    ) {
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      await sendAdminMutation("/api/admin/videos", "DELETE", {
        kind: "category",
        id: selectedCategory.id,
      });
      const nextCategories = categories.filter(
        (category) => category.id !== selectedCategory.id,
      );
      const hasVideos = videos.some(
        (video) => video.category_id === selectedCategory.id,
      );
      setCategories(nextCategories);
      setVideos((current) =>
        current.map((video) =>
          video.category_id === selectedCategory.id
            ? { ...video, category_id: null, category_name: null }
            : video,
        ),
      );
      setSelectedId(
        hasVideos
          ? UNCATEGORIZED_CATEGORY_ID
          : (nextCategories[0]?.id ?? ""),
      );
      setNewVideo((current) => ({
        ...current,
        category_id: nextCategories[0]?.id ?? "",
      }));
      setNotice("Video category deleted. Its videos were preserved as uncategorized.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to delete category.");
    } finally {
      setBusy(false);
    }
  }

  async function moveCategory(direction: -1 | 1) {
    if (!selectedCategory) return;
    const ordered = [...categories].sort((a, b) => a.sort_order - b.sort_order);
    const index = ordered.findIndex(
      (category) => category.id === selectedCategory.id,
    );
    if (!ordered[index + direction]) return;
    const next = [...ordered];
    [next[index], next[index + direction]] = [
      next[index + direction],
      next[index],
    ];
    setBusy(true);
    setNotice("");
    try {
      await Promise.all(
        next.map((category, sort_order) =>
          category.sort_order === sort_order
            ? Promise.resolve()
            : sendAdminMutation("/api/admin/videos", "PATCH", {
                kind: "category",
                id: category.id,
                name: category.name,
                description: category.description,
                is_active: category.is_active,
                sort_order,
              }),
        ),
      );
      setCategories(
        next.map((category, sort_order) => ({ ...category, sort_order })),
      );
      setNotice("Video category order saved.");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? `${error.message} Reload the page to see the saved order.`
          : "Unable to reorder categories.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function createVideo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!extractYouTubeVideoId(newVideo.youtube_url)) {
      setNotice("Enter a supported YouTube video URL.");
      return;
    }
    if (!newVideo.category_id || !newVideo.thumbnail_url || !newVideo.thumbnail_cloudinary_public_id) {
      setNotice("Select a category and upload a Cloudinary thumbnail first.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const sortOrder = videos.filter(
        (video) => video.category_id === newVideo.category_id,
      ).length;
      const result = await sendAdminMutation("/api/admin/videos", "POST", {
        kind: "video",
        title: newVideo.title,
        description: newVideo.description || null,
        category_id: newVideo.category_id,
        youtube_url: newVideo.youtube_url,
        thumbnail_url: newVideo.thumbnail_url,
        thumbnail_cloudinary_public_id: newVideo.thumbnail_cloudinary_public_id,
        is_featured: false,
        is_published: false,
        sort_order: sortOrder,
      });
      if (!result.id) throw new Error("Video was not saved.");
      const categoryName =
        categories.find((category) => category.id === newVideo.category_id)
          ?.name ?? null;
      const video: Video = {
        id: result.id,
        title: newVideo.title.trim(),
        description: newVideo.description.trim() || null,
        category_id: newVideo.category_id,
        category_name: categoryName,
        youtube_url: newVideo.youtube_url.trim(),
        youtube_video_id: extractYouTubeVideoId(newVideo.youtube_url),
        thumbnail_url: newVideo.thumbnail_url,
        thumbnail_cloudinary_public_id:
          newVideo.thumbnail_cloudinary_public_id,
        is_featured: false,
        is_published: false,
        sort_order: sortOrder,
      };
      setVideos((current) => [...current, video]);
      setNewVideo({
        title: "",
        description: "",
        category_id: selectedCategory?.id ?? "",
        youtube_url: "",
        thumbnail_url: null,
        thumbnail_cloudinary_public_id: null,
      });
      setNotice("Video saved as unpublished.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to save video.");
    } finally {
      setBusy(false);
    }
  }

  async function saveVideo(video: VideoDraft) {
    const result = await sendAdminMutation("/api/admin/videos", "PATCH", {
      kind: "video",
      ...omitImageAdjustment(video),
    });
    const categoryName =
      categories.find((category) => category.id === video.category_id)?.name ??
      null;
    setVideos((current) =>
      current.map((existing) =>
        existing.id === video.id
          ? { ...video, category_name: categoryName }
          : existing,
      ),
    );
    return result.warning ?? null;
  }

  async function deleteVideo(video: Video) {
    const result = await sendAdminMutation("/api/admin/videos", "DELETE", {
      kind: "video",
      id: video.id,
    });
    setVideos((current) =>
      current.filter((existing) => existing.id !== video.id),
    );
    return result.warning ?? null;
  }

  async function moveVideo(video: Video, direction: -1 | 1) {
    const index = categoryVideos.findIndex((entry) => entry.id === video.id);
    const target = categoryVideos[index + direction];
    if (!target) return;
    const changes = [
      { ...video, sort_order: target.sort_order },
      { ...target, sort_order: video.sort_order },
    ];
    await Promise.all(
      changes.map((entry) =>
        sendAdminMutation("/api/admin/videos", "PATCH", {
          kind: "video",
          id: entry.id,
          title: entry.title,
          description: entry.description,
          category_id: entry.category_id,
          youtube_url: entry.youtube_url,
          thumbnail_url: entry.thumbnail_url,
          thumbnail_cloudinary_public_id:
            entry.thumbnail_cloudinary_public_id,
          is_featured: entry.is_featured,
          is_published: entry.is_published,
          sort_order: entry.sort_order,
        }),
      ),
    );
    setVideos((current) =>
      current.map((existing) => {
        const change = changes.find((entry) => entry.id === existing.id);
        return change ? { ...existing, sort_order: change.sort_order } : existing;
      }),
    );
  }

  const videoEditors = categoryVideos.map((video, index) => (
    <VideoEditor
      categories={categories}
      count={categoryVideos.length}
      key={video.id}
      onDelete={deleteVideo}
      onMove={moveVideo}
      onSave={saveVideo}
      position={index}
      video={video}
    />
  ));

  return (
    <main className="media-admin">
      <header className="media-admin-header">
        <p className="media-eyebrow">Admin dashboard</p>
        <h1>Videos &amp; performances</h1>
        <p>Organize YouTube videos, upload covers, and control publishing.</p>
      </header>

      <div className="media-admin-layout">
        <aside className="media-admin-panel">
          <div className="media-admin-panel__heading">
            <h2>Categories</h2>
            <span>{categories.length}</span>
          </div>
          {categories.length > 0 ||
          videos.some((video) => video.category_id === null) ? (
            <div className="media-admin-category-list">
              {[...categories]
                .sort((a, b) => a.sort_order - b.sort_order)
                .map((category, index) => (
                  <button
                    aria-current={selectedId === category.id ? "true" : undefined}
                    className={
                      selectedId === category.id
                        ? "media-admin-category media-admin-category--active"
                        : "media-admin-category"
                    }
                    key={category.id}
                    onClick={() => setSelectedId(category.id)}
                    type="button"
                  >
                    <span>{category.name}</span>
                    <small>
                      {category.is_active ? "Published" : "Hidden"} ·{" "}
                      {videos.filter((video) => video.category_id === category.id).length} videos
                    </small>
                    <span className="sr-only">
                      Position {index + 1} of {categories.length}
                    </span>
                  </button>
                ))}
              {videos.some((video) => video.category_id === null) && (
                <button
                  aria-current={
                    isUncategorizedSelected ? "true" : undefined
                  }
                  className={
                    isUncategorizedSelected
                      ? "media-admin-category media-admin-category--active"
                      : "media-admin-category"
                  }
                  onClick={() => setSelectedId(UNCATEGORIZED_CATEGORY_ID)}
                  type="button"
                >
                  <span>Uncategorized videos</span>
                  <small>
                    Hidden from public ·{" "}
                    {videos.filter((video) => video.category_id === null).length}{" "}
                    videos
                  </small>
                </button>
              )}
            </div>
          ) : (
            <p className="media-admin-empty">No video categories yet.</p>
          )}
          <form className="media-admin-form" onSubmit={(event) => void createCategory(event)}>
            <h3>Add a category</h3>
            <label>
              Name
              <input
                maxLength={120}
                onChange={(event) =>
                  setNewCategory((current) => ({
                    ...current,
                    name: event.currentTarget.value,
                  }))
                }
                required
                value={newCategory.name}
              />
            </label>
            <label>
              Description
              <textarea
                maxLength={2000}
                onChange={(event) =>
                  setNewCategory((current) => ({
                    ...current,
                    description: event.currentTarget.value,
                  }))
                }
                rows={3}
                value={newCategory.description}
              />
            </label>
            <button className="media-admin-primary" disabled={busy} type="submit">
              {busy ? <LoaderCircle className="animate-spin" size={16} /> : <Plus size={16} />}
              Add category
            </button>
          </form>
        </aside>

        <section className="media-admin-panel">
          {selectedCategory ? (
            <>
              <div className="media-admin-panel__heading">
                <div>
                  <p className="media-eyebrow">Video collection</p>
                  <h2>{selectedCategory.name}</h2>
                </div>
                <span>{categoryVideos.length} videos</span>
              </div>
              <div className="media-admin-category-editor">
                <label>
                  Category name
                  <input
                    maxLength={120}
                    onChange={(event) =>
                      setCategoryDraft((current) => ({
                        ...current,
                        name: event.currentTarget.value,
                      }))
                    }
                    value={categoryDraft.name}
                  />
                </label>
                <label>
                  Description
                  <textarea
                    maxLength={2000}
                    onChange={(event) =>
                      setCategoryDraft((current) => ({
                        ...current,
                        description: event.currentTarget.value,
                      }))
                    }
                    rows={3}
                    value={categoryDraft.description}
                  />
                </label>
                <label className="media-admin-checkbox">
                  <input
                    checked={categoryDraft.is_active}
                    onChange={(event) =>
                      setCategoryDraft((current) => ({
                        ...current,
                        is_active: event.currentTarget.checked,
                      }))
                    }
                    type="checkbox"
                  />
                  Category is published
                </label>
                <div className="media-admin-actions">
                  <button disabled={busy} onClick={() => void moveCategory(-1)} type="button">
                    Move category up
                  </button>
                  <button disabled={busy} onClick={() => void moveCategory(1)} type="button">
                    Move category down
                  </button>
                  <button className="media-admin-primary" disabled={busy} onClick={() => void saveCategory()} type="button">
                    Save category
                  </button>
                  <button className="media-admin-danger" disabled={busy} onClick={() => void deleteCategory()} type="button">
                    <Trash2 size={16} />
                    Delete category
                  </button>
                </div>
              </div>
              <details className="media-admin-create-video" open={videos.length === 0}>
                <summary>
                  <Plus aria-hidden="true" size={18} />
                  Add a YouTube video
                </summary>
                <form className="media-admin-form" onSubmit={(event) => void createVideo(event)}>
                  <div className="media-admin-video-create-grid">
                    <ImageUploader
                      aspectRatio="16:9"
                      folder="videos"
                      label="Upload video cover"
                      onChange={(thumbnailUrl, thumbnailPublicId) =>
                        setNewVideo((current) => ({
                          ...current,
                          thumbnail_url: thumbnailUrl,
                          thumbnail_cloudinary_public_id: thumbnailPublicId,
                        }))
                      }
                      placementKey="video.thumbnail"
                      publicId={newVideo.thumbnail_cloudinary_public_id}
                      value={newVideo.thumbnail_url}
                    />
                    <div className="media-admin-fields">
                      <label>
                        Video title
                        <input
                          maxLength={180}
                          onChange={(event) =>
                            setNewVideo((current) => ({
                              ...current,
                              title: event.currentTarget.value,
                            }))
                          }
                          required
                          value={newVideo.title}
                        />
                      </label>
                      <label>
                        Description
                        <textarea
                          maxLength={3000}
                          onChange={(event) =>
                            setNewVideo((current) => ({
                              ...current,
                              description: event.currentTarget.value,
                            }))
                          }
                          rows={3}
                          value={newVideo.description}
                        />
                      </label>
                      <label>
                        YouTube URL
                        <input
                          maxLength={500}
                          onChange={(event) =>
                            setNewVideo((current) => ({
                              ...current,
                              youtube_url: event.currentTarget.value,
                            }))
                          }
                          placeholder="https://youtu.be/..."
                          required
                          type="url"
                          value={newVideo.youtube_url}
                        />
                        <small>
                          {extractYouTubeVideoId(newVideo.youtube_url)
                            ? `Video ID: ${extractYouTubeVideoId(newVideo.youtube_url)}`
                            : "Supports standard, short, Shorts, and embed links."}
                        </small>
                      </label>
                      <label>
                        Category
                        <select
                          onChange={(event) =>
                            setNewVideo((current) => ({
                              ...current,
                              category_id: event.currentTarget.value,
                            }))
                          }
                          required
                          value={newVideo.category_id}
                        >
                          {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        className="media-admin-primary"
                        disabled={
                          busy ||
                          categories.length === 0 ||
                          !extractYouTubeVideoId(newVideo.youtube_url) ||
                          !newVideo.thumbnail_url
                        }
                        type="submit"
                      >
                        {busy ? <LoaderCircle className="animate-spin" size={16} /> : <Plus size={16} />}
                        Save video as draft
                      </button>
                    </div>
                  </div>
                </form>
              </details>
              {categoryVideos.length > 0 ? (
                <div className="media-admin-items">{videoEditors}</div>
              ) : (
                <div className="media-admin-empty">
                  <VideoIcon aria-hidden="true" size={24} />
                  <p>Add a video and a cover image to begin this collection.</p>
                </div>
              )}
            </>
          ) : isUncategorizedSelected ? (
            <>
              <div className="media-admin-panel__heading">
                <div>
                  <p className="media-eyebrow">Needs a category</p>
                  <h2>Uncategorized videos</h2>
                </div>
                <span>{categoryVideos.length} videos</span>
              </div>
              <p className="media-admin-empty">
                These videos are hidden from the public page. Assign them to a
                category to publish them.
              </p>
              {categoryVideos.length > 0 ? (
                <div className="media-admin-items">{videoEditors}</div>
              ) : (
                <p className="media-admin-empty">No uncategorized videos.</p>
              )}
            </>
          ) : (
            <div className="media-admin-empty">
              <VideoIcon aria-hidden="true" size={24} />
              <p>Create or select a video category before adding videos.</p>
            </div>
          )}
          {notice && <p className="media-admin-status" role="status">{notice}</p>}
        </section>
      </div>
    </main>
  );
}
