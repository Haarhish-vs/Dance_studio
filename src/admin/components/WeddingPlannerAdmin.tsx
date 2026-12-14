"use client";

import NextImage from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ImageUploader from "@/admin/components/ImageUploader";
import { omitImageAdjustment } from "@/lib/images/adjustment-types";
import type {
  WeddingHighlight,
  WeddingHeroHighlight,
  WeddingPlannerContent,
  WeddingPlannerData,
  WeddingSectionVisibility,
  WeddingService,
  WeddingServiceCategory,
  WeddingServiceImage,
  WeddingWhyItem,
} from "@/features/wedding/data";

type Panel = "content" | "categories" | "services" | "highlights";

type ApiResult = {
  error?: string;
  id?: string;
  slug?: string;
  warning?: string | null;
};

type Notice = {
  kind: "success" | "warning" | "error";
  message: string;
};

type CategoryDraft = Omit<WeddingServiceCategory, "id"> & {
  id?: string;
  clientKey: string;
};

type ServiceDraft = Omit<WeddingService, "id" | "images"> & {
  id?: string;
  clientKey: string;
  images: WeddingServiceImage[];
};

const panels: Array<{ id: Panel; label: string }> = [
  { id: "content", label: "Page content" },
  { id: "categories", label: "Categories" },
  { id: "services", label: "Services" },
  { id: "highlights", label: "Wedding highlights" },
];

const visibilityLabels: Array<{
  key: keyof WeddingSectionVisibility;
  label: string;
}> = [
  { key: "hero", label: "Hero banner" },
  { key: "services", label: "Services grid" },
  { key: "highlights", label: "Wedding highlights carousel" },
  { key: "why_choose_us", label: "Why choose us" },
  { key: "cta", label: "Enquiry call to action" },
];

function categoryDraft(category: WeddingServiceCategory): CategoryDraft {
  return { ...category, clientKey: category.id };
}

function serviceDraft(service: WeddingService): ServiceDraft {
  return { ...service, clientKey: service.id, images: [...service.images] };
}

function newCategory(): CategoryDraft {
  return {
    clientKey: crypto.randomUUID(),
    name: "",
    slug: "",
    description: "",
    is_active: true,
    sort_order: 0,
  };
}

function newService(sortOrder: number): ServiceDraft {
  return {
    clientKey: crypto.randomUUID(),
    category_id: null,
    name: "",
    slug: "",
    short_description: "",
    description: "",
    cover_image_url: null,
    cloudinary_public_id: null,
    is_featured: false,
    is_published: false,
    sort_order: sortOrder,
    category_name: null,
    images: [],
  };
}

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function weddingRequest(
  method: "POST" | "PATCH" | "DELETE",
  payload: object,
): Promise<ApiResult> {
  const response = await fetch("/api/admin/wedding", {
    method,
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(payload),
  });
  let result: ApiResult = {};
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null) {
      result = body as ApiResult;
    }
  } catch {
    result = {};
  }
  if (!response.ok) {
    throw new Error(
      result.error ?? "The wedding planner change could not be completed.",
    );
  }
  return result;
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "number";
  min?: number;
  max?: number;
}) {
  return (
    <label className="wedding-admin__field">
      <span>{label}</span>
      <input
        max={max}
        min={min}
        onChange={(event) => onChange(event.currentTarget.value)}
        type={type}
        value={value}
      />
    </label>
  );
}

function LongField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="wedding-admin__field wedding-admin__field--wide">
      <span>{label}</span>
      <textarea
        onChange={(event) => onChange(event.currentTarget.value)}
        rows={3}
        value={value}
      />
    </label>
  );
}

function saveMessage(result: ApiResult, fallback: string): Notice {
  return result.warning
    ? { kind: "warning", message: result.warning }
    : { kind: "success", message: fallback };
}

