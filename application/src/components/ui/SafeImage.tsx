"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

type SafeImageProps = Omit<ImageProps, "onError"> & {
  /** Element to render once the image fails or while it isn't there yet. Default: null (parent's bg shows through). */
  fallback?: React.ReactNode;
};

/**
 * next/image wrapper that silently disappears if the file 404s.
 * Product/look assets are downloaded by scripts/download-*.mjs and may not be
 * present in dev — the parent typically renders `bg-secondary` so a missing
 * image just leaves the cream rectangle.
 */
export default function SafeImage({ fallback = null, alt, ...rest }: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return <Image alt={alt} onError={() => setFailed(true)} {...rest} />;
}
