"use client";

import { useState } from "react";
import { Building2 } from "lucide-react";

interface CampusImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function CampusImage({ src, alt, className = "" }: CampusImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#2C1810] via-[#3D2318] to-[#523022] ${className}`}
    >
      {/* Crisp architectural fallback always rendered cleanly behind/on failure */}
      <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(#D4A359_1px,transparent_1px)] [background-size:18px_18px]" />
      <div className="relative z-0 flex flex-col items-center gap-2 px-4 text-center">
        <Building2 className="h-9 w-9 text-[#D4A359]" />
        <span className="text-sm font-semibold tracking-wide text-[#FFFDF9]/90">
          {alt}
        </span>
      </div>

      {!failed && src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="absolute inset-0 z-10 h-full w-full object-cover"
        />
      )}
    </div>
  );
}