export default function WeddingPlannerAdmin({
  initialData,
}: {
  initialData: WeddingPlannerData;
}) {
  const router = useRouter();
  const [panel, setPanel] = useState<Panel>("content");
  const [content, setContent] = useState(initialData.content);
  const [categories, setCategories] = useState(
    initialData.categories.map(categoryDraft),
  );
  const [services, setServices] = useState(
    initialData.services.map(serviceDraft),
  );
  const [highlights, setHighlights] = useState(initialData.highlights);
  const [newCategoryDraft, setNewCategoryDraft] = useState(newCategory);
  const [newHighlight, setNewHighlight] = useState({
    image_url: null as string | null,
    cloudinary_public_id: null as string | null,
    alt_text: "",
    caption: "",
    sort_order: initialData.highlights.length * 10,
    is_published: true,
  });
  const [saving, setSaving] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    setContent(initialData.content);
    setCategories(initialData.categories.map(categoryDraft));
    setServices(initialData.services.map(serviceDraft));
    setHighlights(initialData.highlights);
  }, [initialData]);

  function reportSuccess(result: ApiResult, fallback: string) {
    setNotice(saveMessage(result, fallback));
    router.refresh();
  }

  async function saveContent() {
    setSaving("content");
    setNotice(null);
    const contentPayload = { ...content };
    delete contentPayload.hero_image_adjustments;

    try {
      const result = await weddingRequest("PATCH", {
        kind: "content",
        ...contentPayload,
      });
      reportSuccess(result, "Wedding page content saved.");
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to save page content.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function saveCategory(category: CategoryDraft): Promise<boolean> {
    if (!category.name.trim()) {
      setNotice({ kind: "error", message: "Enter a category name first." });
      return false;
    }
    const key = `category:${category.clientKey}`;
    setSaving(key);
    setNotice(null);
    try {
      const payload = {
        kind: "category",
        name: category.name.trim(),
        description: category.description ?? "",
        is_active: category.is_active,
        sort_order: category.sort_order,
      };
      const result = await weddingRequest(
        category.id ? "PATCH" : "POST",
        category.id ? { ...payload, id: category.id } : payload,
      );
      if (!category.id && result.id) {
        setCategories((current) =>
          current.map((item) =>
            item.clientKey === category.clientKey
              ? {
                  ...item,
                  id: result.id,
                  slug: result.slug ?? "",
                  clientKey: result.id as string,
                }
              : item,
          ),
        );
      } else {
        setCategories((current) =>
          current.map((item) =>
            item.clientKey === category.clientKey
              ? { ...item, slug: result.slug ?? slugify(category.name) }
              : item,
          ),
        );
      }
      reportSuccess(result, "Wedding service category saved.");
      return true;
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to save category.",
      });
      return false;
    } finally {
      setSaving(null);
    }
  }

  async function deleteCategory(category: CategoryDraft) {
    if (!category.id) {
      setCategories((current) =>
        current.filter((item) => item.clientKey !== category.clientKey),
      );
      return;
    }
    if (!window.confirm(`Delete "${category.name}"? Services will remain uncategorized.`)) {
      return;
    }
    setSaving(`delete:${category.clientKey}`);
    setNotice(null);
    try {
      const result = await weddingRequest("DELETE", {
        kind: "category",
        id: category.id,
      });
      setCategories((current) =>
        current.filter((item) => item.clientKey !== category.clientKey),
      );
      reportSuccess(result, "Wedding service category deleted.");
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to delete category.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function saveService(service: ServiceDraft) {
    if (!service.name.trim() || !service.slug.trim()) {
      setNotice({
        kind: "error",
        message: "Add a service name and URL slug before saving.",
      });
      return;
    }
    const key = `service:${service.clientKey}`;
    setSaving(key);
    setNotice(null);
    try {
      const payload = {
        kind: "service",
        category_id: service.category_id || null,
        name: service.name.trim(),
        slug: slugify(service.slug),
        short_description: service.short_description ?? "",
        description: service.description ?? "",
        cover_image_url: service.cover_image_url,
        cloudinary_public_id: service.cloudinary_public_id,
        is_featured: service.is_featured,
        is_published: service.is_published,
        sort_order: service.sort_order,
      };
      const result = await weddingRequest(
        service.id ? "PATCH" : "POST",
        service.id ? { ...payload, id: service.id } : payload,
      );
      if (!service.id && result.id) {
        setServices((current) =>
          current.map((item) =>
            item.clientKey === service.clientKey
              ? { ...item, id: result.id, clientKey: result.id as string }
              : item,
          ),
        );
      }
      reportSuccess(
        result,
        service.is_published ? "Wedding service published." : "Wedding service saved as draft.",
      );
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to save service.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function deleteService(service: ServiceDraft) {
    if (!service.id) {
      setServices((current) =>
        current.filter((item) => item.clientKey !== service.clientKey),
      );
      return;
    }
    if (!window.confirm(`Delete "${service.name}" and its gallery images?`)) {
      return;
    }
    setSaving(`delete:${service.clientKey}`);
    setNotice(null);
    try {
      const result = await weddingRequest("DELETE", {
        kind: "service",
        id: service.id,
      });
      setServices((current) =>
        current.filter((item) => item.clientKey !== service.clientKey),
      );
      reportSuccess(result, "Wedding service deleted.");
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to delete service.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function addServiceImage(
    service: ServiceDraft,
    imageUrl: string,
    publicId: string,
  ) {
    if (!service.id) return;
    const key = `gallery:${service.clientKey}`;
    setSaving(key);
    setNotice(null);
    try {
      const result = await weddingRequest("POST", {
        kind: "image",
        wedding_service_id: service.id,
        image_url: imageUrl,
        cloudinary_public_id: publicId,
        alt_text: service.name,
        is_primary: service.images.length === 0,
        sort_order: service.images.length * 10,
      });
      if (result.id) {
        const newImage: WeddingServiceImage = {
          id: result.id,
          wedding_service_id: service.id,
          image_url: imageUrl,
          cloudinary_public_id: publicId,
          alt_text: service.name,
          is_primary: service.images.length === 0,
          sort_order: service.images.length * 10,
        };
        setServices((current) =>
          current.map((item) =>
            item.clientKey === service.clientKey
              ? { ...item, images: [...item.images, newImage] }
              : item,
          ),
        );
      }
      reportSuccess(result, "Service gallery image added.");
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to add gallery image.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function updateServiceImage(
    service: ServiceDraft,
    image: WeddingServiceImage,
    changes: Partial<WeddingServiceImage>,
  ) {
    const updated = { ...image, ...changes };
    setSaving(`image:${image.id}`);
    setNotice(null);
    try {
      const result = await weddingRequest("PATCH", {
        kind: "image",
        id: image.id,
        wedding_service_id: service.id,
        image_url: updated.image_url,
        cloudinary_public_id: updated.cloudinary_public_id,
        alt_text: updated.alt_text ?? "",
        is_primary: updated.is_primary,
        sort_order: updated.sort_order,
      });
      setServices((current) =>
        current.map((item) =>
          item.clientKey === service.clientKey
            ? {
                ...item,
                images: item.images.map((entry) =>
                  entry.id === image.id ? updated : entry,
                ),
              }
            : item,
        ),
      );
      reportSuccess(result, "Service gallery image updated.");
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to update gallery image.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function reorderServiceImages(
    service: ServiceDraft,
    imageIndex: number,
    direction: -1 | 1,
  ) {
    const neighborIndex = imageIndex + direction;
    if (neighborIndex < 0 || neighborIndex >= service.images.length) return;
    const image = service.images[imageIndex];
    const neighbor = service.images[neighborIndex];
    setSaving(`order:${service.clientKey}`);
    setNotice(null);
    try {
      await Promise.all([
        weddingRequest("PATCH", {
          kind: "image",
          id: image.id,
          wedding_service_id: service.id,
          image_url: image.image_url,
          cloudinary_public_id: image.cloudinary_public_id,
          alt_text: image.alt_text ?? "",
          is_primary: image.is_primary,
          sort_order: neighbor.sort_order,
        }),
        weddingRequest("PATCH", {
          kind: "image",
          id: neighbor.id,
          wedding_service_id: service.id,
          image_url: neighbor.image_url,
          cloudinary_public_id: neighbor.cloudinary_public_id,
          alt_text: neighbor.alt_text ?? "",
          is_primary: neighbor.is_primary,
          sort_order: image.sort_order,
        }),
      ]);
      setServices((current) =>
        current.map((item) => {
          if (item.clientKey !== service.clientKey) return item;
          const images = [...item.images];
          [images[imageIndex], images[neighborIndex]] = [
            images[neighborIndex],
            images[imageIndex],
          ];
          return { ...item, images };
        }),
      );
      setNotice({ kind: "success", message: "Service gallery order saved." });
      router.refresh();
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to reorder gallery.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function deleteServiceImage(
    service: ServiceDraft,
    image: WeddingServiceImage,
  ) {
    setSaving(`image:${image.id}`);
    setNotice(null);
    try {
      const result = await weddingRequest("DELETE", {
        kind: "image",
        id: image.id,
        wedding_service_id: service.id,
      });
      setServices((current) =>
        current.map((item) =>
          item.clientKey === service.clientKey
            ? {
                ...item,
                images: item.images.filter((entry) => entry.id !== image.id),
              }
            : item,
        ),
      );
      reportSuccess(result, "Service gallery image deleted.");
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to delete gallery image.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function saveHighlight(highlight: WeddingHighlight) {
    setSaving(`highlight:${highlight.id}`);
    setNotice(null);
    try {
      const result = await weddingRequest("PATCH", {
        kind: "highlight",
        ...omitImageAdjustment(highlight),
      });
      reportSuccess(result, "Wedding highlight updated.");
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to save highlight.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function saveHighlightOrder() {
    setSaving("highlight-order");
    setNotice(null);
    try {
      await Promise.all(
        highlights.map((highlight) =>
          weddingRequest("PATCH", {
            kind: "highlight",
            ...omitImageAdjustment(highlight),
          }),
        ),
      );
      setNotice({ kind: "success", message: "Wedding highlight order saved." });
      router.refresh();
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to save highlight order.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function createHighlight() {
    if (!newHighlight.image_url || !newHighlight.cloudinary_public_id) {
      setNotice({ kind: "error", message: "Upload a highlight image first." });
      return;
    }
    const image_url = newHighlight.image_url;
    const cloudinary_public_id = newHighlight.cloudinary_public_id;
    setSaving("new-highlight");
    setNotice(null);
    try {
      const result = await weddingRequest("POST", {
        kind: "highlight",
        ...newHighlight,
        image_url,
        cloudinary_public_id,
        alt_text: newHighlight.alt_text || "",
        caption: newHighlight.caption || "",
      });
      if (result.id) {
        setHighlights((current) => [
          ...current,
          {
            ...newHighlight,
            image_url,
            cloudinary_public_id,
            id: result.id as string,
          },
        ]);
        setNewHighlight({
          image_url: null,
          cloudinary_public_id: null,
          alt_text: "",
          caption: "",
          sort_order: (highlights.length + 1) * 10,
          is_published: true,
        });
      }
      reportSuccess(result, "Wedding highlight added.");
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to add highlight.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function deleteHighlight(highlight: WeddingHighlight) {
    if (!window.confirm("Delete this wedding highlight image?")) return;
    setSaving(`highlight:${highlight.id}`);
    setNotice(null);
    try {
      const result = await weddingRequest("DELETE", {
        kind: "highlight",
        id: highlight.id,
      });
      setHighlights((current) =>
        current.filter((item) => item.id !== highlight.id),
      );
      reportSuccess(result, "Wedding highlight deleted.");
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to delete highlight.",
      });
    } finally {
      setSaving(null);
    }
  }

  function updateService(
    clientKey: string,
    patch: Partial<ServiceDraft>,
  ) {
    setServices((current) =>
      current.map((service) =>
        service.clientKey === clientKey ? { ...service, ...patch } : service,
      ),
    );
  }

  function updateCategory(
    clientKey: string,
    patch: Partial<CategoryDraft>,
  ) {
    setCategories((current) =>
      current.map((category) =>
        category.clientKey === clientKey
          ? { ...category, ...patch }
          : category,
      ),
    );
  }

  function updateContent<K extends keyof WeddingPlannerContent>(
    key: K,
    value: WeddingPlannerContent[K],
  ) {
    setContent((current) => ({ ...current, [key]: value }));
  }

  return (
    <main className="wedding-admin">
      <div className="wedding-admin__top">
        <div>
          <Link className="wedding-admin__back" href="/admin/dashboard">
            ← Admin dashboard
          </Link>
          <p>Page management</p>
          <h1>Wedding Planner</h1>
          <span>
            Update public content, service listings, images and publishing.
          </span>
        </div>
        <a className="button-outline" href="/wedding-planner" target="_blank">
          Preview page ↗
        </a>
      </div>

      <nav aria-label="Wedding planner admin sections" className="wedding-admin__tabs">
        {panels.map((item) => (
          <button
            aria-pressed={panel === item.id}
            className={panel === item.id ? "is-active" : ""}
            key={item.id}
            onClick={() => setPanel(item.id)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </nav>

      {notice && (
        <p
          className={`wedding-admin__notice wedding-admin__notice--${notice.kind}`}
          role={notice.kind === "error" ? "alert" : "status"}
        >
          {notice.message}
        </p>
      )}

      {panel === "content" && (
        <section className="wedding-admin__panel">
          <div className="wedding-admin__section-heading">
            <div>
              <h2>Page content and sections</h2>
              <p>Save changes to update the public Wedding Planner page.</p>
            </div>
            <button
              className="button-gold"
              disabled={saving !== null}
              onClick={() => void saveContent()}
              type="button"
            >
              <Save size={16} />
              {saving === "content" ? "Saving…" : "Save page content"}
            </button>
          </div>

          <div className="wedding-admin__content-grid">
            <Field
              label="Hero title"
              onChange={(value) => updateContent("hero_title", value)}
              value={content.hero_title}
            />
            <Field
              label="Hero subtitle"
              onChange={(value) => updateContent("hero_subtitle", value)}
              value={content.hero_subtitle}
            />
            <LongField
              label="Hero description"
              onChange={(value) => updateContent("hero_description", value)}
              value={content.hero_description}
            />
            <div className="wedding-admin__field wedding-admin__field--wide">
              <ImageUploader
                aspectRatio="16:9"
                folder="wedding"
                label="Hero image"
                onChange={(hero_image_url, hero_cloudinary_public_id) => {
                  updateContent("hero_image_url", hero_image_url);
                  updateContent("hero_cloudinary_public_id", hero_cloudinary_public_id);
                }}
                placementKey="wedding.hero"
                publicId={content.hero_cloudinary_public_id}
                value={content.hero_image_url}
              />
              {content.hero_image_url && (
                <button
                  className="wedding-admin__text-button"
                  onClick={() => {
                    updateContent("hero_image_url", null);
                    updateContent("hero_cloudinary_public_id", null);
                  }}
                  type="button"
                >
                  Remove hero image
                </button>
              )}
            </div>
            <Field
              label="Services section heading"
              onChange={(value) => updateContent("services_heading", value)}
              value={content.services_heading}
            />
            <LongField
              label="Services description"
              onChange={(value) => updateContent("services_description", value)}
              value={content.services_description}
            />
            <Field
              label="Highlights section heading"
              onChange={(value) => updateContent("highlights_heading", value)}
              value={content.highlights_heading}
            />
            <Field
              label="Why choose us heading"
              onChange={(value) => updateContent("why_heading", value)}
              value={content.why_heading}
            />
          </div>

          <div className="wedding-admin__editor-block">
            <div className="wedding-admin__section-heading">
              <div>
                <h3>Hero highlights</h3>
                <p>Short points displayed below the hero description.</p>
              </div>
              <button
                className="wedding-admin__small-action"
                disabled={content.hero_highlights.length >= 8}
                onClick={() =>
                  updateContent("hero_highlights", [
                    ...content.hero_highlights,
                    { label: "", icon: "star" },
                  ])
                }
                type="button"
              >
                <Plus size={15} /> Add highlight
              </button>
            </div>
            {content.hero_highlights.map((item, index) => (
              <div className="wedding-admin__inline-row" key={`hero-${index}`}>
                <Field
                  label={`Highlight ${index + 1}`}
                  onChange={(label) =>
                    updateContent(
                      "hero_highlights",
                      content.hero_highlights.map((entry, entryIndex) =>
                        entryIndex === index ? { ...entry, label } : entry,
                      ),
                    )
                  }
                  value={item.label}
                />
                <label className="wedding-admin__field">
                  <span>Icon</span>
                  <select
                    onChange={(event) =>
                      updateContent(
                        "hero_highlights",
                        content.hero_highlights.map((entry, entryIndex) =>
                          entryIndex === index
                            ? {
                                ...entry,
                                icon: event.currentTarget
                                  .value as WeddingHeroHighlight["icon"],
                              }
                            : entry,
                        ),
                      )
                    }
                    value={item.icon}
                  >
                    {["calendar", "people", "diamond", "star", "heart"].map(
                      (icon) => (
                        <option key={icon} value={icon}>
                          {icon}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <button
                  aria-label={`Remove hero highlight ${index + 1}`}
                  className="wedding-admin__icon-button"
                  onClick={() =>
                    updateContent(
                      "hero_highlights",
                      content.hero_highlights.filter(
                        (_, entryIndex) => entryIndex !== index,
                      ),
                    )
                  }
                  type="button"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          <div className="wedding-admin__editor-block">
            <div className="wedding-admin__section-heading">
              <div>
                <h3>Why choose Sri Abinayas?</h3>
                <p>Add, edit, reorder or remove feature highlights.</p>
              </div>
              <button
                className="wedding-admin__small-action"
                disabled={content.why_items.length >= 20}
                onClick={() =>
                  updateContent("why_items", [
                    ...content.why_items,
                    { title: "", description: "", icon: "star" },
                  ])
                }
                type="button"
              >
                <Plus size={15} /> Add feature
              </button>
            </div>
            {content.why_items.map((item, index) => (
              <div className="wedding-admin__why-edit" key={`why-${index}`}>
                <Field
                  label={`Feature ${index + 1}`}
                  onChange={(title) =>
                    updateContent(
                      "why_items",
                      content.why_items.map((entry, entryIndex) =>
                        entryIndex === index ? { ...entry, title } : entry,
                      ),
                    )
                  }
                  value={item.title}
                />
                <Field
                  label="Description"
                  onChange={(description) =>
                    updateContent(
                      "why_items",
                      content.why_items.map((entry, entryIndex) =>
                        entryIndex === index
                          ? { ...entry, description }
                          : entry,
                      ),
                    )
                  }
                  value={item.description}
                />
                <label className="wedding-admin__field">
                  <span>Icon</span>
                  <select
                    onChange={(event) =>
                      updateContent(
                        "why_items",
                        content.why_items.map((entry, entryIndex) =>
                          entryIndex === index
                            ? {
                                ...entry,
                                icon: event.currentTarget
                                  .value as WeddingWhyItem["icon"],
                              }
                            : entry,
                        ),
                      )
                    }
                    value={item.icon}
                  >
                    {["star", "handshake", "award", "calendar", "heart"].map(
                      (icon) => (
                        <option key={icon} value={icon}>
                          {icon}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <div className="wedding-admin__row-actions">
                  <button
                    aria-label={`Move ${item.title || "feature"} up`}
                    disabled={index === 0}
                    onClick={() => {
                      const next = [...content.why_items];
                      [next[index - 1], next[index]] = [
                        next[index],
                        next[index - 1],
                      ];
                      updateContent("why_items", next);
                    }}
                    type="button"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    aria-label={`Move ${item.title || "feature"} down`}
                    disabled={index === content.why_items.length - 1}
                    onClick={() => {
                      const next = [...content.why_items];
                      [next[index], next[index + 1]] = [
                        next[index + 1],
                        next[index],
                      ];
                      updateContent("why_items", next);
                    }}
                    type="button"
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    aria-label={`Remove ${item.title || "feature"}`}
                    onClick={() =>
                      updateContent(
                        "why_items",
                        content.why_items.filter(
                          (_, entryIndex) => entryIndex !== index,
                        ),
                      )
                    }
                    type="button"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="wedding-admin__editor-block">
            <h3>Enquiry CTA</h3>
            <div className="wedding-admin__content-grid">
              <Field
                label="CTA heading"
                onChange={(value) => updateContent("cta_heading", value)}
                value={content.cta_heading}
              />
              <Field
                label="CTA button text"
                onChange={(value) => updateContent("cta_button_text", value)}
                value={content.cta_button_text}
              />
              <LongField
                label="CTA description"
                onChange={(value) => updateContent("cta_description", value)}
                value={content.cta_description}
              />
            </div>
          </div>

          <div className="wedding-admin__editor-block">
            <h3>Section visibility</h3>
            <div className="wedding-admin__visibility">
              {visibilityLabels.map(({ key, label }) => (
                <label key={key}>
                  <input
                    checked={content.section_visibility[key]}
                    onChange={(event) =>
                      updateContent("section_visibility", {
                        ...content.section_visibility,
                        [key]: event.currentTarget.checked,
                      })
                    }
                    type="checkbox"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <button
            className="button-gold"
            disabled={saving !== null}
            onClick={() => void saveContent()}
            type="button"
          >
            <Save size={16} /> {saving === "content" ? "Saving…" : "Save page content"}
          </button>
        </section>
      )}

      {panel === "categories" && (
        <section className="wedding-admin__panel">
          <div className="wedding-admin__section-heading">
            <div>
              <h2>Wedding service categories</h2>
              <p>Create, rename, reorder and publish unlimited categories.</p>
            </div>
          </div>
          <div className="wedding-admin__new-row">
            <Field
              label="New category name"
              onChange={(name) =>
                setNewCategoryDraft((current) => ({
                  ...current,
                  name,
                  slug: slugify(name),
                }))
              }
              value={newCategoryDraft.name}
            />
            <LongField
              label="Category description"
              onChange={(description) =>
                setNewCategoryDraft((current) => ({ ...current, description }))
              }
              value={newCategoryDraft.description ?? ""}
            />
            <button
              className="button-gold"
              disabled={saving !== null || !newCategoryDraft.name.trim()}
              onClick={() => {
                void saveCategory(newCategoryDraft).then((saved) => {
                  if (saved) {
                    setNewCategoryDraft(newCategory());
                  }
                });
              }}
              type="button"
            >
              <Plus size={16} /> Add category
            </button>
          </div>
          {categories.length ? (
            <div className="wedding-admin__list">
              {categories.filter((category) => category.id).map((category) => (
                <article className="wedding-admin__card" key={category.clientKey}>
                  <div className="wedding-admin__content-grid">
                    <Field
                      label="Category name"
                      onChange={(name) =>
                        updateCategory(category.clientKey, { name })
                      }
                      value={category.name}
                    />
                    <Field
                      label="Display order"
                      max={10000}
                      min={0}
                      onChange={(value) =>
                        updateCategory(category.clientKey, {
                          sort_order: Number(value),
                        })
                      }
                      type="number"
                      value={String(category.sort_order)}
                    />
                    <LongField
                      label="Description"
                      onChange={(description) =>
                        updateCategory(category.clientKey, { description })
                      }
                      value={category.description ?? ""}
                    />
                    <label className="wedding-admin__toggle">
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
                  </div>
                  <div className="wedding-admin__actions">
                    <button
                      className="wedding-admin__delete"
                      disabled={saving !== null}
                      onClick={() => void deleteCategory(category)}
                      type="button"
                    >
                      <Trash2 size={15} /> Delete
                    </button>
                    <button
                      className="button-gold"
                      disabled={saving !== null || !category.name.trim()}
                      onClick={() => void saveCategory(category)}
                      type="button"
                    >
                      <Save size={15} />
                      {saving === `category:${category.clientKey}` ? "Saving…" : "Save category"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="wedding-empty wedding-empty--admin">
              No categories yet. Add a category above or leave services uncategorized.
            </p>
          )}
        </section>
      )}

      {panel === "services" && (
        <section className="wedding-admin__panel">
          <div className="wedding-admin__section-heading">
            <div>
              <h2>Wedding services</h2>
              <p>All 16 reference services are loaded. Add as many more as needed.</p>
            </div>
            <button
              className="button-gold"
              disabled={saving !== null}
              onClick={() =>
                setServices((current) => [
                  newService(current.length * 10 + 10),
                  ...current,
                ])
              }
              type="button"
            >
              <Plus size={16} /> Add service
            </button>
          </div>
          {services.length ? (
            <div className="wedding-admin__list">
              {services.map((service) => (
                <article className="wedding-admin__card" key={service.clientKey}>
                  <div className="wedding-admin__service-title">
                    <h3>{service.name || "New wedding service"}</h3>
                    <span>{service.is_published ? "Published" : "Draft"}</span>
                  </div>
                  <div className="wedding-admin__content-grid">
                    <Field
                      label="Service name"
                      onChange={(name) => {
                        const patch: Partial<ServiceDraft> = { name };
                        if (!service.id && !service.slug) {
                          patch.slug = slugify(name);
                        }
                        updateService(service.clientKey, patch);
                      }}
                      value={service.name}
                    />
                    <Field
                      label="Unique URL slug"
                      onChange={(slug) =>
                        updateService(service.clientKey, { slug: slugify(slug) })
                      }
                      value={service.slug}
                    />
                    <label className="wedding-admin__field">
                      <span>Category</span>
                      <select
                        onChange={(event) =>
                          updateService(service.clientKey, {
                            category_id: event.currentTarget.value || null,
                          })
                        }
                        value={service.category_id ?? ""}
                      >
                        <option value="">Uncategorized</option>
                        {categories.map((category) => (
                          <option key={category.clientKey} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Field
                      label="Display order"
                      max={10000}
                      min={0}
                      onChange={(value) =>
                        updateService(service.clientKey, {
                          sort_order: Number(value),
                        })
                      }
                      type="number"
                      value={String(service.sort_order)}
                    />
                    <LongField
                      label="Short description"
                      onChange={(short_description) =>
                        updateService(service.clientKey, { short_description })
                      }
                      value={service.short_description ?? ""}
                    />
                    <LongField
                      label="Description"
                      onChange={(description) =>
                        updateService(service.clientKey, { description })
                      }
                      value={service.description ?? ""}
                    />
                    <div className="wedding-admin__field wedding-admin__field--wide">
                      <ImageUploader
                        aspectRatio="4:3"
                        folder="wedding"
                        label="Service card image"
                        onChange={(cover_image_url, cloudinary_public_id) =>
                          updateService(service.clientKey, {
                            cover_image_url,
                            cloudinary_public_id,
                          })
                        }
                        placementKey="wedding.service"
                        publicId={service.cloudinary_public_id}
                        value={service.cover_image_url}
                      />
                      {service.cover_image_url && (
                        <button
                          className="wedding-admin__text-button"
                          onClick={() =>
                            updateService(service.clientKey, {
                              cover_image_url: null,
                              cloudinary_public_id: null,
                            })
                          }
                          type="button"
                        >
                          Remove card image
                        </button>
                      )}
                    </div>
                    <label className="wedding-admin__toggle">
                      <input
                        checked={service.is_published}
                        onChange={(event) =>
                          updateService(service.clientKey, {
                            is_published: event.currentTarget.checked,
                          })
                        }
                        type="checkbox"
                      />
                      Published on public page
                    </label>
                    <label className="wedding-admin__toggle">
                      <input
                        checked={service.is_featured}
                        onChange={(event) =>
                          updateService(service.clientKey, {
                            is_featured: event.currentTarget.checked,
                          })
                        }
                        type="checkbox"
                      />
                      Featured service
                    </label>
                  </div>

                  {service.id && (
                    <div className="wedding-admin__gallery">
                      <div className="wedding-admin__section-heading">
                        <div>
                          <h4>Service gallery</h4>
                          <p>Replace images, edit alt text, reorder or delete.</p>
                        </div>
                      </div>
                      {service.images.map((image, index) => (
                        <div className="wedding-admin__gallery-row" key={image.id}>
                          <NextImage
                            alt={image.alt_text ?? service.name}
                            height={230}
                            sizes="(max-width: 640px) 100vw, 320px"
                            src={image.image_url}
                            width={320}
                          />
                          <div>
                            <ImageUploader
                              aspectRatio="3:2"
                              folder="wedding"
                              label="Gallery image"
                              onChange={(image_url, cloudinary_public_id) =>
                                void updateServiceImage(service, image, {
                                  image_url,
                                  cloudinary_public_id,
                                })
                              }
                              placementKey="wedding.gallery"
                              publicId={image.cloudinary_public_id}
                              value={image.image_url}
                            />
                            <Field
                              label="Alt text"
                              onChange={(alt_text) =>
                                setServices((current) =>
                                  current.map((item) =>
                                    item.clientKey !== service.clientKey
                                      ? item
                                      : {
                                          ...item,
                                          images: item.images.map((entry) =>
                                            entry.id === image.id
                                              ? { ...entry, alt_text }
                                              : entry,
                                          ),
                                        },
                                  ),
                                )
                              }
                              value={image.alt_text ?? ""}
                            />
                            <button
                              className="wedding-admin__small-action"
                              disabled={saving !== null}
                              onClick={() =>
                                void updateServiceImage(service, image, {
                                  alt_text: image.alt_text,
                                })
                              }
                              type="button"
                            >
                              Save alt text
                            </button>
                          </div>
                          <div className="wedding-admin__row-actions">
                            <button
                              aria-label={`Move gallery image ${index + 1} up`}
                              disabled={index === 0 || saving !== null}
                              onClick={() =>
                                void reorderServiceImages(service, index, -1)
                              }
                              type="button"
                            >
                              <ArrowUp size={15} />
                            </button>
                            <button
                              aria-label={`Move gallery image ${index + 1} down`}
                              disabled={
                                index === service.images.length - 1 ||
                                saving !== null
                              }
                              onClick={() =>
                                void reorderServiceImages(service, index, 1)
                              }
                              type="button"
                            >
                              <ArrowDown size={15} />
                            </button>
                            <button
                              aria-label={`Delete gallery image ${index + 1}`}
                              disabled={saving !== null}
                              onClick={() =>
                                void deleteServiceImage(service, image)
                              }
                              type="button"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      ))}
                      <ImageUploader
                        aspectRatio="3:2"
                        folder="wedding"
                        label="Add service gallery photo"
                        onChange={(image_url, cloudinary_public_id) =>
                          void addServiceImage(
                            service,
                            image_url,
                            cloudinary_public_id,
                          )
                        }
                        placementKey="wedding.gallery"
                        publicId={null}
                        value={null}
                      />
                    </div>
                  )}
                  {!service.id && (
                    <p className="wedding-admin__helper">
                      Save the service before adding its gallery.
                    </p>
                  )}

                  <div className="wedding-admin__actions">
                    <button
                      className="wedding-admin__delete"
                      disabled={saving !== null}
                      onClick={() => void deleteService(service)}
                      type="button"
                    >
                      <Trash2 size={15} /> Delete service
                    </button>
                    <button
                      className="button-gold"
                      disabled={
                        saving !== null ||
                        !service.name.trim() ||
                        !service.slug.trim()
                      }
                      onClick={() => void saveService(service)}
                      type="button"
                    >
                      <Save size={15} />
                      {saving === `service:${service.clientKey}`
                        ? "Saving…"
                        : service.is_published
                          ? "Save & publish"
                          : "Save draft"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="wedding-empty wedding-empty--admin">
              No wedding services yet. Add the first service above.
            </p>
          )}
        </section>
      )}

      {panel === "highlights" && (
        <section className="wedding-admin__panel">
          <div className="wedding-admin__section-heading">
            <div>
              <h2>Wedding highlights carousel</h2>
              <p>Upload, replace, reorder, publish or remove carousel photographs.</p>
            </div>
            <button
              className="button-gold"
              disabled={saving !== null || !highlights.length}
              onClick={() => void saveHighlightOrder()}
              type="button"
            >
              <Save size={15} />
              {saving === "highlight-order" ? "Saving order…" : "Save carousel order"}
            </button>
          </div>
          <div className="wedding-admin__new-row">
            <ImageUploader
              aspectRatio="3:2"
              folder="wedding"
              label="New highlight photograph"
              onChange={(image_url, cloudinary_public_id) =>
                setNewHighlight((current) => ({
                  ...current,
                  image_url,
                  cloudinary_public_id,
                }))
              }
              placementKey="wedding.highlight"
              publicId={newHighlight.cloudinary_public_id}
              value={newHighlight.image_url}
            />
            <Field
              label="Alt text"
              onChange={(alt_text) =>
                setNewHighlight((current) => ({ ...current, alt_text }))
              }
              value={newHighlight.alt_text}
            />
            <Field
              label="Caption"
              onChange={(caption) =>
                setNewHighlight((current) => ({ ...current, caption }))
              }
              value={newHighlight.caption}
            />
            <Field
              label="Display order"
              max={10000}
              min={0}
              onChange={(value) =>
                setNewHighlight((current) => ({
                  ...current,
                  sort_order: Number(value),
                }))
              }
              type="number"
              value={String(newHighlight.sort_order)}
            />
            <button
              className="button-gold"
              disabled={saving !== null || !newHighlight.image_url}
              onClick={() => void createHighlight()}
              type="button"
            >
              <Plus size={16} /> Add highlight
            </button>
          </div>

          {highlights.length ? (
            <div className="wedding-admin__list">
              {highlights.map((highlight, index) => (
                <article className="wedding-admin__card" key={highlight.id}>
                  <div className="wedding-admin__highlight-row">
                    <NextImage
                      alt={highlight.alt_text ?? "Wedding highlight"}
                      height={230}
                      sizes="(max-width: 640px) 100vw, 320px"
                      src={highlight.image_url}
                      width={320}
                    />
                    <div className="wedding-admin__content-grid">
                      <ImageUploader
                        aspectRatio="3:2"
                        folder="wedding"
                        label="Carousel image"
                        onChange={(image_url, cloudinary_public_id) =>
                          setHighlights((current) =>
                            current.map((item) =>
                              item.id === highlight.id
                                ? { ...item, image_url, cloudinary_public_id }
                                : item,
                            ),
                          )
                        }
                        placementKey="wedding.highlight"
                        publicId={highlight.cloudinary_public_id}
                        value={highlight.image_url}
                      />
                      <Field
                        label="Alt text"
                        onChange={(alt_text) =>
                          setHighlights((current) =>
                            current.map((item) =>
                              item.id === highlight.id
                                ? { ...item, alt_text }
                                : item,
                            ),
                          )
                        }
                        value={highlight.alt_text ?? ""}
                      />
                      <Field
                        label="Caption"
                        onChange={(caption) =>
                          setHighlights((current) =>
                            current.map((item) =>
                              item.id === highlight.id
                                ? { ...item, caption }
                                : item,
                            ),
                          )
                        }
                        value={highlight.caption ?? ""}
                      />
                      <Field
                        label="Display order"
                        max={10000}
                        min={0}
                        onChange={(value) =>
                          setHighlights((current) =>
                            current.map((item) =>
                              item.id === highlight.id
                                ? { ...item, sort_order: Number(value) }
                                : item,
                            ),
                          )
                        }
                        type="number"
                        value={String(highlight.sort_order)}
                      />
                      <label className="wedding-admin__toggle">
                        <input
                          checked={highlight.is_published}
                          onChange={(event) =>
                            setHighlights((current) =>
                              current.map((item) =>
                                item.id === highlight.id
                                  ? {
                                      ...item,
                                      is_published: event.currentTarget.checked,
                                    }
                                  : item,
                              ),
                            )
                          }
                          type="checkbox"
                        />
                        Published on public page
                      </label>
                    </div>
                  </div>
                  <div className="wedding-admin__actions">
                    <div className="wedding-admin__row-actions">
                      <button
                        aria-label={`Move ${highlight.caption || "highlight"} up`}
                        disabled={index === 0 || saving !== null}
                        onClick={() =>
                          setHighlights((current) => {
                            const next = [...current];
                            [next[index - 1], next[index]] = [
                              next[index],
                              next[index - 1],
                            ];
                            return next.map((item, order) => ({
                              ...item,
                              sort_order: order * 10,
                            }));
                          })
                        }
                        type="button"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        aria-label={`Move ${highlight.caption || "highlight"} down`}
                        disabled={
                          index === highlights.length - 1 || saving !== null
                        }
                        onClick={() =>
                          setHighlights((current) => {
                            const next = [...current];
                            [next[index], next[index + 1]] = [
                              next[index + 1],
                              next[index],
                            ];
                            return next.map((item, order) => ({
                              ...item,
                              sort_order: order * 10,
                            }));
                          })
                        }
                        type="button"
                      >
                        <ArrowDown size={15} />
                      </button>
                    </div>
                    <button
                      className="wedding-admin__delete"
                      disabled={saving !== null}
                      onClick={() => void deleteHighlight(highlight)}
                      type="button"
                    >
                      <Trash2 size={15} /> Delete
                    </button>
                    <button
                      className="button-gold"
                      disabled={saving !== null}
                      onClick={() => void saveHighlight(highlight)}
                      type="button"
                    >
                      <Save size={15} />
                      {saving === `highlight:${highlight.id}` ? "Saving…" : "Save highlight"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="wedding-empty wedding-empty--admin">
              No wedding photographs are published yet.
            </p>
          )}
        </section>
      )}
    </main>
  );
}
