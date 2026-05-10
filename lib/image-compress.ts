// Client-side image compression — runs in the browser, never imported
// from server code. Resizes the longest edge to `maxDim` and re-encodes
// as JPEG at the given quality. We do this so a user uploading a 12MP
// photo from their phone doesn't hit our server with a 6 MB file when
// 200 KB would do — bandwidth, disk, and latency all scale with this.

export type CompressOptions = {
  maxDim?: number; // longest-edge cap in pixels
  quality?: number; // 0..1
  mime?: "image/jpeg" | "image/webp";
};

export async function compressImage(
  file: File,
  opts: CompressOptions = {},
): Promise<File> {
  const maxDim = opts.maxDim ?? 1600;
  const quality = opts.quality ?? 0.85;
  const outMime = opts.mime ?? "image/jpeg";

  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    let { width, height } = img;

    // Already small enough and already JPEG? Skip the round-trip.
    if (
      width <= maxDim &&
      height <= maxDim &&
      file.type === outMime &&
      file.size <= 600 * 1024
    ) {
      return file;
    }

    if (width > maxDim || height > maxDim) {
      const scale = maxDim / Math.max(width, height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob(resolve, outMime, quality),
    );
    if (!blob) return file;

    // If compression made the file *larger* (rare, but happens with already
    // tiny PNGs), keep the original.
    if (blob.size >= file.size && file.type === outMime) return file;

    const ext = outMime === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${baseName}.${ext}`, { type: outMime });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = src;
  });
}
