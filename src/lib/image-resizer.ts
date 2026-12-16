export interface OptimizedImageOutput {
  fileName: string;
  blob: Blob;
  previewUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
  specLabel: string;
}

/**
 * Resizes and compresses Passport Photos (3.5cm x 4.5cm, 10KB-200KB) and
 * Candidate Signatures (3.5cm x 1.5cm, 4KB-30KB) directly on HTML5 Canvas
 * for official NTA JEE Main & State DTE portal compliance.
 */
export async function optimizeImageForPortal(
  file: File,
  slot: "photo" | "signature"
): Promise<OptimizedImageOutput> {
  const isPhoto = slot === "photo";
  const targetWidth = 350;
  const targetHeight = isPhoto ? 450 : 150;
  const minBytes = isPhoto ? 10 * 1024 : 4 * 1024;
  const maxBytes = isPhoto ? 200 * 1024 : 30 * 1024;
  const specLabel = isPhoto
    ? "NTA/DTE Compliant (3.5cm × 4.5cm • 10KB–200KB)"
    : "NTA/DTE Compliant (3.5cm × 1.5cm • 4KB–30KB)";

  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = imgUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable");
    }

    // Crisp white studio/signature paper background
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetWidth, targetHeight);

    const imgRatio = img.width / Math.max(img.height, 1);
    const boxRatio = targetWidth / targetHeight;

    let drawW = targetWidth;
    let drawH = targetHeight;
    let dx = 0;
    let dy = 0;

    if (isPhoto) {
      // Cover-crop center for portrait photo
      if (imgRatio > boxRatio) {
        drawH = targetHeight;
        drawW = drawH * imgRatio;
        dx = (targetWidth - drawW) / 2;
      } else {
        drawW = targetWidth;
        drawH = drawW / imgRatio;
        dy = (targetHeight - drawH) / 2;
      }
    } else {
      // Contain-fit signature inside 3.5cm x 1.5cm frame without clipping edges
      const padding = 10;
      const availW = targetWidth - padding * 2;
      const availH = targetHeight - padding * 2;
      const scale = Math.min(availW / img.width, availH / img.height);
      drawW = img.width * scale;
      drawH = img.height * scale;
      dx = (targetWidth - drawW) / 2;
      dy = (targetHeight - drawH) / 2;
    }

    ctx.drawImage(img, dx, dy, drawW, drawH);

    const encodeAtQuality = (q: number) =>
      new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Blob encoding failed"))),
          "image/jpeg",
          q
        );
      });

    let quality = 0.88;
    let blob = await encodeAtQuality(quality);

    // Step down quality if file exceeds portal max KB limit
    while (blob.size > maxBytes && quality > 0.25) {
      quality = Number((quality - 0.1).toFixed(2));
      blob = await encodeAtQuality(quality);
    }

    // Step up to high quality if smaller than portal minimum KB floor
    if (blob.size < minBytes) {
      const highBlob = await encodeAtQuality(0.98);
      if (highBlob.size <= maxBytes) {
        blob = highBlob;
      }
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    const outName = `${baseName}_${slot}_exam_ready.jpg`;
    const previewUrl = URL.createObjectURL(blob);

    return {
      fileName: outName,
      blob,
      previewUrl,
      sizeBytes: blob.size,
      width: targetWidth,
      height: targetHeight,
      specLabel,
    };
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}
