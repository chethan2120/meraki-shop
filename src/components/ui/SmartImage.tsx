"use client";

import Image from "next/image";
import { useContext, useState } from "react";
import clsx from "clsx";
import { imageExists } from "@/lib/images";
import { LoadAhead } from "../motion/loadAhead";

// Kept here too for the components that already import them from this file.
export { imageExists, imageRatio } from "@/lib/images";

/**
 * A photo that develops softly over a quiet ground of its own colour (`tone`).
 * The fade is pure CSS, so a photo shows even if the page's scripts are slow or fail.
 * When the file does not exist yet, the ground stays, with the gold mark at its centre.
 */
export function SmartImage({
  src, alt, sizes = "(max-width: 768px) 100vw, 50vw", priority, loading, className, imgClassName, fallback, tone, quality,
}: {
  src: string; alt: string; sizes?: string; priority?: boolean; className?: string; imgClassName?: string;
  fallback?: React.ReactNode; tone?: string; quality?: number;
  /** "eager" for a photo that is about to be shown but is still covered: a covered photo never counts as on screen, so it would not load. */
  loading?: "eager" | "lazy";
}) {
  const exists = imageExists(src);
  const [failed, setFailed] = useState(false);
  const ahead = useContext(LoadAhead);
  const showImg = exists && !failed;

  return (
    <div className={clsx("relative overflow-hidden", className)} style={{ backgroundColor: tone ?? "var(--color-champagne)" }}>
      {!showImg && (
        <div className="absolute inset-0 grid place-items-center">
          {fallback ?? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/brand/logo.webp" alt="" aria-hidden className="w-[38%] max-w-[180px] opacity-25" />
          )}
          <span className="sr-only">{alt}</span>
        </div>
      )}
      {showImg && (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          loading={priority ? undefined : loading ?? (ahead ? "eager" : undefined)}
          quality={quality}
          onError={() => setFailed(true)}
          className={clsx("img-develop", priority && "img-first", "object-cover transition-[transform,filter] duration-[1400ms] ease-[var(--ease-lux)]", imgClassName)}
        />
      )}
    </div>
  );
}
