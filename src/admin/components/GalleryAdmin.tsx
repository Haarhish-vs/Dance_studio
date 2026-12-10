"use client";

import { Images, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import ImageUploader from "@/admin/components/ImageUploader";
import { omitImageAdjustment } from "@/lib/images/adjustment-types";
import { sendAdminMutation } from "@/admin/components/admin-api";
import type {
  GalleryCategory,
  GalleryItem,
  GalleryPageData,
} from "@/features/gallery/data";

type GalleryImageDraft = Omit<GalleryItem, "category_name">;
const UNCATEGORIZED_CATEGORY_ID = "__uncategorized__";

function GalleryImageEditor({
  item,
  categories,
  position,
  count,
  onSave,
  onDelete,
  onMove,
}: {
  item: GalleryItem;
  categories: GalleryCategory[];
  position: number;
  count: number;
  onSave: (item: GalleryImageDraft) => Promise<string | null>;
  onDelete: (item: GalleryItem) => Promise<string | null>;
  onMove: (item: GalleryItem, direction: -1 | 1) => Promise<void>;
}) {
  const [draft, setDraft] = useState<GalleryImageDraft>(item);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => setDraft(item), [item]);

  async function save() {
    setBusy(true);
    setNotice("");
    try {
      const warning = await onSave(draft);
      setNotice(warning || "Photograph saved.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Unable to save photograph.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this photograph and its Cloudinary image?")) {
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const warning = await onDelete(item);
      setNotice(warning || "Photograph deleted.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Unable to delete photograph.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function move(direction: -1 | 1) {
    setBusy(true);
    setNotice("");
    try {
      await onMove(item, direction);
      setNotice("Photograph order saved.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Unable to reorder photograph.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="media-admin-item">
      <ImageUploader
        aspectRatio="3:2"
        folder="gallery"
        label="Photograph"
        onChange={(imageUrl, cloudinaryPublicId) =>
          setDraft((current) => ({
            ...current,
            image_url: imageUrl,
            cloudinary_public_id: cloudinaryPublicId,
          }))
        }
        placementKey="gallery.photo"
        publicId={draft.cloudinary_public_id}
        value={draft.image_url}
      />
      <div className="media-admin-fields">
        <label>
          Image title
          <input
            maxLength={180}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                title: event.currentTarget.value || null,
              }))
            }
            value={draft.title ?? ""}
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
          Alt text
          <input
            maxLength={240}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                alt_text: event.currentTarget.value || null,
              }))
            }
            value={draft.alt_text ?? ""}
          />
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
          Published on the public gallery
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
            disabled={busy}
            onClick={() => void save()}
            type="button"
          >
            {busy ? <LoaderCircle className="animate-spin" size={16} /> : null}
            Save photograph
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

