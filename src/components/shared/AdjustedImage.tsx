import Image, { type ImageProps } from "next/image";
import type { CSSProperties } from "react";
import type { ImageAdjustment } from "@/lib/images/adjustment-types";

type AdjustmentStyle = CSSProperties & {
  "--sa-image-fit"?: "contain" | "cover";
  "--sa-image-desktop-position"?: string;
  "--sa-image-tablet-position"?: string;
  "--sa-image-mobile-position"?: string;
  "--sa-image-desktop-zoom"?: number;
  "--sa-image-tablet-zoom"?: number;
  "--sa-image-mobile-zoom"?: number;
};

type AdjustedImageProps = Omit<
  ImageProps,
  "alt" | "height" | "sizes" | "src" | "style" | "width"
> & {
  alt: string;
  adjustments?: ImageAdjustment | null;
  height?: number;
  sizes?: string;
  src: string;
  style?: CSSProperties;
  width?: number;
};

function aspectRatioCss(aspectRatio: ImageAdjustment["aspectRatio"]) {
  return aspectRatio === "original"
    ? undefined
    : aspectRatio.replace(":", " / ");
}

export default function AdjustedImage({
  adjustments,
  className,
  height = 900,
  sizes = "(max-width: 640px) 100vw, (max-width: 1200px) 50vw, 33vw",
  width = 1200,
  style,
  ...imageProps
}: AdjustedImageProps) {
  if (!adjustments) {
    return (
      <Image
        {...imageProps}
        className={className}
        height={height}
        sizes={sizes}
        style={style}
        width={width}
      />
    );
  }

  const aspectRatio = aspectRatioCss(adjustments.aspectRatio);
  const adjustmentStyle: AdjustmentStyle = {
    ...style,
    aspectRatio,
    "--sa-image-fit": adjustments.fit === "fit" ? "contain" : "cover",
    "--sa-image-desktop-position": `${adjustments.desktop.x}% ${adjustments.desktop.y}%`,
    "--sa-image-tablet-position": `${adjustments.tablet.x}% ${adjustments.tablet.y}%`,
    "--sa-image-mobile-position": `${adjustments.mobile.x}% ${adjustments.mobile.y}%`,
    "--sa-image-desktop-zoom": adjustments.desktop.zoom,
    "--sa-image-tablet-zoom": adjustments.tablet.zoom,
    "--sa-image-mobile-zoom": adjustments.mobile.zoom,
  };

  return (
    <Image
      {...imageProps}
      className={["sa-image-adjusted", className].filter(Boolean).join(" ")}
      height={height}
      sizes={sizes}
      style={adjustmentStyle}
      width={width}
    />
  );
}
