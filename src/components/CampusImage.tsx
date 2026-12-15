"use client";

import { useState } from "react";
import Image from "next/image";
import { Building2 } from "lucide-react";

interface CampusImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function CampusImage({ src, alt, className = "" }: CampusImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#0B192C] via-[#132743] to-[#1E3A5F] ${className}`}
      >
        <div className="absolute inset-0 opacity-15 [background-image:radial-gradient(#C59B27_1px,transparent_1px)] [background-size:18px_18px]" />
        <div className="relative flex flex-col items-center gap-2 px-4 text-center">
          <Building2 className="h-9 w-9 text-[#C59B27]" />
          <span className="text-xs font-medium tracking-wide text-[#FAF8F5]/85">
            {alt}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#0B192C] ${className}`}>
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        sizes="(max-width: 768px) 100vw, 50vw"
        onError={() => setFailed(true)}
        className="object-cover"
      />
    </div>
  );
}