export default function GalleryAdmin({
  initialData,
}: {
  initialData: GalleryPageData;
}) {
  const [categories, setCategories] = useState(initialData.categories);
  const [items, setItems] = useState(initialData.items);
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
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const selectedCategory = categories.find(
    (category) => category.id === selectedId,
  );
  const isUncategorizedSelected = selectedId === UNCATEGORIZED_CATEGORY_ID;
  const categoryItems = useMemo(
    () =>
      items
        .filter((item) =>
          isUncategorizedSelected
            ? item.category_id === null
            : item.category_id === selectedId,
        )
        .sort((a, b) => a.sort_order - b.sort_order),
    [isUncategorizedSelected, items, selectedId],
  );

  useEffect(() => {
    if (!selectedCategory) return;
    setCategoryDraft({
      name: selectedCategory.name,
      description: selectedCategory.description ?? "",
      is_active: selectedCategory.is_active,
      sort_order: selectedCategory.sort_order,
    });
  }, [selectedCategory]);

  async function createCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const result = await sendAdminMutation("/api/admin/gallery", "POST", {
        kind: "category",
        name: newCategory.name,
        description: newCategory.description || null,
        is_active: true,
        sort_order: categories.length,
      });
      if (!result.id || !result.slug) throw new Error("Category was not saved.");
      const category: GalleryCategory = {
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
      setNotice("Gallery category created.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Unable to create category.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function saveCategory() {
    if (!selectedCategory) return;
    setBusy(true);
    setNotice("");
    try {
      await sendAdminMutation("/api/admin/gallery", "PATCH", {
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
      setItems((current) =>
        current.map((item) =>
          item.category_id === selectedCategory.id
            ? { ...item, category_name: categoryDraft.name.trim() }
            : item,
        ),
      );
      setNotice("Gallery category saved.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Unable to save category.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteCategory() {
    if (!selectedCategory) return;
    if (
      !window.confirm(
        "Delete this category? Its photographs will be preserved as uncategorized and hidden from public.",
      )
    ) {
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      await sendAdminMutation("/api/admin/gallery", "DELETE", {
        kind: "category",
        id: selectedCategory.id,
      });
      const hasItems = items.some(
        (item) => item.category_id === selectedCategory.id,
      );
      const nextCategories = categories.filter(
        (category) => category.id !== selectedCategory.id,
      );
      setCategories(nextCategories);
      setItems((current) =>
        current.map((item) =>
          item.category_id === selectedCategory.id
            ? { ...item, category_id: null, category_name: null }
            : item,
        ),
      );
      setSelectedId(
        hasItems
          ? UNCATEGORIZED_CATEGORY_ID
          : (nextCategories[0]?.id ?? ""),
      );
      setNotice(
        "Gallery category deleted. Its photographs were preserved as uncategorized.",
      );
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Unable to delete category.",
      );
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
            : sendAdminMutation("/api/admin/gallery", "PATCH", {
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
      setNotice("Gallery category order saved.");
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

  async function saveUploadedPhotos(
    uploads: Array<{ imageUrl: string; publicId: string }>,
  ) {
    if (uploads.length === 0) return;
    if (!selectedCategory) {
      setNotice("Create or select a category before uploading photographs.");
      return;
    }
    setUploading(true);
    setNotice("");
    let uploadedCount = 0;
    try {
      for (const [index, uploaded] of uploads.entries()) {
        const sortOrder = categoryItems.length + index;
        const result = await sendAdminMutation("/api/admin/gallery", "POST", {
          kind: "image",
          category_id: selectedCategory.id,
          title: null,
          description: null,
          image_url: uploaded.imageUrl,
          cloudinary_public_id: uploaded.publicId,
          alt_text: null,
          is_featured: false,
          is_published: false,
          sort_order: sortOrder,
        });
        if (!result.id) {
          throw new Error("Photograph was uploaded but not saved.");
        }
        const item: GalleryItem = {
          id: result.id,
          category_id: selectedCategory.id,
          title: null,
          description: null,
          image_url: uploaded.imageUrl,
          cloudinary_public_id: uploaded.publicId,
          alt_text: null,
          is_featured: false,
          is_published: false,
          sort_order: sortOrder,
          category_name: selectedCategory.name,
        };
        setItems((current) => [...current, item]);
        uploadedCount += 1;
      }
      setNotice(
        `${uploadedCount} photograph${uploadedCount === 1 ? "" : "s"} uploaded as unpublished.`,
      );
    } catch (error) {
      setNotice(
        uploadedCount > 0
          ? `${uploadedCount} photograph${uploadedCount === 1 ? "" : "s"} saved. ${error instanceof Error ? error.message : "The next upload failed."}`
          : error instanceof Error
            ? error.message
            : "Unable to upload photographs.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function saveImage(item: GalleryImageDraft) {
    const result = await sendAdminMutation("/api/admin/gallery", "PATCH", {
      kind: "image",
      ...omitImageAdjustment(item),
    });
    const categoryName =
      categories.find((category) => category.id === item.category_id)?.name ??
      null;
    setItems((current) =>
      current.map((existing) =>
        existing.id === item.id ? { ...item, category_name: categoryName } : existing,
      ),
    );
    return result.warning ?? null;
  }

  async function deleteImage(item: GalleryItem) {
    const result = await sendAdminMutation("/api/admin/gallery", "DELETE", {
      kind: "image",
      id: item.id,
    });
    setItems((current) => current.filter((existing) => existing.id !== item.id));
    return result.warning ?? null;
  }

  async function moveImage(item: GalleryItem, direction: -1 | 1) {
    const index = categoryItems.findIndex((entry) => entry.id === item.id);
    const target = categoryItems[index + direction];
    if (!target) return;
    const changes = [
      { ...item, sort_order: target.sort_order },
      { ...target, sort_order: item.sort_order },
    ];
    await Promise.all(
      changes.map((entry) =>
        sendAdminMutation("/api/admin/gallery", "PATCH", {
          kind: "image",
          id: entry.id,
          category_id: entry.category_id,
          title: entry.title,
          description: entry.description,
          image_url: entry.image_url,
          cloudinary_public_id: entry.cloudinary_public_id,
          alt_text: entry.alt_text,
          is_featured: entry.is_featured,
          is_published: entry.is_published,
          sort_order: entry.sort_order,
        }),
      ),
    );
    setItems((current) =>
      current.map((existing) => {
        const change = changes.find((entry) => entry.id === existing.id);
        return change ? { ...existing, sort_order: change.sort_order } : existing;
      }),
    );
  }

  const imageEditors = categoryItems.map((item, index) => (
    <GalleryImageEditor
      categories={categories}
      count={categoryItems.length}
      item={item}
      key={item.id}
      onDelete={deleteImage}
      onMove={moveImage}
      onSave={saveImage}
      position={index}
    />
  ));

  return (
    <main className="media-admin">
      <header className="media-admin-header">
        <p className="media-eyebrow">Admin dashboard</p>
        <h1>Photo gallery</h1>
        <p>Create collections, manage photographs, and publish updates.</p>
      </header>

      <div className="media-admin-layout">
        <aside className="media-admin-panel">
          <div className="media-admin-panel__heading">
            <h2>Categories</h2>
            <span>{categories.length}</span>
          </div>
          {categories.length > 0 ||
          items.some((item) => item.category_id === null) ? (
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
                      {
                        items.filter((item) => item.category_id === category.id)
                          .length
                      }{" "}
                      photos
                    </small>
                    <span className="sr-only">
                      Position {index + 1} of {categories.length}
                    </span>
                  </button>
                ))}
              {items.some((item) => item.category_id === null) && (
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
                  <span>Uncategorized photographs</span>
                  <small>
                    Hidden from public ·{" "}
                    {items.filter((item) => item.category_id === null).length}{" "}
                    photos
                  </small>
                </button>
              )}
            </div>
          ) : (
            <p className="media-admin-empty">No gallery categories yet.</p>
          )}
          <form
            className="media-admin-form"
            onSubmit={(event) => void createCategory(event)}
          >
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
              {busy ? (
                <LoaderCircle className="animate-spin" size={16} />
              ) : (
                <Plus size={16} />
              )}
              Add category
            </button>
          </form>
        </aside>

        <section className="media-admin-panel">
          {selectedCategory ? (
            <>
              <div className="media-admin-panel__heading">
                <div>
                  <p className="media-eyebrow">Gallery collection</p>
                  <h2>{selectedCategory.name}</h2>
                </div>
                <span>{categoryItems.length} photos</span>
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
                  <button
                    disabled={busy}
                    onClick={() => void moveCategory(-1)}
                    type="button"
                  >
                    Move category up
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => void moveCategory(1)}
                    type="button"
                  >
                    Move category down
                  </button>
                  <button
                    className="media-admin-primary"
                    disabled={busy}
                    onClick={() => void saveCategory()}
                    type="button"
                  >
                    Save category
                  </button>
                  <button
                    className="media-admin-danger"
                    disabled={busy}
                    onClick={() => void deleteCategory()}
                    type="button"
                  >
                    <Trash2 size={16} />
                    Delete category
                  </button>
                </div>
              </div>
              <div className="media-admin-upload">
                <Images aria-hidden="true" size={20} />
                <span>
                  <strong>
                    {uploading ? "Saving photographs…" : "Upload photographs"}
                  </strong>
                  <small>
                    Select multiple images. Adjust each crop before saving;
                    new photographs remain unpublished.
                  </small>
                </span>
                {uploading && (
                  <LoaderCircle className="animate-spin" size={18} />
                )}
                <ImageUploader
                  aspectRatio="3:2"
                  folder="gallery"
                  label="Choose photographs"
                  multiple
                  onMultipleChange={(uploads) => void saveUploadedPhotos(uploads)}
                  placementKey="gallery.photo"
                  publicId={null}
                  value={null}
                />
              </div>
              {categoryItems.length > 0 ? (
                <div className="media-admin-items">{imageEditors}</div>
              ) : (
                <div className="media-admin-empty">
                  <Images aria-hidden="true" size={24} />
                  <p>Upload photographs to start this collection.</p>
                </div>
              )}
            </>
          ) : isUncategorizedSelected ? (
            <>
              <div className="media-admin-panel__heading">
                <div>
                  <p className="media-eyebrow">Needs a category</p>
                  <h2>Uncategorized photographs</h2>
                </div>
                <span>{categoryItems.length} photos</span>
              </div>
              <p className="media-admin-empty">
                These photographs are hidden from the public gallery. Assign
                them to a category to publish them.
              </p>
              {categoryItems.length > 0 ? (
                <div className="media-admin-items">{imageEditors}</div>
              ) : (
                <p className="media-admin-empty">No uncategorized photographs.</p>
              )}
            </>
          ) : (
            <div className="media-admin-empty">
              <Images aria-hidden="true" size={24} />
              <p>Create or select a gallery category to manage photographs.</p>
            </div>
          )}
          {notice && (
            <p className="media-admin-status" role="status">
              {notice}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
