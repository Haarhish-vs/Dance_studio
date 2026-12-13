"use client";

import NextImage from "next/image";
import {
  ImagePlus,
  LoaderCircle,
  Monitor,
  RotateCcw,
  Smartphone,
  Tablet,
  Upload,
  X,
} from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { z } from "zod";
import type { CloudinaryFolderKey } from "@/config/cloudinary-folders";
import {
  createDefaultImageAdjustment,
  IMAGE_ASPECT_RATIOS,
  imageAdjustmentSchema,
  type ImageAdjustment,
  type ImageAdjustmentPlacement,
  type ImageAspectRatio,
} from "@/lib/images/adjustment-types";
import { uploadImage } from "@/lib/cloudinary/browser-upload";

type ImageUploaderProps = {
  label: string;
  folder: CloudinaryFolderKey;
  placementKey: ImageAdjustmentPlacement;
  aspectRatio: ImageAspectRatio;
  multiple?: boolean;
  value: string | null;
  publicId: string | null;
  onChange?: (imageUrl: string, cloudinaryPublicId: string) => void;
  onMultipleChange?: (images: UploadedImage[]) => void;
};

type Device = "desktop" | "tablet" | "mobile";
type EditingAsset = {
  imageUrl: string;
  publicId: string;
  isNew: boolean;
};
type UploadedImage = {
  imageUrl: string;
  publicId: string;
};
type UploadBatch = {
  assets: EditingAsset[];
  index: number;
  completed: UploadedImage[];
};
type DragOrigin = {
  pointerId: number;
  clientX: number;
  clientY: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

const readResponseSchema = z
  .object({
    ok: z.literal(true),
    asset: z
      .object({
        original_url: z.string().url(),
        adjustments: imageAdjustmentSchema,
      })
      .nullable(),
  })
  .strict();

const successResponseSchema = z
  .object({ ok: z.literal(true) })
  .passthrough();

const errorResponseSchema = z
  .object({ error: z.string().optional() })
  .passthrough();

const ratioLabels: Record<ImageAspectRatio, string> = {
  original: "Original image",
  "21:9": "21:9 · wide banner",
  "16:9": "16:9 · landscape",
  "3:2": "3:2 · photograph",
  "4:3": "4:3 · card",
  "1:1": "1:1 · square",
  "3:4": "3:4 · portrait",
  "4:5": "4:5 · portrait",
  "9:16": "9:16 · vertical",
};

const devices: Array<{
  key: Device;
  label: string;
  Icon: typeof Monitor;
}> = [
  { key: "desktop", label: "Desktop", Icon: Monitor },
  { key: "tablet", label: "Tablet", Icon: Tablet },
  { key: "mobile", label: "Mobile", Icon: Smartphone },
];

async function postAdjustmentRequest(
  payload: Record<string, unknown>,
): Promise<unknown> {
  const response = await fetch("/api/admin/image-adjustments", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  let input: unknown;
  try {
    input = await response.json();
  } catch {
    throw new Error("The image adjustment service returned invalid data.");
  }

  if (!response.ok) {
    const parsedError = errorResponseSchema.safeParse(input);
    throw new Error(
      parsedError.success && parsedError.data.error
        ? parsedError.data.error
        : `Image adjustment request failed (HTTP ${response.status}).`,
    );
  }

  return input;
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function cssAspectRatio(
  aspectRatio: ImageAspectRatio,
  intrinsicAspectRatio: number | null,
) {
  if (aspectRatio === "original") {
    return intrinsicAspectRatio ? String(intrinsicAspectRatio) : "4 / 3";
  }
  return aspectRatio.replace(":", " / ");
}

function getIntrinsicAspectRatio(imageUrl: string) {
  return new Promise<number>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      if (image.naturalWidth === 0 || image.naturalHeight === 0) {
        reject(new Error("The selected image has invalid dimensions."));
        return;
      }
      resolve(image.naturalWidth / image.naturalHeight);
    };
    image.onerror = () => reject(new Error("Unable to load the image preview."));
    image.src = imageUrl;
  });
}

