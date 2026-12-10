import type { CSSProperties, ImgHTMLAttributes } from "react";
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
  ImgHTMLAttributes<HTMLImageElement>,
  "style"
> & {
  adjustments?: ImageAdjustment | null;
  style?: CSSProperties;
};

function aspectRatioCss(aspectRatio: ImageAdjustment["aspectRatio"]) {
  return aspectRatio === "original"
    ? undefined
    : aspectRatio.replace(":", " / ");
}

export default function AdjustedImage({
  adjustments,
  className,
  style,
  ...imageProps
}: AdjustedImageProps) {
  if (!adjustments) {
    return <img {...imageProps} className={className} style={style} />;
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
    <img
      {...imageProps}
      className={["sa-image-adjusted", className].filter(Boolean).join(" ")}
      style={adjustmentStyle}
    />
  );
}
