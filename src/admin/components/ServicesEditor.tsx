"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import ImageUploader from "@/admin/components/ImageUploader";
import ServiceAchievementsEditor from "@/admin/components/ServiceAchievementsEditor";
import { CORE_SERVICE_DEFAULTS } from "@/features/home/data";
import {
  HOME_SERVICE_CATEGORY_SLUG,
  type ServiceCategory,
  type ServiceImage,
  type ServiceItem,
  type ServicesPageData,
} from "@/features/services/data";

type CategoryDraft = Omit<ServiceCategory, "id"> & {
  id?: string;
  clientKey: string;
};

type ImageDraft = Omit<ServiceImage, "id"> & {
  id?: string;
  clientKey: string;
  original: ServiceImage;
};

type ServiceDraft = Omit<ServiceItem, "id" | "images"> & {
  id?: string;
  clientKey: string;
  images: ImageDraft[];
};

type Status = { kind: "success" | "warning" | "error"; message: string };

function toCategoryDraft(category: ServiceCategory): CategoryDraft {
  return { ...category, clientKey: category.id };
}

function toImageDraft(image: ServiceImage): ImageDraft {
  return { ...image, clientKey: image.id, original: image };
}

function toServiceDraft(service: ServiceItem): ServiceDraft {
  return {
    ...service,
    clientKey: service.id,
    images: service.images.map(toImageDraft),
  };
}

async function responseBody(response: Response): Promise<object | null> {
  try {
    const body: unknown = await response.json();
    return typeof body === "object" && body !== null ? body : null;
  } catch {
    return null;
  }
}

function bodyString(body: object | null, key: "error" | "warning" | "slug") {
  if (!body || !(key in body)) return null;
  const value: unknown = Object.getOwnPropertyDescriptor(body, key)?.value;
  return typeof value === "string" ? value : null;
}

function bodyId(body: object | null) {
  if (!body || !("id" in body)) return null;
  const value: unknown = Object.getOwnPropertyDescriptor(body, "id")?.value;
  return typeof value === "string" ? value : null;
}

