"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import ImageUploader from "@/admin/components/ImageUploader";
import type {
  CostumeAdminData,
  CostumeAvailability,
  CostumeCategory,
  CostumeCollectionType,
  CostumeCustomField,
  CostumeEnquiry,
  CostumeImage,
  CostumeItem,
} from "@/features/costumes/data";

type CategoryDraft = Omit<CostumeCategory, "id"> & {
  id?: string;
  clientKey: string;
};

type CostumeDraft = {
  id?: string;
  clientKey: string;
  category_id: string;
  name: string;
  slug: string;
  description: string | null;
  age_group: string | null;
  gender: string | null;
  availability_status: CostumeAvailability;
  cover_image_url: string | null;
  cloudinary_public_id: string | null;
  custom_fields: CostumeCustomField[];
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
};

type ApiResult = {
  error?: string;
  warning?: string;
  id?: string;
  slug?: string;
};

type Notice = {
  kind: "success" | "warning" | "error";
  message: string;
};

type Panel = "categories" | "costumes" | "enquiries";
type CollectionFilter = "all" | CostumeCollectionType;

const collectionLabels: Record<CostumeCollectionType, string> = {
  fancy_dress: "Fancy Dress",
  bharatham_costumes: "Bharatham Costumes",
};

const availabilityOptions: Array<{
  value: CostumeAvailability;
  label: string;
}> = [
  { value: "available", label: "Available" },
  { value: "rented", label: "Currently rented" },
  { value: "maintenance", label: "Under maintenance" },
  { value: "unavailable", label: "Unavailable" },
];

const enquiryStatuses = [
  "new",
  "contacted",
  "confirmed",
  "completed",
  "cancelled",
] as const;

function toCategoryDraft(category: CostumeCategory): CategoryDraft {
  return { ...category, clientKey: category.id };
}

function toCostumeDraft(costume: CostumeItem): CostumeDraft {
  return {
    id: costume.id,
    clientKey: costume.id,
    category_id: costume.category_id,
    name: costume.name,
    slug: costume.slug,
    description: costume.description,
    age_group: costume.age_group,
    gender: costume.gender,
    availability_status:
      costume.availability_status === "available" ||
      costume.availability_status === "rented" ||
      costume.availability_status === "maintenance" ||
      costume.availability_status === "unavailable"
        ? costume.availability_status
        : "unavailable",
    cover_image_url: costume.cover_image_url,
    cloudinary_public_id: costume.cloudinary_public_id,
    custom_fields: costume.custom_fields,
    is_featured: costume.is_featured,
    is_published: costume.is_published,
    sort_order: costume.sort_order,
  };
}

function makeCategoryDraft(collectionType: CostumeCollectionType): CategoryDraft {
  const clientKey = crypto.randomUUID();
  return {
    clientKey,
    name: "",
    slug: "",
    description: "",
    image_url: null,
    cloudinary_public_id: null,
    collection_type: collectionType,
    is_active: true,
    sort_order: 0,
  };
}

function makeCostumeDraft(categoryId: string): CostumeDraft {
  const clientKey = crypto.randomUUID();
  return {
    clientKey,
    category_id: categoryId,
    name: "",
    slug: "",
    description: "",
    age_group: "",
    gender: "",
    availability_status: "available",
    cover_image_url: null,
    cloudinary_public_id: null,
    custom_fields: [],
    is_featured: false,
    is_published: false,
    sort_order: 0,
  };
}

