"use client";

import type { CSSProperties } from "react";

type Props = {
  src: string;
  srcSet: string;
  sizes: string;
  alt: string;
  className?: string;
  /** Above-the-fold images load eagerly and get a high fetch priority. */
  priority?: boolean;
  style?: CSSProperties;
};

/**
 * Responsive image with pre-generated WebP + AVIF variants.
 *
 * The image optimiser is deliberately bypassed: the variants are generated ahead
 * of time from the original assets at a spread of widths, so the browser can pick
 * the exact file it needs. Nothing is re-encoded on order and nothing is upscaled.
 *
 * Above-the-fold images (priority) keep a single <img> so the browser's high
 * fetch priority + preload targets exactly one URL. Everything else is wrapped in
 * a <picture> that offers AVIF first, with the WebP srcset as the fallback.
 */
export default function SmoothImage({
  src,
  srcSet,
  sizes,
  alt,
  className = "",
  priority = false,
  style,
}: Props) {
  const img = (
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      className={className}
      style={style}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
      draggable={false}
    />
  );

  if (priority) return img;

  return (
    <picture className="contents">
      <source type="image/avif" srcSet={srcSet.replace(/\.webp/g, ".avif")} sizes={sizes} />
      {img}
    </picture>
  );
}
