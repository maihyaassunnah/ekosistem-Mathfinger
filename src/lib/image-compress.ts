"use client";

export interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  mimeType?: "image/jpeg" | "image/webp" | "image/png";
  quality?: number;
  maxBytes?: number;
}

/**
 * Compresses and resizes a browser Image File into a compact Data URL
 * using an offscreen <canvas>. Ensures profile photos & signatures stay lightweight.
 */
export function compressImageFileToDataUrl(
  file: File,
  options: CompressImageOptions = {}
): Promise<string> {
  const {
    maxWidth = 360,
    maxHeight = 360,
    mimeType = "image/jpeg",
    quality = 0.82,
    maxBytes = 120 * 1024,
  } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = (ev) => {
      const rawDataUrl = ev.target?.result as string;
      if (!rawDataUrl) {
        reject(new Error("Data gambar kosong."));
        return;
      }

      if (file.type === "image/svg+xml") {
        resolve(rawDataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }

        if (mimeType === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, targetW, targetH);
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        if (mimeType === "image/png") {
          resolve(canvas.toDataURL("image/png"));
          return;
        }

        let currentQuality = quality;
        let output = canvas.toDataURL(mimeType, currentQuality);
        while (output.length * 0.75 > maxBytes && currentQuality > 0.4) {
          currentQuality = Math.max(0.4, currentQuality - 0.12);
          output = canvas.toDataURL(mimeType, currentQuality);
        }
        resolve(output);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an Image File before multipart FormData upload (/api/upload),
 * keeping SVG/GIF untouched and shrinking heavy photos into compact JPEG/PNG files.
 */
export async function compressImageFileForUpload(
  file: File,
  options: CompressImageOptions = {}
): Promise<File> {
  if (
    typeof window === "undefined" ||
    file.type === "image/svg+xml" ||
    file.type === "image/gif" ||
    file.size <= 150 * 1024
  ) {
    return file;
  }

  const targetMime: "image/jpeg" | "image/webp" | "image/png" =
    options.mimeType || (file.type === "image/png" ? "image/png" : "image/jpeg");

  const dataUrl = await compressImageFileToDataUrl(file, {
    maxWidth: options.maxWidth ?? 1280,
    maxHeight: options.maxHeight ?? 1280,
    mimeType: targetMime,
    quality: options.quality ?? 0.82,
    maxBytes: options.maxBytes ?? 350 * 1024,
  });

  if (!dataUrl.startsWith("data:")) return file;

  const res = await fetch(dataUrl);
  const blob = await res.blob();
  if (blob.size >= file.size) return file;

  const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
  const ext =
    targetMime === "image/png"
      ? ".png"
      : targetMime === "image/webp"
      ? ".webp"
      : ".jpg";

  return new File([blob], `${baseName}${ext}`, { type: targetMime });
}