function toSlug(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getResultString(result: ApiResult, key: "error" | "warning" | "id" | "slug") {
  const value = result[key];
  return typeof value === "string" ? value : undefined;
}

async function costumeRequest(method: "POST" | "PATCH" | "DELETE", payload: object) {
  const response = await fetch("/api/admin/costumes", {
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
      getResultString(result, "error") ??
        "The costume update could not be completed. Please try again.",
    );
  }
  return result;
}

function TextInput({
  label,
  value,
  onChange,
  maxLength,
  required = false,
  type = "text",
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  required?: boolean;
  type?: "text" | "number";
  min?: number;
  max?: number;
}) {
  return (
    <label className="costume-admin__field">
      <span>{label}</span>
      <input
        max={max}
        maxLength={maxLength}
        min={min}
        onChange={(event) => onChange(event.currentTarget.value)}
        required={required}
        type={type}
        value={value}
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
}) {
  return (
    <label className="costume-admin__field">
      <span>{label}</span>
      <textarea
        maxLength={maxLength}
        onChange={(event) => onChange(event.currentTarget.value)}
        rows={4}
        value={value}
      />
    </label>
  );
}

export default function CostumeRentalAdmin({
  initialData,
}: {
  initialData: CostumeAdminData;
}) {
  const [categories, setCategories] = useState<CategoryDraft[]>(
    () => initialData.categories.map(toCategoryDraft),
  );
  const [costumes, setCostumes] = useState<CostumeDraft[]>(
    () => initialData.costumes.map(toCostumeDraft),
  );
  const [imagesByCostume, setImagesByCostume] = useState<
    Record<string, CostumeImage[]>
  >(() =>
    Object.fromEntries(
      initialData.costumes.map((costume) => [costume.id, costume.images]),
    ),
  );
  const [enquiries, setEnquiries] = useState<CostumeEnquiry[]>(
    () => initialData.enquiries,
  );
  const [panel, setPanel] = useState<Panel>("categories");
  const [filter, setFilter] = useState<CollectionFilter>("fancy_dress");
  const [saving, setSaving] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const filteredCategories = useMemo(
    () =>
      categories
        .filter(
          (category) =>
            filter === "all" || category.collection_type === filter,
        )
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)),
    [categories, filter],
  );
  const filteredCostumes = useMemo(
    () =>
      costumes
        .filter((costume) => {
          if (filter === "all") return true;
          const category = categories.find(
            (item) => item.id === costume.category_id,
          );
          return category?.collection_type === filter;
        })
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)),
    [categories, costumes, filter],
  );
  const availableCategories = categories.filter(
    (category) =>
      category.collection_type !== null &&
      (filter === "all" || category.collection_type === filter),
  );
  const linkedEnquiryCostumeIds = new Set(
    enquiries.flatMap((enquiry) =>
      enquiry.costume_id ? [enquiry.costume_id] : [],
    ),
  );

  function updateCategory(clientKey: string, patch: Partial<CategoryDraft>) {
    setCategories((current) =>
      current.map((category) =>
        category.clientKey === clientKey
          ? {
              ...category,
              ...patch,
              ...(patch.collection_type &&
              patch.collection_type !== category.collection_type
                ? { image_url: null, cloudinary_public_id: null }
                : {}),
            }
          : category,
      ),
    );
  }

  function updateCostume(clientKey: string, patch: Partial<CostumeDraft>) {
    setCostumes((current) =>
      current.map((costume) => {
        if (costume.clientKey !== clientKey) return costume;
        const categoryChanged = patch.category_id !== undefined &&
          patch.category_id !== costume.category_id;
        const previousCategory = categories.find(
          (category) => category.id === costume.category_id,
        );
        const nextCategory = categories.find(
          (category) => category.id === patch.category_id,
        );
        const collectionChanged =
          categoryChanged &&
          previousCategory?.collection_type !== nextCategory?.collection_type;
        return {
          ...costume,
          ...patch,
          ...(collectionChanged
            ? {
                cover_image_url: null,
                cloudinary_public_id: null,
              }
            : {}),
        };
      }),
    );
  }

  function updateImage(
    costumeId: string,
    imageId: string,
    patch: Partial<CostumeImage>,
  ) {
    setImagesByCostume((current) => ({
      ...current,
      [costumeId]: (current[costumeId] ?? []).map((image) =>
        image.id === imageId ? { ...image, ...patch } : image,
      ),
    }));
  }

  async function saveCategory(category: CategoryDraft) {
    if (!category.name.trim() || !category.collection_type) {
      setNotice({
        kind: "error",
        message: "Add a category name and assign it to a collection before saving.",
      });
      return;
    }
    const saveKey = `category:${category.clientKey}`;
    setSaving(saveKey);
    setNotice(null);
    try {
      const payload = {
        kind: "category",
        ...(category.id ? { id: category.id } : {}),
        collection_type: category.collection_type,
        name: category.name.trim(),
        description: category.description ?? "",
        image_url: category.image_url,
        cloudinary_public_id: category.cloudinary_public_id,
        is_active: category.is_active,
        sort_order: category.sort_order,
      };
      const result = await costumeRequest(
        category.id ? "PATCH" : "POST",
        payload,
      );
      const id = getResultString(result, "id");
      const slug = getResultString(result, "slug") ?? category.slug;
      if (!id) throw new Error("The category was saved without a record ID.");
      setCategories((current) =>
        current.map((item) =>
          item.clientKey === category.clientKey
            ? { ...item, id, slug, clientKey: id }
            : item,
        ),
      );
      const warning = getResultString(result, "warning");
      setNotice({
        kind: warning ? "warning" : "success",
        message: warning ?? "Category saved and published settings updated.",
      });
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to save category.",
      });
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
    if (!window.confirm(`Delete the "${category.name}" category?`)) return;
    setSaving(`delete:category:${category.clientKey}`);
    setNotice(null);
    try {
      const result = await costumeRequest("DELETE", {
        kind: "category",
        id: category.id,
      });
      setCategories((current) =>
        current.filter((item) => item.clientKey !== category.clientKey),
      );
      setNotice({
        kind: getResultString(result, "warning") ? "warning" : "success",
        message:
          getResultString(result, "warning") ?? "Category deleted successfully.",
      });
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

  async function saveCostume(costume: CostumeDraft) {
    if (
      !costume.name.trim() ||
      !costume.slug.trim() ||
      !costume.category_id
    ) {
      setNotice({
        kind: "error",
        message: "Add a name, URL slug and assigned category before saving.",
      });
      return;
    }
    const customFields = costume.custom_fields
      .map((field) => ({
        ...field,
        label: field.label.trim(),
        value: field.value.trim(),
      }))
      .filter((field) => field.label || field.value);
    if (customFields.some((field) => !field.label)) {
      setNotice({
        kind: "error",
        message: "Add a label to each custom detail or remove it before saving.",
      });
      return;
    }
    const savedCustomFields = customFields.map((field, index) => ({
      ...field,
      sort_order: index * 10,
    }));

    const saveKey = `costume:${costume.clientKey}`;
    setSaving(saveKey);
    setNotice(null);
    try {
      const payload = {
        kind: "costume",
        ...(costume.id ? { id: costume.id } : {}),
        category_id: costume.category_id,
        name: costume.name.trim(),
        slug: costume.slug.trim(),
        description: costume.description ?? "",
        age_group: costume.age_group ?? "",
        gender: costume.gender ?? "",
        availability_status: costume.availability_status,
        cover_image_url: costume.cover_image_url,
        cloudinary_public_id: costume.cloudinary_public_id,
        custom_fields: savedCustomFields,
        is_featured: costume.is_featured,
        is_published: costume.is_published,
        sort_order: costume.sort_order,
      };
      const result = await costumeRequest(
        costume.id ? "PATCH" : "POST",
        payload,
      );
      const id = getResultString(result, "id");
      if (!id) throw new Error("The costume was saved without a record ID.");
      setCostumes((current) =>
        current.map((item) =>
          item.clientKey === costume.clientKey
            ? {
                ...item,
                id,
                clientKey: id,
                custom_fields: savedCustomFields,
              }
            : item,
        ),
      );
      setImagesByCostume((current) => ({
        ...current,
        [id]: current[id] ?? [],
      }));
      const warning = getResultString(result, "warning");
      setNotice({
        kind: warning ? "warning" : "success",
        message:
          warning ??
          (costume.is_published
            ? "Costume saved and published."
            : "Costume saved as a draft. Enable “Published on collection page” and save to show it in its category."),
      });
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to save costume.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function deleteCostume(costume: CostumeDraft) {
    if (!costume.id) {
      setCostumes((current) =>
        current.filter((item) => item.clientKey !== costume.clientKey),
      );
      return;
    }
    if (!window.confirm(`Delete "${costume.name}"?`)) return;
    setSaving(`delete:costume:${costume.clientKey}`);
    setNotice(null);
    try {
      const result = await costumeRequest("DELETE", {
        kind: "costume",
        id: costume.id,
      });
      setCostumes((current) =>
        current.filter((item) => item.clientKey !== costume.clientKey),
      );
      setImagesByCostume((current) => {
        const next = { ...current };
        delete next[costume.id as string];
        return next;
      });
      setNotice({
        kind: getResultString(result, "warning") ? "warning" : "success",
        message:
          getResultString(result, "warning") ?? "Costume deleted successfully.",
      });
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to delete costume.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function addGalleryImage(
    costume: CostumeDraft,
    imageUrl: string,
    cloudinaryPublicId: string,
  ) {
    if (!costume.id) {
      setNotice({
        kind: "error",
        message: "Save this costume before adding gallery photographs.",
      });
      return;
    }
    const images = imagesByCostume[costume.id] ?? [];
    setSaving(`image:add:${costume.id}`);
    setNotice(null);
    try {
      const result = await costumeRequest("POST", {
        kind: "image",
        costume_id: costume.id,
        image_url: imageUrl,
        cloudinary_public_id: cloudinaryPublicId,
        alt_text: `${costume.name} photograph`,
        is_primary: images.length === 0,
        sort_order: images.length * 10,
      });
      const id = getResultString(result, "id");
      if (!id) throw new Error("The photograph was uploaded but not saved.");
      const image: CostumeImage = {
        id,
        costume_id: costume.id,
        image_url: imageUrl,
        cloudinary_public_id: cloudinaryPublicId,
        alt_text: `${costume.name} photograph`,
        is_primary: images.length === 0,
        sort_order: images.length * 10,
      };
      setImagesByCostume((current) => ({
        ...current,
        [costume.id as string]: [...(current[costume.id as string] ?? []), image],
      }));
      setNotice({
        kind: "success",
        message: "Gallery photograph uploaded and saved.",
      });
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to save photograph.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function saveGalleryImage(
    costumeId: string,
    image: CostumeImage,
    changes: Partial<CostumeImage> = {},
  ) {
    const updated = { ...image, ...changes };
    setSaving(`image:${image.id}`);
    setNotice(null);
    try {
      const result = await costumeRequest("PATCH", {
        kind: "image",
        id: image.id,
        costume_id: costumeId,
        image_url: updated.image_url,
        cloudinary_public_id: updated.cloudinary_public_id,
        alt_text: updated.alt_text,
        is_primary: updated.is_primary,
        sort_order: updated.sort_order,
      });
      setImagesByCostume((current) => ({
        ...current,
        [costumeId]: (current[costumeId] ?? []).map((item) => {
          if (changes.is_primary && item.id !== image.id) {
            return { ...item, is_primary: false };
          }
          return item.id === image.id ? updated : item;
        }),
      }));
      setNotice({
        kind: getResultString(result, "warning") ? "warning" : "success",
        message:
          getResultString(result, "warning") ?? "Gallery photograph updated.",
      });
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to update photograph.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function deleteGalleryImage(costumeId: string, image: CostumeImage) {
    if (!window.confirm("Delete this gallery photograph?")) return;
    setSaving(`delete:image:${image.id}`);
    setNotice(null);
    try {
      const result = await costumeRequest("DELETE", {
        kind: "image",
        id: image.id,
        costume_id: costumeId,
      });
      setImagesByCostume((current) => ({
        ...current,
        [costumeId]: (current[costumeId] ?? []).filter(
          (item) => item.id !== image.id,
        ),
      }));
      setNotice({
        kind: getResultString(result, "warning") ? "warning" : "success",
        message:
          getResultString(result, "warning") ?? "Gallery photograph deleted.",
      });
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to delete photograph.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function saveEnquiry(enquiry: CostumeEnquiry) {
    setSaving(`enquiry:${enquiry.id}`);
    setNotice(null);
    try {
      await costumeRequest("PATCH", {
        kind: "enquiry",
        id: enquiry.id,
        status: enquiry.status ?? "new",
        admin_notes: enquiry.admin_notes ?? "",
      });
      setNotice({ kind: "success", message: "Booking enquiry updated." });
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to update enquiry.",
      });
    } finally {
      setSaving(null);
    }
  }

  async function deleteEnquiry(enquiry: CostumeEnquiry) {
    if (!window.confirm("Permanently delete this booking enquiry?")) return;
    setSaving(`delete:enquiry:${enquiry.id}`);
    setNotice(null);
    try {
      await costumeRequest("DELETE", { kind: "enquiry", id: enquiry.id });
      setEnquiries((current) =>
        current.filter((item) => item.id !== enquiry.id),
      );
      setNotice({ kind: "success", message: "Booking enquiry deleted." });
    } catch (error) {
      setNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to delete enquiry.",
      });
    } finally {
      setSaving(null);
    }
  }

  const newCollectionType: CostumeCollectionType =
    filter === "all" ? "fancy_dress" : filter;

  return (
    <main className="theme-page min-h-screen px-4 py-6 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              className="mb-3 inline-flex items-center gap-2 text-sm text-accent hover:underline"
              href="/admin/dashboard"
            >
              <ArrowLeft aria-hidden="true" size={15} />
              Admin dashboard
            </Link>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              Catalogue management
            </p>
            <h1 className="mt-1 font-heading text-3xl text-ivory sm:text-4xl">
              Costume Rentals
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Manage Fancy Dress and Bharatham collections, costume details,
              photographs, publishing and booking enquiries.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a className="button-outline" href="/fancy-dress" target="_blank">
              Fancy Dress <ExternalLink aria-hidden="true" size={14} />
            </a>
            <a
              className="button-outline"
              href="/bharatham-costumes"
              target="_blank"
            >
              Bharatham <ExternalLink aria-hidden="true" size={14} />
            </a>
          </div>
        </div>

        <div className="costume-admin__toolbar">
          <div aria-label="Filter costume collection" className="costume-admin__filters">
            {(["fancy_dress", "bharatham_costumes", "all"] as const).map(
              (value) => (
                <button
                  aria-pressed={filter === value}
                  className={filter === value ? "is-active" : ""}
                  key={value}
                  onClick={() => setFilter(value)}
                  type="button"
                >
                  {value === "all" ? "All collections" : collectionLabels[value]}
                </button>
              ),
            )}
          </div>
          <div aria-label="Costume admin sections" className="costume-admin__tabs">
            {(
              [
                ["categories", `Categories (${categories.length})`],
                ["costumes", `Costumes (${costumes.length})`],
                ["enquiries", `Bookings (${enquiries.length})`],
              ] as const
            ).map(([value, label]) => (
              <button
                aria-current={panel === value ? "page" : undefined}
                className={panel === value ? "is-active" : ""}
                key={value}
                onClick={() => setPanel(value)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <p
            className={`costume-admin__notice costume-admin__notice--${notice.kind}`}
            role={notice.kind === "error" ? "alert" : "status"}
          >
            {notice.message}
          </p>
        )}

        {panel === "categories" && (
          <section aria-label="Costume categories" className="costume-admin__panel">
            <div className="costume-admin__panel-heading">
              <div>
                <h2>Manage Categories</h2>
                <p>
                  Categories can be reordered and published independently.
                  Unassigned legacy categories remain hidden until assigned.
                </p>
              </div>
              <button
                className="button-gold"
                onClick={() =>
                  setCategories((current) => [
                    makeCategoryDraft(newCollectionType),
                    ...current,
                  ])
                }
                type="button"
              >
                <Plus aria-hidden="true" size={16} />
                Add Category
              </button>
            </div>
            {filteredCategories.length ? (
              <div className="costume-admin__stack">
                {filteredCategories.map((category) => {
                  const linkedCount = costumes.filter(
                    (costume) => costume.category_id === category.id,
                  ).length;
                  const key = `category:${category.clientKey}`;
                  const folder =
                    category.collection_type === "fancy_dress"
                      ? "fancyDress"
                      : category.collection_type === "bharatham_costumes"
                        ? "bharatham"
                        : null;
                  return (
                    <article
                      className="costume-admin__card"
                      key={category.clientKey}
                    >
                      <div className="costume-admin__card-heading">
                        <div>
                          <h3>{category.name || "New category"}</h3>
                          <p>
                            {category.slug || "URL slug generated when created"}
                            {category.collection_type
                              ? ` · ${collectionLabels[category.collection_type]}`
                              : " · Needs collection assignment"}
                          </p>
                        </div>
                        <label className="costume-admin__toggle">
                          <input
                            checked={category.is_active}
                            onChange={(event) =>
                              updateCategory(category.clientKey, {
                                is_active: event.currentTarget.checked,
                              })
                            }
                            type="checkbox"
                          />
                          <span>Published</span>
                        </label>
                      </div>
                      <div className="costume-admin__form-grid">
                        <TextInput
                          label="Category name"
                          maxLength={120}
                          onChange={(name) =>
                            updateCategory(category.clientKey, { name })
                          }
                          required
                          value={category.name}
                        />
                        <label className="costume-admin__field">
                          <span>Collection</span>
                          <select
                            onChange={(event) =>
                              updateCategory(category.clientKey, {
                                collection_type: event.currentTarget
                                  .value as CostumeCollectionType,
                              })
                            }
                            required
                            value={category.collection_type ?? ""}
                          >
                            <option disabled value="">
                              Assign a collection
                            </option>
                            <option value="fancy_dress">Fancy Dress</option>
                            <option value="bharatham_costumes">
                              Bharatham Costumes
                            </option>
                          </select>
                        </label>
                        <TextInput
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
                        <TextArea
                          label="Description"
                          maxLength={2500}
                          onChange={(description) =>
                            updateCategory(category.clientKey, { description })
                          }
                          value={category.description ?? ""}
                        />
                      </div>
                      <div className="costume-admin__image-field">
                        {folder ? (
                          <ImageUploader
                            aspectRatio="4:3"
                            folder={folder}
                            label="Category image"
                            onChange={(image_url, cloudinary_public_id) =>
                              updateCategory(category.clientKey, {
                                image_url,
                                cloudinary_public_id,
                              })
                            }
                            placementKey="costume.category"
                            publicId={category.cloudinary_public_id}
                            value={category.image_url}
                          />
                        ) : (
                          <p className="costume-admin__helper">
                            Assign this category to Fancy Dress or Bharatham
                            before uploading its image.
                          </p>
                        )}
                        {category.image_url && (
                          <button
                            className="costume-admin__remove-image"
                            onClick={() =>
                              updateCategory(category.clientKey, {
                                image_url: null,
                                cloudinary_public_id: null,
                              })
                            }
                            type="button"
                          >
                            Remove image on save
                          </button>
                        )}
                      </div>
                      <div className="costume-admin__actions">
                        <span className="costume-admin__helper">
                          {linkedCount} linked costume{linkedCount === 1 ? "" : "s"}
                        </span>
                        <button
                          className="costume-admin__delete"
                          disabled={
                              saving !== null || linkedCount > 0
                          }
                          onClick={() => void deleteCategory(category)}
                          type="button"
                        >
                          <Trash2 aria-hidden="true" size={15} />
                          {saving === `delete:${key}`
                            ? "Deleting…"
                            : "Delete"}
                        </button>
                        <button
                          className="button-gold"
                          disabled={
                            saving !== null ||
                            !category.name.trim() ||
                            !category.collection_type
                          }
                          onClick={() => void saveCategory(category)}
                          type="button"
                        >
                          <Save aria-hidden="true" size={15} />
                          {saving === key ? "Saving…" : "Save category"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="costume-admin__empty">
                <p>No categories in this collection yet.</p>
                <button
                  className="button-gold"
                  onClick={() =>
                    setCategories((current) => [
                      makeCategoryDraft(newCollectionType),
                      ...current,
                    ])
                  }
                  type="button"
                >
                  <Plus aria-hidden="true" size={16} />
                  Create the first category
                </button>
              </div>
            )}
          </section>
        )}

        {panel === "costumes" && (
          <section aria-label="Costume inventory" className="costume-admin__panel">
            <div className="costume-admin__panel-heading">
              <div>
                <h2>Manage Costumes</h2>
                <p>
                  Add as many costumes as needed. Draft items stay off the public
                  collection until published.
                </p>
              </div>
              <button
                className="button-gold"
                disabled={!availableCategories.length}
                onClick={() => {
                  const category = availableCategories[0];
                  if (!category) return;
                  const costume = makeCostumeDraft(category.id ?? "");
                  setCostumes((current) => [costume, ...current]);
                }}
                type="button"
              >
                <Plus aria-hidden="true" size={16} />
                Add Costume
              </button>
            </div>
            {!availableCategories.length && (
              <div className="costume-admin__empty">
                <p>
                  Create and assign a category to this collection before adding
                  costumes.
                </p>
                <button
                  className="button-outline"
                  onClick={() => setPanel("categories")}
                  type="button"
                >
                  Manage categories
                </button>
              </div>
            )}
            {filteredCostumes.map((costume) => {
              const key = `costume:${costume.clientKey}`;
              const linkedCategory = categories.find(
                (category) => category.id === costume.category_id,
              );
              const folder =
                linkedCategory?.collection_type === "fancy_dress"
                  ? "fancyDress"
                  : linkedCategory?.collection_type === "bharatham_costumes"
                    ? "bharatham"
                    : null;
              const images = costume.id
                ? imagesByCostume[costume.id] ?? []
                : [];
              return (
                <article className="costume-admin__card" key={costume.clientKey}>
                  <div className="costume-admin__card-heading">
                    <div>
                      <h3>{costume.name || "New costume"}</h3>
                      <p>
                        {costume.slug || "Add a unique URL slug"} ·{" "}
                        {linkedCategory?.name ?? "Choose a category"}
                      </p>
                    </div>
                    <div className="costume-admin__status-chips">
                      <span>
                        {costume.is_published ? "Published" : "Draft"}
                      </span>
                      <span>{availabilityOptions.find(
                        (option) =>
                          option.value === costume.availability_status,
                      )?.label}</span>
                    </div>
                  </div>
                  <div className="costume-admin__form-grid">
                    <TextInput
                      label="Costume name"
                      maxLength={160}
                      onChange={(name) => {
                        const nextPatch: Partial<CostumeDraft> = { name };
                        if (!costume.id && !costume.slug) {
                          nextPatch.slug = toSlug(name);
                        }
                        updateCostume(costume.clientKey, nextPatch);
                      }}
                      required
                      value={costume.name}
                    />
                    <div className="costume-admin__slug-row">
                      <TextInput
                        label="Unique URL slug"
                        maxLength={120}
                        onChange={(slug) =>
                          updateCostume(costume.clientKey, { slug: toSlug(slug) })
                        }
                        required
                        value={costume.slug}
                      />
                      <button
                        aria-label="Generate slug from costume name"
                        className="costume-admin__small-action"
                        onClick={() =>
                          updateCostume(costume.clientKey, {
                            slug: toSlug(costume.name),
                          })
                        }
                        type="button"
                      >
                        Generate
                      </button>
                    </div>
                    <label className="costume-admin__field">
                      <span>Category</span>
                      <select
                        onChange={(event) =>
                          updateCostume(costume.clientKey, {
                            category_id: event.currentTarget.value,
                          })
                        }
                        required
                        value={costume.category_id}
                      >
                        <option disabled value="">
                          Choose category
                        </option>
                        {availableCategories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <TextInput
                      label="Suitable age range"
                      maxLength={120}
                      onChange={(age_group) =>
                        updateCostume(costume.clientKey, { age_group })
                      }
                      value={costume.age_group ?? ""}
                    />
                    <TextInput
                      label="Gender suitability"
                      maxLength={80}
                      onChange={(gender) =>
                        updateCostume(costume.clientKey, { gender })
                      }
                      value={costume.gender ?? ""}
                    />
                    <label className="costume-admin__field">
                      <span>Availability</span>
                      <select
                        onChange={(event) =>
                          updateCostume(costume.clientKey, {
                            availability_status: event.currentTarget
                              .value as CostumeAvailability,
                          })
                        }
                        value={costume.availability_status}
                      >
                        {availabilityOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <TextInput
                      label="Display order"
                      max={10000}
                      min={0}
                      onChange={(value) =>
                        updateCostume(costume.clientKey, {
                          sort_order: Number(value),
                        })
                      }
                      type="number"
                      value={String(costume.sort_order)}
                    />
                    <TextArea
                      label="Description"
                      maxLength={5000}
                      onChange={(description) =>
                        updateCostume(costume.clientKey, { description })
                      }
                      value={costume.description ?? ""}
                    />
                    <div className="costume-admin__toggles">
                      <label className="costume-admin__toggle">
                        <input
                          checked={costume.is_published}
                          onChange={(event) =>
                            updateCostume(costume.clientKey, {
                              is_published: event.currentTarget.checked,
                            })
                          }
                          type="checkbox"
                        />
                        <span>Published on collection page</span>
                      </label>
                      <label className="costume-admin__toggle">
                        <input
                          checked={costume.is_featured}
                          onChange={(event) =>
                            updateCostume(costume.clientKey, {
                              is_featured: event.currentTarget.checked,
                            })
                          }
                          type="checkbox"
                        />
                        <span>Featured costume</span>
                      </label>
                    </div>
                    <div className="costume-admin__custom-fields">
                      <div className="costume-admin__subheading">
                        <div>
                          <h4>Custom costume details</h4>
                          <p>
                            Add included items, accessories or any other detail.
                          </p>
                        </div>
                        <button
                          className="costume-admin__small-action"
                          onClick={() =>
                            updateCostume(costume.clientKey, {
                              custom_fields: [
                                ...costume.custom_fields,
                                {
                                  id: crypto.randomUUID(),
                                  label: "",
                                  value: "",
                                  sort_order: costume.custom_fields.length * 10,
                                },
                              ],
                            })
                          }
                          type="button"
                        >
                          <Plus aria-hidden="true" size={14} />
                          Add field
                        </button>
                      </div>
                      {costume.custom_fields.length ? (
                        <div className="costume-admin__custom-list">
                          {costume.custom_fields.map((field, index) => (
                            <div className="costume-admin__custom-row" key={field.id}>
                              <TextInput
                                label={`Field ${index + 1} label`}
                                maxLength={100}
                                onChange={(label) =>
                                  updateCostume(costume.clientKey, {
                                    custom_fields: costume.custom_fields.map(
                                      (item) =>
                                        item.id === field.id
                                          ? { ...item, label }
                                          : item,
                                    ),
                                  })
                                }
                                required
                                value={field.label}
                              />
                              <TextArea
                                label="Detail"
                                maxLength={3000}
                                onChange={(value) =>
                                  updateCostume(costume.clientKey, {
                                    custom_fields: costume.custom_fields.map(
                                      (item) =>
                                        item.id === field.id
                                          ? { ...item, value }
                                          : item,
                                    ),
                                  })
                                }
                                value={field.value}
                              />
                              <div className="costume-admin__custom-actions">
                                <button
                                  aria-label={`Move ${field.label || "field"} up`}
                                  disabled={index === 0}
                                  onClick={() => {
                                    const next = [...costume.custom_fields];
                                    [next[index - 1], next[index]] = [
                                      next[index],
                                      next[index - 1],
                                    ];
                                    updateCostume(costume.clientKey, {
                                      custom_fields: next,
                                    });
                                  }}
                                  type="button"
                                >
                                  <ArrowUp aria-hidden="true" size={15} />
                                </button>
                                <button
                                  aria-label={`Move ${field.label || "field"} down`}
                                  disabled={
                                    index === costume.custom_fields.length - 1
                                  }
                                  onClick={() => {
                                    const next = [...costume.custom_fields];
                                    [next[index], next[index + 1]] = [
                                      next[index + 1],
                                      next[index],
                                    ];
                                    updateCostume(costume.clientKey, {
                                      custom_fields: next,
                                    });
                                  }}
                                  type="button"
                                >
                                  <ArrowDown aria-hidden="true" size={15} />
                                </button>
                                <button
                                  aria-label={`Remove ${field.label || "field"}`}
                                  onClick={() =>
                                    updateCostume(costume.clientKey, {
                                      custom_fields: costume.custom_fields.filter(
                                        (item) => item.id !== field.id,
                                      ),
                                    })
                                  }
                                  type="button"
                                >
                                  <Trash2 aria-hidden="true" size={15} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="costume-admin__helper">
                          No custom details added. The costume page will show the
                          standard age, suitability and availability fields.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="costume-admin__image-field">
                    {folder ? (
                      <ImageUploader
                        aspectRatio="3:4"
                        folder={folder}
                        label="Costume cover image"
                        onChange={(cover_image_url, cloudinary_public_id) =>
                          updateCostume(costume.clientKey, {
                            cover_image_url,
                            cloudinary_public_id,
                          })
                        }
                        placementKey="costume.cover"
                        publicId={costume.cloudinary_public_id}
                        value={costume.cover_image_url}
                      />
                    ) : (
                      <p className="costume-admin__helper">
                        Choose a category assigned to Fancy Dress or Bharatham to
                        upload a cover image.
                      </p>
                    )}
                    {costume.cover_image_url && (
                      <button
                        className="costume-admin__remove-image"
                        onClick={() =>
                          updateCostume(costume.clientKey, {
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

                  {costume.id && folder && (
                    <div className="costume-admin__gallery">
                      <div className="costume-admin__subheading">
                        <div>
                          <h4>Costume photo gallery</h4>
                          <p>
                            Upload multiple images; set a primary image and
                            reorder the gallery.
                          </p>
                        </div>
                        <span>{images.length} photos</span>
                      </div>
                      <div className="costume-admin__gallery-grid">
                        {images
                          .slice()
                          .sort((a, b) => a.sort_order - b.sort_order)
                          .map((image, index, list) => (
                            <article
                              className="costume-admin__gallery-card"
                              key={image.id}
                            >
                              <ImageUploader
                                aspectRatio="3:4"
                                folder={folder}
                                label={`Gallery photograph ${index + 1}`}
                                onChange={(image_url, cloudinary_public_id) =>
                                  void saveGalleryImage(costume.id as string, image, {
                                    image_url,
                                    cloudinary_public_id,
                                  })
                                }
                                placementKey="costume.gallery"
                                publicId={image.cloudinary_public_id}
                                value={image.image_url}
                              />
                              <TextInput
                                label="Alt text"
                                maxLength={200}
                                onChange={(alt_text) =>
                                  updateImage(costume.id as string, image.id, {
                                    alt_text,
                                  })
                                }
                                value={image.alt_text ?? ""}
                              />
                              <div className="costume-admin__gallery-controls">
                                <button
                                  aria-label="Move photograph up"
                                  disabled={index === 0}
                                  onClick={() =>
                                    void saveGalleryImage(
                                      costume.id as string,
                                      image,
                                      { sort_order: Math.max(0, image.sort_order - 10) },
                                    )
                                  }
                                  type="button"
                                >
                                  <ArrowUp aria-hidden="true" size={14} />
                                </button>
                                <button
                                  aria-label="Move photograph down"
                                  disabled={index === list.length - 1}
                                  onClick={() =>
                                    void saveGalleryImage(
                                      costume.id as string,
                                      image,
                                      { sort_order: image.sort_order + 10 },
                                    )
                                  }
                                  type="button"
                                >
                                  <ArrowDown aria-hidden="true" size={14} />
                                </button>
                                <label>
                                  <input
                                    checked={image.is_primary}
                                    onChange={() =>
                                      void saveGalleryImage(
                                        costume.id as string,
                                        image,
                                        { is_primary: true },
                                      )
                                    }
                                    type="radio"
                                    name={`primary-${costume.id}`}
                                  />
                                  Primary
                                </label>
                                <button
                                  className="costume-admin__delete"
                                  disabled={saving !== null}
                                  onClick={() =>
                                    void deleteGalleryImage(
                                      costume.id as string,
                                      image,
                                    )
                                  }
                                  type="button"
                                >
                                  <Trash2 aria-hidden="true" size={14} />
                                  Delete
                                </button>
                              </div>
                            </article>
                          ))}
                        <div className="costume-admin__gallery-add">
                          <ImageUploader
                            aspectRatio="3:4"
                            folder={folder}
                            label="Add gallery photograph"
                            onChange={(image_url, cloudinary_public_id) =>
                              void addGalleryImage(
                                costume,
                                image_url,
                                cloudinary_public_id,
                              )
                            }
                            placementKey="costume.gallery"
                            publicId={null}
                            value={null}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {!costume.id && (
                    <p className="costume-admin__helper">
                      Save the costume first to add its photo gallery.
                    </p>
                  )}

                  <div className="costume-admin__actions">
                    {costume.id && costume.is_published && (
                      <Link
                        className="costume-admin__small-action"
                        href={`${linkedCategory?.collection_type === "bharatham_costumes" ? "/bharatham-costumes" : "/fancy-dress"}/${encodeURIComponent(costume.slug)}`}
                        target="_blank"
                      >
                        Preview page <ExternalLink aria-hidden="true" size={14} />
                      </Link>
                    )}
                    {costume.id && !costume.is_published && (
                      <span className="costume-admin__helper">
                        Publish this costume to preview its public page.
                      </span>
                    )}
                    <button
                      className="costume-admin__delete"
                      disabled={
                        saving !== null ||
                        (costume.id
                          ? (imagesByCostume[costume.id] ?? []).length > 0 ||
                            linkedEnquiryCostumeIds.has(costume.id)
                          : false)
                      }
                      onClick={() => void deleteCostume(costume)}
                      title={
                        costume.id && linkedEnquiryCostumeIds.has(costume.id)
                          ? "Keep costumes with booking history."
                          : undefined
                      }
                      type="button"
                    >
                      <Trash2 aria-hidden="true" size={15} />
                      Delete costume
                    </button>
                    <button
                      className="button-gold"
                      disabled={
                        saving !== null ||
                        !costume.name.trim() ||
                        !costume.slug.trim() ||
                        !costume.category_id
                      }
                      onClick={() => void saveCostume(costume)}
                      type="button"
                    >
                      <Save aria-hidden="true" size={15} />
                      {saving === key
                        ? "Saving…"
                        : costume.is_published
                          ? "Save & publish"
                          : "Save draft"}
                    </button>
                  </div>
                </article>
              );
            })}
            {filteredCostumes.length === 0 && availableCategories.length > 0 && (
              <div className="costume-admin__empty">
                <p>No costumes in this collection yet.</p>
                <button
                  className="button-gold"
                  onClick={() => {
                    const category = availableCategories[0];
                    if (!category) return;
                    setCostumes((current) => [
                      makeCostumeDraft(category.id ?? ""),
                      ...current,
                    ]);
                  }}
                  type="button"
                >
                  <Plus aria-hidden="true" size={16} />
                  Add the first costume
                </button>
              </div>
            )}
          </section>
        )}

        {panel === "enquiries" && (
          <section aria-label="Costume booking enquiries" className="costume-admin__panel">
            <div className="costume-admin__panel-heading">
              <div>
                <h2>Booking Enquiries</h2>
                <p>
                  Review saved WhatsApp booking enquiries and track follow-up
                  status. Dates are inclusive calendar days.
                </p>
              </div>
              <span className="costume-admin__count">
                {enquiries.length} booking{enquiries.length === 1 ? "" : "s"}
              </span>
            </div>
            {enquiries.length ? (
              <div className="costume-admin__enquiries">
                {enquiries.map((enquiry) => (
                  <article className="costume-admin__enquiry" key={enquiry.id}>
                    <div className="costume-admin__enquiry-heading">
                      <div>
                        <h3>{enquiry.customer_name}</h3>
                        <p>
                          {enquiry.costume_name ?? "Costume"} ·{" "}
                          {enquiry.category_name ?? "Unassigned category"}
                        </p>
                      </div>
                      <span>
                        {enquiry.created_at
                          ? new Date(enquiry.created_at).toLocaleString()
                          : "Date unavailable"}
                      </span>
                    </div>
                    <dl>
                      <div>
                        <dt>Age / gender</dt>
                        <dd>
                          {enquiry.age ?? "—"} / {enquiry.gender ?? "—"}
                        </dd>
                      </div>
                      <div>
                        <dt>Phone</dt>
                        <dd>{enquiry.phone_number}</dd>
                      </div>
                      <div>
                        <dt>Rental dates</dt>
                        <dd>
                          {enquiry.rental_start_date ?? "—"} –{" "}
                          {enquiry.rental_end_date ?? "—"}
                        </dd>
                      </div>
                    </dl>
                    <label className="costume-admin__field">
                      <span>Booking status</span>
                      <select
                        onChange={(event) =>
                          setEnquiries((current) =>
                            current.map((item) =>
                              item.id === enquiry.id
                                ? {
                                    ...item,
                                    status: event.currentTarget
                                      .value as CostumeEnquiry["status"],
                                  }
                                : item,
                            ),
                          )
                        }
                        value={enquiry.status ?? "new"}
                      >
                        {enquiryStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                    </label>
                    <TextArea
                      label="Admin notes"
                      maxLength={2000}
                      onChange={(admin_notes) =>
                        setEnquiries((current) =>
                          current.map((item) =>
                            item.id === enquiry.id
                              ? { ...item, admin_notes }
                              : item,
                          ),
                        )
                      }
                      value={enquiry.admin_notes ?? ""}
                    />
                    <div className="costume-admin__actions">
                      <button
                        className="costume-admin__delete"
                        disabled={saving !== null}
                        onClick={() => void deleteEnquiry(enquiry)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={15} />
                        Delete enquiry
                      </button>
                      <button
                        className="button-gold"
                        disabled={saving !== null}
                        onClick={() => void saveEnquiry(enquiry)}
                        type="button"
                      >
                        <Save aria-hidden="true" size={15} />
                        {saving === `enquiry:${enquiry.id}`
                          ? "Saving…"
                          : "Save enquiry"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="costume-admin__empty">
                <p>No costume booking enquiries have been received.</p>
              </div>
            )}
          </section>
        )}

        <p className="costume-admin__footnote">
          Category and costume changes are saved to Supabase immediately.
          Gallery uploads use the configured Cloudinary collection folder.
        </p>
      </div>
    </main>
  );
}