function CategoryCard({
  category,
  serviceCount,
  saving,
  onChange,
  onSave,
  onDelete,
}: {
  category: CategoryDraft;
  serviceCount: number;
  saving: string | null;
  onChange: (update: Partial<CategoryDraft>) => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  const key = `category:${category.clientKey}`;
  const isHomepageCategory = category.slug === HOME_SERVICE_CATEGORY_SLUG;

  return (
    <article className="rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-heading text-xl text-accent">
            {category.name || "New service category"}
          </h3>
          <p className="mt-1 text-xs text-muted">
            {category.slug || "URL slug is generated when saved"}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-ivory">
          <input
            checked={category.is_active}
            className="accent-accent"
            onChange={(event) =>
              onChange({ is_active: event.currentTarget.checked })
            }
            type="checkbox"
          />
          Published on Services page
        </label>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(240px,0.7fr)]">
        <div className="space-y-4">
          <label className="block space-y-2 text-sm text-muted">
            <span>Category name</span>
            <input
              className="w-full rounded border border-border bg-background px-3 py-2 text-ivory"
              maxLength={120}
              onChange={(event) =>
                onChange({ name: event.currentTarget.value })
              }
              value={category.name}
            />
          </label>
          <label className="block space-y-2 text-sm text-muted">
            <span>Page copy (tagline and overview, one per line)</span>
            <textarea
              className="min-h-28 w-full rounded border border-border bg-background px-3 py-2 text-ivory"
              maxLength={2500}
              onChange={(event) =>
                onChange({ description: event.currentTarget.value })
              }
              value={category.description ?? ""}
            />
          </label>
          <label className="block space-y-2 text-sm text-muted">
            <span>Display order</span>
            <input
              className="w-28 rounded border border-border bg-background px-3 py-2 text-ivory"
              max={1000}
              min={0}
              onChange={(event) =>
                onChange({ sort_order: Number(event.currentTarget.value) })
              }
              type="number"
              value={category.sort_order}
            />
          </label>
        </div>

        <div className="space-y-4">
          <ImageUploader
            aspectRatio="4:3"
            folder="services"
            label="Category image"
            onChange={(image_url, cloudinary_public_id) =>
              onChange({ image_url, cloudinary_public_id })
            }
            placementKey="service.category"
            publicId={category.cloudinary_public_id}
            value={category.image_url}
          />
          {category.image_url && (
            <button
              className="text-sm text-red-300 hover:text-red-200"
              onClick={() =>
                onChange({ image_url: null, cloudinary_public_id: null })
              }
              type="button"
            >
              Remove image on save
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-3">
        {category.id && !isHomepageCategory && (
          <button
            aria-busy={saving === `delete:category:${category.id}`}
            className="inline-flex items-center gap-2 rounded-md border border-red-500/40 px-4 py-2 text-sm text-red-200 disabled:opacity-50"
            disabled={saving !== null || serviceCount > 0}
            onClick={onDelete}
            title={
              serviceCount
                ? "Move or delete its services before deleting this category."
                : undefined
            }
            type="button"
          >
            <Trash2 aria-hidden="true" size={15} />
            {saving === `delete:${key}` ? "Deleting…" : "Delete category"}
          </button>
        )}
        <button
          className="button-gold inline-flex min-h-10 items-center gap-2 px-4 text-sm disabled:opacity-50"
          disabled={saving !== null || !category.name.trim()}
          onClick={onSave}
          type="button"
        >
          <Save aria-hidden="true" size={15} />
          {saving === key ? "Saving…" : "Save category"}
        </button>
      </div>
      {serviceCount > 0 && !isHomepageCategory && (
        <p className="mt-3 text-right text-xs text-muted">
          Delete or move the {serviceCount} linked service
          {serviceCount === 1 ? "" : "s"} first.
        </p>
      )}
    </article>
  );
}

function ServiceImageCard({
  image,
  saving,
  onChange,
  onSave,
  onDelete,
}: {
  image: ImageDraft;
  saving: string | null;
  onChange: (update: Partial<ImageDraft>) => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  const key = `image:${image.clientKey}`;
  const isDirty =
    image.image_url !== image.original.image_url ||
    image.cloudinary_public_id !== image.original.cloudinary_public_id ||
    image.alt_text !== image.original.alt_text ||
    image.is_primary !== image.original.is_primary ||
    image.sort_order !== image.original.sort_order;

  return (
    <div className="rounded-lg border border-border bg-background/70 p-4">
      <ImageUploader
        aspectRatio="3:2"
        folder="services"
        label={image.is_primary ? "Primary gallery image" : "Gallery image"}
        onChange={(image_url, cloudinary_public_id) =>
          onChange({ image_url, cloudinary_public_id })
        }
        placementKey="service.gallery"
        publicId={image.cloudinary_public_id}
        value={image.image_url}
      />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-2 text-sm text-muted sm:col-span-2">
          Alt text
          <input
            className="rounded border border-border bg-surface px-3 py-2 text-ivory"
            maxLength={200}
            onChange={(event) =>
              onChange({ alt_text: event.currentTarget.value })
            }
            value={image.alt_text ?? ""}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-ivory">
          <input
            checked={image.is_primary}
            className="accent-accent"
            onChange={(event) =>
              onChange({ is_primary: event.currentTarget.checked })
            }
            type="checkbox"
          />
          Primary image
        </label>
        <label className="flex items-center gap-2 text-sm text-muted">
          Order
          <input
            className="w-20 rounded border border-border bg-surface px-2 py-1 text-ivory"
            max={1000}
            min={0}
            onChange={(event) =>
              onChange({ sort_order: Number(event.currentTarget.value) })
            }
            type="number"
            value={image.sort_order}
          />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button
          className="rounded-md border border-red-500/40 px-3 py-2 text-sm text-red-200 disabled:opacity-50"
          disabled={saving !== null || isDirty}
          onClick={onDelete}
          title={isDirty ? "Save the current image changes before deleting." : undefined}
          type="button"
        >
          Delete image
        </button>
        <button
          className="button-gold inline-flex items-center gap-2 px-3 py-2 text-sm disabled:opacity-50"
          disabled={saving !== null || !isDirty}
          onClick={onSave}
          type="button"
        >
          <Save aria-hidden="true" size={14} />
          {saving === key ? "Saving…" : "Save image"}
        </button>
      </div>
    </div>
  );
}

export default function ServicesEditor({
  initialData,
}: {
  initialData: ServicesPageData;
}) {
  const [categories, setCategories] = useState<CategoryDraft[]>(
    initialData.categories.map(toCategoryDraft),
  );
  const [services, setServices] = useState<ServiceDraft[]>(
    initialData.services.map(toServiceDraft),
  );
  const [saving, setSaving] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);

  const orderedCategories = [...categories].sort(
    (first, second) => first.sort_order - second.sort_order,
  );
  const orderedServices = [...services].sort(
    (first, second) => first.sort_order - second.sort_order,
  );

  function updateCategory(clientKey: string, update: Partial<CategoryDraft>) {
    setCategories((current) =>
      current.map((category) =>
        category.clientKey === clientKey
          ? { ...category, ...update }
          : category,
      ),
    );
  }

  function updateService(clientKey: string, update: Partial<ServiceDraft>) {
    setServices((current) =>
      current.map((service) =>
        service.clientKey === clientKey ? { ...service, ...update } : service,
      ),
    );
  }

  function updateImage(
    serviceKey: string,
    imageKey: string,
    update: Partial<ImageDraft>,
  ) {
    setServices((current) =>
      current.map((service) =>
        service.clientKey === serviceKey
          ? {
              ...service,
              images: service.images.map((image) =>
                image.clientKey === imageKey
                  ? { ...image, ...update }
                  : image,
              ),
            }
          : service,
      ),
    );
  }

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
      const body = await responseBody(response);
      if (!response.ok) {
        setStatus({
          kind: "error",
          message:
            bodyString(body, "error") ??
            `${method === "DELETE" ? "Delete" : "Save"} failed (HTTP ${response.status}).`,
        });
        return null;
      }
      return body;
    } catch {
      setStatus({
        kind: "error",
        message: "Unable to reach the services API. Try again.",
      });
      return null;
    } finally {
      setSaving(null);
    }
  }

  function setSavedStatus(body: object | null, message: string) {
    const warning = bodyString(body, "warning");
    setStatus({
      kind: warning ? "warning" : "success",
      message: warning ?? message,
    });
  }

  function addCategory() {
    if (categories.some((category) => !category.id)) return;
    const clientKey = `new-category-${Date.now()}`;
    setCategories((current) => [
      ...current,
      {
        clientKey,
        name: "",
        slug: "",
        description: "",
        image_url: null,
        cloudinary_public_id: null,
        is_active: false,
        sort_order: current.length,
      },
    ]);
  }

  function addService() {
    const category = categories.find((item) => item.id);
    const categoryId = category?.id;
    if (!categoryId) {
      setStatus({
        kind: "error",
        message: "Create and save a service category before adding services.",
      });
      return;
    }

    const clientKey = `new-service-${Date.now()}`;
    setServices((current) => [
      ...current,
      {
        clientKey,
        category_id: categoryId,
        category_name: category.name,
        category_slug: category.slug,
        name: "",
        slug: "",
        short_description: "",
        hero_description: "",
        description: "",
        learning_details: "",
        feature_highlights: [],
        benefits: [],
        seo_title: "",
        seo_description: "",
        cover_image_url: null,
        cover_image_alt: "",
        cloudinary_public_id: null,
        about_image_url: null,
        about_image_alt: "",
        about_cloudinary_public_id: null,
        is_featured: false,
        is_published: false,
        sort_order: current.length,
        images: [],
        achievements: [],
      },
    ]);
  }

  async function saveCategory(category: CategoryDraft) {
    const key = `category:${category.clientKey}`;
    const { id } = category;
    const body = await mutate(id ? "PATCH" : "POST", key, {
      kind: "category",
      name: category.name,
      description: category.description,
      image_url: category.image_url,
      cloudinary_public_id: category.cloudinary_public_id,
      is_active: category.is_active,
      sort_order: category.sort_order,
      ...(id ? { id } : {}),
    });
    if (!body) return;

    const savedId = bodyId(body);
    if (!savedId) {
      setStatus({
        kind: "error",
        message: "The save response was incomplete. Reload to verify the category.",
      });
      return;
    }

    setCategories((current) =>
      current.map((item) =>
        item.clientKey === category.clientKey
          ? {
              ...item,
              id: savedId,
              slug: bodyString(body, "slug") ?? item.slug,
            }
          : item,
      ),
    );
    setSavedStatus(body, "Service category saved.");
  }

  async function saveService(service: ServiceDraft) {
    if (CORE_SERVICE_DEFAULTS.some((item) => item.slug === service.slug)) {
      const category = categories.find(
        (item) => item.id === service.category_id,
      );
      if (category?.slug !== HOME_SERVICE_CATEGORY_SLUG) {
        setStatus({
          kind: "error",
          message: "Core homepage services must stay in the homepage category.",
        });
        return;
      }
    }

    const key = `service:${service.clientKey}`;
    const { id } = service;
    const body = await mutate(id ? "PATCH" : "POST", key, {
      kind: "service",
      ...(id ? { id } : {}),
      category_id: service.category_id,
      name: service.name,
      slug: service.slug,
      short_description: service.short_description ?? "",
      hero_description: service.hero_description ?? "",
      description: service.description ?? "",
      learning_details: service.learning_details ?? "",
      feature_highlights: service.feature_highlights,
      benefits: service.benefits,
      seo_title: service.seo_title ?? "",
      seo_description: service.seo_description ?? "",
      cover_image_url: service.cover_image_url,
      cover_image_alt: service.cover_image_alt ?? "",
      cloudinary_public_id: service.cloudinary_public_id,
      about_image_url: service.about_image_url,
      about_image_alt: service.about_image_alt ?? "",
      about_cloudinary_public_id: service.about_cloudinary_public_id,
      is_published: service.is_published,
      sort_order: service.sort_order,
    });
    if (!body) return;

    const savedId = bodyId(body);
    if (!savedId) {
      setStatus({
        kind: "error",
        message: "The save response was incomplete. Reload to verify the service.",
      });
      return;
    }

    setServices((current) =>
      current.map((item) =>
        item.clientKey === service.clientKey
          ? { ...item, id: savedId }
          : item,
      ),
    );
    setSavedStatus(body, "Service saved.");
  }

  async function addImage(
    service: ServiceDraft,
    imageUrl: string,
    publicId: string,
  ) {
    if (!service.id) {
      setStatus({
        kind: "error",
        message: "Save the service before adding gallery images.",
      });
      return;
    }

    const key = `image:new:${service.clientKey}`;
    const body = await mutate("POST", key, {
      kind: "image",
      service_id: service.id,
      image_url: imageUrl,
      cloudinary_public_id: publicId,
      alt_text: service.name,
      is_primary: service.images.length === 0,
      sort_order: service.images.length,
    });
    if (!body) return;

    const id = bodyId(body);
    if (!id) {
      setStatus({
        kind: "error",
        message: "The image save response was incomplete. Reload to verify it.",
      });
      return;
    }

    const savedImage: ServiceImage = {
      id,
      service_id: service.id,
      image_url: imageUrl,
      cloudinary_public_id: publicId,
      alt_text: service.name,
      is_primary: service.images.length === 0,
      sort_order: service.images.length,
    };
    setServices((current) =>
      current.map((item) =>
        item.clientKey === service.clientKey
          ? {
              ...item,
              images: [...item.images, toImageDraft(savedImage)],
            }
          : item,
      ),
    );
    setSavedStatus(body, "Service image uploaded and saved.");
  }

  async function saveImage(service: ServiceDraft, image: ImageDraft) {
    if (!service.id || !image.id) return;
    const key = `image:${image.clientKey}`;
    const body = await mutate("PATCH", key, {
      kind: "image",
      id: image.id,
      service_id: service.id,
      image_url: image.image_url,
      cloudinary_public_id: image.cloudinary_public_id,
      alt_text: image.alt_text ?? "",
      is_primary: image.is_primary,
      sort_order: image.sort_order,
    });
    if (!body) return;

    const savedImage: ServiceImage = {
      id: image.id,
      service_id: image.service_id,
      image_url: image.image_url,
      cloudinary_public_id: image.cloudinary_public_id,
      alt_text: image.alt_text,
      is_primary: image.is_primary,
      sort_order: image.sort_order,
    };
    setServices((current) =>
      current.map((item) =>
        item.clientKey === service.clientKey
          ? {
              ...item,
              images: item.images.map((currentImage) =>
                currentImage.clientKey === image.clientKey
                  ? { ...currentImage, original: savedImage }
                  : currentImage,
              ),
            }
          : item,
      ),
    );
    setSavedStatus(body, "Service image saved.");
  }

  async function deleteItem(
    kind: "category" | "service" | "image",
    id: string | undefined,
    label: string,
    serviceId?: string,
  ) {
    if (!id || !window.confirm(`Delete this ${label}?`)) return;
    const key = `delete:${kind}:${id}`;
    const body = await mutate("DELETE", key, {
      kind,
      id,
      ...(serviceId ? { service_id: serviceId } : {}),
    });
    if (!body) return;

    if (kind === "category") {
      setCategories((current) => current.filter((item) => item.id !== id));
    } else if (kind === "service") {
      setServices((current) => current.filter((item) => item.id !== id));
    } else if (serviceId) {
      setServices((current) =>
        current.map((service) =>
          service.id === serviceId
            ? {
                ...service,
                images: service.images.filter((image) => image.id !== id),
              }
            : service,
        ),
      );
    }
    setSavedStatus(body, `${label} deleted.`);
  }

  return (
    <main className="theme-page min-h-screen px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              className="mb-3 inline-flex items-center gap-2 text-sm text-muted hover:text-accent"
              href="/admin/dashboard"
            >
              <ArrowLeft aria-hidden="true" size={16} /> Dashboard
            </Link>
            <h1 className="font-heading text-3xl text-accent sm:text-4xl">
              Services content
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Manage service categories, cards, gallery images, publishing and display order.
              Homepage core service records are shared with the homepage cards.
            </p>
          </div>
          <Link
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm text-ivory hover:bg-accent/10"
            href="/services"
            target="_blank"
          >
            View Services page <ExternalLink aria-hidden="true" size={15} />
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

        <section aria-labelledby="services-categories-title" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-2xl text-ivory" id="services-categories-title">
                Service categories
              </h2>
              <p className="mt-1 text-sm text-muted">
                The unrelated Development category is intentionally excluded from this Sri Abinayas page.
              </p>
            </div>
            <button
              className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-accent hover:bg-accent/10 disabled:opacity-50"
              disabled={saving !== null || categories.some((category) => !category.id)}
              onClick={addCategory}
              type="button"
            >
              <Plus aria-hidden="true" size={15} /> Add category
            </button>
          </div>
          {orderedCategories.length ? (
            orderedCategories.map((category) => (
              <CategoryCard
                category={category}
                key={category.clientKey}
                onChange={(update) =>
                  updateCategory(category.clientKey, update)
                }
                onDelete={() =>
                  void deleteItem(
                    "category",
                    category.id,
                    "service category",
                  )
                }
                onSave={() => void saveCategory(category)}
                saving={saving}
                serviceCount={
                  category.id
                    ? services.filter(
                        (service) => service.category_id === category.id,
                      ).length
                    : 0
                }
              />
            ))
          ) : (
            <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted">
              No Sri Abinayas service categories are configured.
            </p>
          )}
        </section>

        <section aria-labelledby="services-list-title" className="mt-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-2xl text-ivory" id="services-list-title">
                Services and images
              </h2>
              <p className="mt-1 text-sm text-muted">
                Save a service before adding its gallery images. Delete gallery images before deleting a service.
              </p>
            </div>
            <button
              className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-accent hover:bg-accent/10 disabled:opacity-50"
              disabled={saving !== null || !categories.some((category) => category.id)}
              onClick={addService}
              type="button"
            >
              <Plus aria-hidden="true" size={15} /> Add service
            </button>
          </div>

          {orderedServices.length ? (
            <div className="space-y-5">
              {orderedServices.map((service) => {
                const key = `service:${service.clientKey}`;
                const coreService = CORE_SERVICE_DEFAULTS.some(
                  (item) => item.slug === service.slug,
                );
                const linkedImages = service.images.length;
                const linkedAchievements = service.achievements.length;

                return (
                  <article
                    className="rounded-xl border border-border bg-surface p-5 sm:p-6"
                    key={service.clientKey}
                  >
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-heading text-xl text-accent">
                          {service.name || "New service"}
                        </h3>
                        <p className="mt-1 text-xs text-muted">
                          {coreService
                            ? "Core service link is preserved for the homepage."
                            : service.slug || "Enter a URL slug"}
                        </p>
                      </div>
                      <label className="flex items-center gap-2 text-sm text-ivory">
                        <input
                          checked={service.is_published}
                          className="accent-accent"
                          onChange={(event) =>
                            updateService(service.clientKey, {
                              is_published: event.currentTarget.checked,
                            })
                          }
                          type="checkbox"
                        />
                        Published
                      </label>
                    </div>

                    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.65fr)]">
                      <div className="grid gap-4 md:grid-cols-2">
                        <label className="grid gap-2 text-sm text-muted">
                          Service name
                          <input
                            className="rounded border border-border bg-background px-3 py-2 text-ivory"
                            maxLength={120}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                name: event.currentTarget.value,
                              })
                            }
                            value={service.name}
                          />
                        </label>
                        <label className="grid gap-2 text-sm text-muted">
                          URL slug
                          <input
                            className="rounded border border-border bg-background px-3 py-2 text-ivory disabled:opacity-60"
                            disabled={coreService}
                            maxLength={100}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                slug: event.currentTarget.value,
                              })
                            }
                            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                            value={service.slug}
                          />
                        </label>
                        <label className="grid gap-2 text-sm text-muted md:col-span-2">
                          Category
                          <select
                            className="rounded border border-border bg-background px-3 py-2 text-ivory disabled:opacity-60"
                            disabled={coreService}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                category_id: event.currentTarget.value,
                              })
                            }
                            value={service.category_id}
                          >
                            {categories
                              .filter((category) => category.id)
                              .map((category) => (
                                <option key={category.id} value={category.id}>
                                  {category.name}
                                </option>
                              ))}
                          </select>
                        </label>
                        <label className="grid gap-2 text-sm text-muted md:col-span-2">
                          Hero tagline
                          <textarea
                            className="min-h-20 rounded border border-border bg-background px-3 py-2 text-ivory"
                            maxLength={500}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                short_description: event.currentTarget.value,
                              })
                            }
                            value={service.short_description ?? ""}
                          />
                        </label>
                        <label className="grid gap-2 text-sm text-muted md:col-span-2">
                          Hero introduction
                          <textarea
                            className="min-h-24 rounded border border-border bg-background px-3 py-2 text-ivory"
                            maxLength={2000}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                hero_description: event.currentTarget.value,
                              })
                            }
                            value={service.hero_description ?? ""}
                          />
                        </label>
                        <label className="grid gap-2 text-sm text-muted md:col-span-2">
                          About the class
                          <textarea
                            className="min-h-28 rounded border border-border bg-background px-3 py-2 text-ivory"
                            maxLength={5000}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                description: event.currentTarget.value,
                              })
                            }
                            value={service.description ?? ""}
                          />
                        </label>
                        <label className="grid gap-2 text-sm text-muted md:col-span-2">
                          What you will learn (one point per line)
                          <textarea
                            className="min-h-24 rounded border border-border bg-background px-3 py-2 text-ivory"
                            maxLength={5000}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                learning_details: event.currentTarget.value,
                              })
                            }
                            value={service.learning_details ?? ""}
                          />
                        </label>
                        <label className="grid gap-2 text-sm text-muted md:col-span-2">
                          Hero highlights (one per line)
                          <textarea
                            className="min-h-20 rounded border border-border bg-background px-3 py-2 text-ivory"
                            maxLength={1000}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                feature_highlights: event.currentTarget.value
                                  .split(/\r?\n/)
                                  .map((item) => item.trim())
                                  .filter(Boolean),
                              })
                            }
                            value={service.feature_highlights.join("\n")}
                          />
                        </label>
                        <label className="grid gap-2 text-sm text-muted md:col-span-2">
                          Benefits (one per line)
                          <textarea
                            className="min-h-24 rounded border border-border bg-background px-3 py-2 text-ivory"
                            maxLength={3000}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                benefits: event.currentTarget.value
                                  .split(/\r?\n/)
                                  .map((item) => item.trim())
                                  .filter(Boolean),
                              })
                            }
                            value={service.benefits.join("\n")}
                          />
                        </label>
                        <label className="grid gap-2 text-sm text-muted md:col-span-2">
                          SEO title
                          <input
                            className="rounded border border-border bg-background px-3 py-2 text-ivory"
                            maxLength={160}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                seo_title: event.currentTarget.value,
                              })
                            }
                            placeholder={`${service.name || "Service"} | Sri Abinayas`}
                            value={service.seo_title ?? ""}
                          />
                        </label>
                        <label className="grid gap-2 text-sm text-muted md:col-span-2">
                          Meta description
                          <textarea
                            className="min-h-20 rounded border border-border bg-background px-3 py-2 text-ivory"
                            maxLength={320}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                seo_description: event.currentTarget.value,
                              })
                            }
                            value={service.seo_description ?? ""}
                          />
                        </label>
                        <label className="grid w-32 gap-2 text-sm text-muted">
                          Display order
                          <input
                            className="rounded border border-border bg-background px-3 py-2 text-ivory"
                            max={1000}
                            min={0}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                sort_order: Number(event.currentTarget.value),
                              })
                            }
                            type="number"
                            value={service.sort_order}
                          />
                        </label>
                      </div>

                      <div className="space-y-6">
                        <ImageUploader
                          aspectRatio="4:3"
                          folder="services"
                          label="Card cover image"
                          onChange={(cover_image_url, cloudinary_public_id) =>
                            updateService(service.clientKey, {
                              cover_image_url,
                              cloudinary_public_id,
                            })
                          }
                          placementKey="service.cover"
                          publicId={service.cloudinary_public_id}
                          value={service.cover_image_url}
                        />
                        <label className="grid gap-2 text-sm text-muted">
                          Card cover image alt text
                          <input
                            className="rounded border border-border bg-background px-3 py-2 text-ivory"
                            maxLength={200}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                cover_image_alt: event.currentTarget.value,
                              })
                            }
                            value={service.cover_image_alt ?? ""}
                          />
                        </label>
                        {service.cover_image_url && (
                          <button
                            className="text-sm text-red-300 hover:text-red-200"
                            onClick={() =>
                              updateService(service.clientKey, {
                                cover_image_url: null,
                                cloudinary_public_id: null,
                              })
                            }
                            type="button"
                          >
                            Remove cover image on save
                          </button>
                        )}
                        <ImageUploader
                          aspectRatio="4:3"
                          folder="services"
                          label="About section image"
                          onChange={(about_image_url, about_cloudinary_public_id) =>
                            updateService(service.clientKey, {
                              about_image_url,
                              about_cloudinary_public_id,
                            })
                          }
                          placementKey="service.about"
                          publicId={service.about_cloudinary_public_id}
                          value={service.about_image_url}
                        />
                        <label className="grid gap-2 text-sm text-muted">
                          About image alt text
                          <input
                            className="rounded border border-border bg-background px-3 py-2 text-ivory"
                            maxLength={200}
                            onChange={(event) =>
                              updateService(service.clientKey, {
                                about_image_alt: event.currentTarget.value,
                              })
                            }
                            value={service.about_image_alt ?? ""}
                          />
                        </label>
                        {service.about_image_url && (
                          <button
                            className="text-sm text-red-300 hover:text-red-200"
                            onClick={() =>
                              updateService(service.clientKey, {
                                about_image_url: null,
                                about_cloudinary_public_id: null,
                              })
                            }
                            type="button"
                          >
                            Remove About image on save
                          </button>
                        )}

                        <div className="space-y-3">
                          <div>
                            <h4 className="font-medium text-ivory">Gallery images</h4>
                            <p className="mt-1 text-xs text-muted">
                              Uploads are added to the service gallery immediately.
                            </p>
                          </div>
                          {service.id ? (
                            <>
                              <ImageUploader
                                aspectRatio="3:2"
                                folder="services"
                                label="Add gallery image"
                                onChange={(image_url, cloudinary_public_id) =>
                                  void addImage(
                                    service,
                                    image_url,
                                    cloudinary_public_id,
                                  )
                                }
                                placementKey="service.gallery"
                                publicId={null}
                                value={null}
                              />
                              {service.images.length ? (
                                service.images.map((image) => (
                                  <ServiceImageCard
                                    image={image}
                                    key={image.clientKey}
                                    onChange={(update) =>
                                      updateImage(
                                        service.clientKey,
                                        image.clientKey,
                                        update,
                                      )
                                    }
                                    onDelete={() =>
                                      void deleteItem(
                                        "image",
                                        image.id,
                                        "service image",
                                        service.id,
                                      )
                                    }
                                    onSave={() =>
                                      void saveImage(service, image)
                                    }
                                    saving={saving}
                                  />
                                ))
                              ) : (
                                <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted">
                                  No gallery images have been uploaded.
                                </p>
                              )}
                            </>
                          ) : (
                            <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted">
                              Save this service to upload gallery images.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <ServiceAchievementsEditor
                      initialAchievements={service.achievements}
                      serviceId={service.id}
                    />

                    <div className="mt-5 flex flex-wrap justify-end gap-3">
                      {service.id && !linkedImages && !linkedAchievements && (
                        <button
                          className="rounded-md border border-red-500/40 px-4 py-2 text-sm text-red-200 disabled:opacity-50"
                          disabled={saving !== null}
                          onClick={() =>
                            void deleteItem("service", service.id, "service")
                          }
                          type="button"
                        >
                          Delete service
                        </button>
                      )}
                      {service.id && linkedImages > 0 && (
                        <span className="self-center text-xs text-muted">
                          Delete its {linkedImages} gallery image
                          {linkedImages === 1 ? "" : "s"} before deleting this service.
                        </span>
                      )}
                      {service.id && linkedAchievements > 0 && (
                        <span className="self-center text-xs text-muted">
                          Delete its {linkedAchievements} achievement
                          {linkedAchievements === 1 ? "" : "s"} and their images first.
                        </span>
                      )}
                      <button
                        className="button-gold inline-flex min-h-10 items-center gap-2 px-4 text-sm disabled:opacity-50"
                        disabled={
                          saving !== null ||
                          !service.name.trim() ||
                          !service.slug.trim()
                        }
                        onClick={() => void saveService(service)}
                        type="button"
                      >
                        <Save aria-hidden="true" size={15} />
                        {saving === key ? "Saving…" : "Save service"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted">
              No services are configured. Add a service to begin.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
