"use client";

import Image from "next/image";
import { useState } from "react";

export default function PosterImage({ src, alt, width, height, sizes }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      {!loaded && <span className="poster-image-skeleton" aria-hidden="true" />}
      <Image
        className={loaded ? "poster-image-loaded" : "poster-image-loading"}
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        unoptimized
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
    </>
  );
}