export default function ImageUploader({
  label,
  folder,
  placementKey,
  aspectRatio,
  multiple = false,
  value,
  publicId,
  onChange,
  onMultipleChange,
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [loadingAdjustment, setLoadingAdjustment] = useState(false);
  const [savingAdjustment, setSavingAdjustment] = useState(false);
  const [adjustmentLoadFailed, setAdjustmentLoadFailed] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<EditingAsset | null>(null);
  const [uploadBatch, setUploadBatch] = useState<UploadBatch | null>(null);
  const [draft, setDraft] = useState<ImageAdjustment>(
    createDefaultImageAdjustment(aspectRatio),
  );
  const [activeDevice, setActiveDevice] = useState<Device>("desktop");
  const [intrinsicAspectRatio, setIntrinsicAspectRatio] = useState<number | null>(
    null,
  );
  const dragOrigin = useRef<DragOrigin | null>(null);

  useEffect(() => {
    if (!editing) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !savingAdjustment) {
        void cancelEditing();
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [editing, savingAdjustment]);

  async function handleUpload(file: File | undefined) {
    if (!file) return;

    setError("");
    setUploading(true);
    try {
      const uploaded = await uploadImage(file, folder);
      await openEditor({
        imageUrl: uploaded.secureUrl,
        publicId: uploaded.publicId,
        isNew: true,
      });
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Image upload failed.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleMultipleUpload(files: FileList | null) {
    if (!files || files.length === 0 || !onMultipleChange) return;

    setError("");
    setUploading(true);
    const assets: EditingAsset[] = [];
    try {
      for (const file of Array.from(files)) {
        const uploaded = await uploadImage(file, folder);
        assets.push({
          imageUrl: uploaded.secureUrl,
          publicId: uploaded.publicId,
          isNew: true,
        });
      }

      setUploadBatch({ assets, index: 0, completed: [] });
      await openEditor(assets[0]);
    } catch (uploadError) {
      const cleanupResults = await Promise.allSettled(
        assets.map(async (asset) => {
          const result = await postAdjustmentRequest({
            action: "cancel",
            folder,
            cloudinary_public_id: asset.publicId,
            placement_key: placementKey,
          });
          if (!successResponseSchema.safeParse(result).success) {
            throw new Error("An uploaded image could not be discarded.");
          }
        }),
      );
      const cleanupFailed = cleanupResults.some(
        (result) => result.status === "rejected",
      );
      setError(
        cleanupFailed
          ? "Some uploaded images could not be discarded. Please retry or contact support."
          : uploadError instanceof Error
            ? uploadError.message
            : "Image upload failed.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function openEditor(asset: EditingAsset) {
    setError("");
    setAdjustmentLoadFailed(false);
    setEditing(asset);
    setLoadingAdjustment(true);
    setDraft(createDefaultImageAdjustment(aspectRatio));
    setIntrinsicAspectRatio(null);

    const basePayload = {
      folder,
      cloudinary_public_id: asset.publicId,
      placement_key: placementKey,
    };

    try {
      const [input, nativeRatio] = await Promise.all([
        postAdjustmentRequest({ action: "read", ...basePayload }),
        getIntrinsicAspectRatio(asset.imageUrl),
      ]);
      const parsed = readResponseSchema.safeParse(input);
      if (!parsed.success) {
        throw new Error("The saved image adjustment has an invalid format.");
      }

      setIntrinsicAspectRatio(nativeRatio);
      setEditing((current) =>
        current
          ? {
              ...current,
              imageUrl: parsed.data.asset?.original_url ?? asset.imageUrl,
            }
          : current,
      );
      setDraft(
        parsed.data.asset?.adjustments ??
          createDefaultImageAdjustment(aspectRatio),
      );
    } catch (readError) {
      setAdjustmentLoadFailed(true);
      setError(
        readError instanceof Error
          ? readError.message
          : "Unable to load image adjustments.",
      );
    } finally {
      setLoadingAdjustment(false);
    }
  }

  async function cancelEditing() {
    if (!editing || savingAdjustment) return;

    if (uploadBatch) {
      setSavingAdjustment(true);
      setError("");
      try {
        await Promise.all(
          uploadBatch.assets.map(async (asset) => {
            const input = await postAdjustmentRequest({
              action: "cancel",
              folder,
              cloudinary_public_id: asset.publicId,
              placement_key: placementKey,
            });
            if (!successResponseSchema.safeParse(input).success) {
              throw new Error("An uploaded image could not be discarded.");
            }
          }),
        );
      } catch (cancelError) {
        setError(
          cancelError instanceof Error
            ? cancelError.message
            : "Unable to discard the uploaded image.",
        );
        setSavingAdjustment(false);
        return;
      }
      setUploadBatch(null);
      setSavingAdjustment(false);
    } else if (editing.isNew) {
      setSavingAdjustment(true);
      setError("");
      try {
        const input = await postAdjustmentRequest({
          action: "cancel",
          folder,
          cloudinary_public_id: editing.publicId,
          placement_key: placementKey,
        });
        if (!successResponseSchema.safeParse(input).success) {
          throw new Error("The uploaded image could not be discarded.");
        }
      } catch (cancelError) {
        setError(
          cancelError instanceof Error
            ? cancelError.message
            : "Unable to discard the uploaded image.",
        );
        setSavingAdjustment(false);
        return;
      }
      setSavingAdjustment(false);
    }

    setEditing(null);
    setError("");
  }

  async function saveAdjustment() {
    if (!editing || loadingAdjustment || adjustmentLoadFailed) return;

    setSavingAdjustment(true);
    setError("");
    try {
      const input = await postAdjustmentRequest({
        action: "save",
        folder,
        cloudinary_public_id: editing.publicId,
        placement_key: placementKey,
        original_url: editing.imageUrl,
        adjustments: draft,
      });
      if (!successResponseSchema.safeParse(input).success) {
        throw new Error("The image adjustment could not be saved.");
      }

      const savedImage = {
        imageUrl: editing.imageUrl,
        publicId: editing.publicId,
      };
      if (uploadBatch) {
        const completed = [...uploadBatch.completed, savedImage];
        const nextIndex = uploadBatch.index + 1;
        const nextAsset = uploadBatch.assets[nextIndex];
        if (nextAsset) {
          setUploadBatch({
            ...uploadBatch,
            index: nextIndex,
            completed,
          });
          setEditing(null);
          await openEditor(nextAsset);
        } else {
          if (!onMultipleChange) {
            throw new Error("The image batch could not be saved.");
          }
          onMultipleChange(completed);
          setUploadBatch(null);
          setEditing(null);
        }
      } else {
        if (!onChange) throw new Error("The image could not be selected.");
        onChange(savedImage.imageUrl, savedImage.publicId);
        setEditing(null);
      }
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save image adjustments.",
      );
    } finally {
      setSavingAdjustment(false);
    }
  }

  function updatePosition(
    device: Device,
    values: Partial<ImageAdjustment[Device]>,
  ) {
    setDraft((current) => ({
      ...current,
      [device]: { ...current[device], ...values },
    }));
  }

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (loadingAdjustment || savingAdjustment || !editing) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const bounds = event.currentTarget.getBoundingClientRect();
    const position = draft[activeDevice];
    dragOrigin.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      x: position.x,
      y: position.y,
      width: bounds.width,
      height: bounds.height,
    };
  }

  function moveDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const origin = dragOrigin.current;
    if (!origin || origin.pointerId !== event.pointerId) return;

    updatePosition(activeDevice, {
      x: clamp(
        origin.x -
          ((event.clientX - origin.clientX) / Math.max(origin.width, 1)) * 100,
        0,
        100,
      ),
      y: clamp(
        origin.y -
          ((event.clientY - origin.clientY) / Math.max(origin.height, 1)) * 100,
        0,
        100,
      ),
    });
  }

  function stopDrag() {
    dragOrigin.current = null;
  }

  const activePosition = draft[activeDevice];
  const previewStyle = {
    aspectRatio: cssAspectRatio(draft.aspectRatio, intrinsicAspectRatio),
  };
  const previewImageStyle = {
    objectFit: draft.fit === "fit" ? "contain" : "cover",
    objectPosition: `${activePosition.x}% ${activePosition.y}%`,
    transform: `scale(${activePosition.zoom})`,
    transformOrigin: `${activePosition.x}% ${activePosition.y}%`,
  } as const;

  return (
    <div className="image-uploader">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-ivory">{label}</span>
        {publicId && (
          <span className="max-w-40 truncate text-xs text-muted">
            {publicId}
          </span>
        )}
      </div>
      {value ? (
        <NextImage
          alt={`${label} preview`}
          className="h-36 w-full rounded-lg border border-border object-cover"
          height={800}
          src={value}
          sizes="(max-width: 640px) 100vw, 320px"
          unoptimized={value.startsWith("blob:") || value.startsWith("data:")}
          width={1200}
        />
      ) : (
        <div className="image-adjustment-empty">
          <ImagePlus aria-hidden="true" size={30} strokeWidth={1.3} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <label className="image-adjustment-action">
          {uploading ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
          ) : (
            <Upload aria-hidden="true" size={16} />
          )}
          {uploading
            ? "Uploading…"
            : multiple
              ? "Upload photographs"
              : value
                ? "Replace image"
                : "Upload image"}
          <input
            accept="image/*"
            className="sr-only"
            disabled={uploading || savingAdjustment}
            onChange={(event) => {
              if (multiple) {
                void handleMultipleUpload(event.currentTarget.files);
              } else {
                void handleUpload(event.currentTarget.files?.[0]);
              }
              event.currentTarget.value = "";
            }}
            multiple={multiple}
            type="file"
          />
        </label>
        {value && publicId && (
          <button
            className="image-adjustment-action"
            disabled={uploading || savingAdjustment}
            onClick={() =>
              void openEditor({ imageUrl: value, publicId, isNew: false })
            }
            type="button"
          >
            Adjust image
          </button>
        )}
      </div>
      {error && !editing && (
        <p className="image-adjustment-error" role="alert">
          {error}
        </p>
      )}

      {editing && (
        <div
          aria-labelledby="image-adjustment-title"
          aria-modal="true"
          className="image-adjustment-modal"
          role="dialog"
        >
          <section className="image-adjustment-dialog">
            <header className="image-adjustment-dialog__header">
              <div>
                <h2 id="image-adjustment-title">Image adjustment</h2>
                <p>{label} · Original image remains unchanged</p>
              </div>
              <button
                aria-label="Close image adjustment"
                className="image-adjustment-dialog__close"
                disabled={savingAdjustment}
                onClick={() => void cancelEditing()}
                type="button"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </header>

            {loadingAdjustment ? (
              <div className="image-adjustment-empty" role="status">
                <LoaderCircle aria-hidden="true" className="animate-spin" />
                <span>Loading saved adjustment…</span>
              </div>
            ) : (
              <>
                <div
                  aria-label={`${devices.find((device) => device.key === activeDevice)?.label} image preview. Drag to reposition.`}
                  className={`image-adjustment-preview image-adjustment-preview--${activeDevice}`}
                  onLostPointerCapture={stopDrag}
                  onPointerDown={startDrag}
                  onPointerMove={moveDrag}
                  onPointerUp={stopDrag}
                  style={previewStyle}
                >
                  <NextImage
                    alt={`${label} crop preview`}
                    draggable={false}
                    height={900}
                    src={editing.imageUrl}
                    sizes="100vw"
                    style={previewImageStyle}
                    width={1600}
                  />
                </div>
                <div className="image-adjustment-preview__meta">
                  <span>Drag image to reposition</span>
                  <span>{ratioLabels[draft.aspectRatio]}</span>
                </div>

                <div className="image-adjustment-controls">
                  <label className="image-adjustment-control">
                    Aspect ratio
                    <select
                      onChange={(event) => {
                        const selectedRatio = event.currentTarget
                          .value as ImageAspectRatio;
                        setDraft((current) => ({
                          ...current,
                          aspectRatio: selectedRatio,
                        }));
                      }}
                      value={draft.aspectRatio}
                    >
                      {IMAGE_ASPECT_RATIOS.map((ratio) => (
                        <option key={ratio} value={ratio}>
                          {ratioLabels[ratio]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="image-adjustment-control">
                    Display mode
                    <div className="image-adjustment-fit">
                      <button
                        aria-pressed={draft.fit === "fit"}
                        onClick={() =>
                          setDraft((current) => ({ ...current, fit: "fit" }))
                        }
                        type="button"
                      >
                        Fit
                      </button>
                      <button
                        aria-pressed={draft.fit === "fill"}
                        onClick={() =>
                          setDraft((current) => ({ ...current, fit: "fill" }))
                        }
                        type="button"
                      >
                        Fill
                      </button>
                    </div>
                  </div>

                  <label className="image-adjustment-control image-adjustment-control--wide">
                    Zoom · {activePosition.zoom.toFixed(2)}×
                    <input
                      max="3"
                      min="1"
                      onChange={(event) =>
                        updatePosition(activeDevice, {
                          zoom: Number(event.currentTarget.value),
                        })
                      }
                      step="0.01"
                      type="range"
                      value={activePosition.zoom}
                    />
                  </label>
                  <label className="image-adjustment-control">
                    Horizontal position · {Math.round(activePosition.x)}%
                    <input
                      max="100"
                      min="0"
                      onChange={(event) =>
                        updatePosition(activeDevice, {
                          x: Number(event.currentTarget.value),
                        })
                      }
                      type="range"
                      value={activePosition.x}
                    />
                  </label>
                  <label className="image-adjustment-control">
                    Vertical position · {Math.round(activePosition.y)}%
                    <input
                      max="100"
                      min="0"
                      onChange={(event) =>
                        updatePosition(activeDevice, {
                          y: Number(event.currentTarget.value),
                        })
                      }
                      type="range"
                      value={activePosition.y}
                    />
                  </label>
                </div>
                <p className="image-adjustment-help">
                  Position settings are saved separately for desktop, tablet and
                  mobile. Preview the image at each size before saving.
                </p>

                <div
                  aria-label="Responsive image preview"
                  className="image-adjustment-devices"
                >
                  {devices.map(({ key, label: deviceLabel, Icon }) => (
                    <button
                      aria-pressed={activeDevice === key}
                      className="image-adjustment-device"
                      key={key}
                      onClick={() => setActiveDevice(key)}
                      type="button"
                    >
                      <Icon aria-hidden="true" size={17} />
                      {deviceLabel}
                    </button>
                  ))}
                </div>
              </>
            )}

            {error && (
              <p className="image-adjustment-error" role="alert">
                {error}
              </p>
            )}
            <footer className="image-adjustment-dialog__footer">
              <button
                disabled={
                  savingAdjustment || loadingAdjustment || adjustmentLoadFailed
                }
                onClick={() =>
                  setDraft(createDefaultImageAdjustment(aspectRatio))
                }
                type="button"
              >
                <RotateCcw aria-hidden="true" size={16} />
                Reset
              </button>
              <button
                disabled={savingAdjustment}
                onClick={() => void cancelEditing()}
                type="button"
              >
                Cancel
              </button>
              <button
                className="image-adjustment-save"
                disabled={
                  savingAdjustment || loadingAdjustment || adjustmentLoadFailed
                }
                onClick={() => void saveAdjustment()}
                type="button"
              >
                {savingAdjustment ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="animate-spin"
                    size={16}
                  />
                ) : null}
                {savingAdjustment ? "Saving…" : "Save adjustment"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
