const AVATAR_SIZE_PX = 256;
const MAX_INPUT_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

/**
 * Validate, center-crop, and resize a user-selected image file into a compact
 * square data URL suitable for persistent storage and instant rendering.
 */
export async function processAvatarFile(file: File): Promise<string> {
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new Error("Please select a PNG, JPEG, WebP, or GIF image.");
  }
  if (file.size > MAX_INPUT_FILE_BYTES) {
    throw new Error("Image file must be smaller than 10 MB.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not read image file."));
      image.src = objectUrl;
    });

    const side = Math.min(img.naturalWidth || AVATAR_SIZE_PX, img.naturalHeight || AVATAR_SIZE_PX);
    const sx = Math.max(0, ((img.naturalWidth || side) - side) / 2);
    const sy = Math.max(0, ((img.naturalHeight || side) - side) / 2);

    const canvas = document.createElement("canvas");
    canvas.width = AVATAR_SIZE_PX;
    canvas.height = AVATAR_SIZE_PX;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser image processing is unavailable.");
    }

    ctx.drawImage(
      img,
      sx,
      sy,
      side,
      side,
      0,
      0,
      AVATAR_SIZE_PX,
      AVATAR_SIZE_PX
    );

    const webp = canvas.toDataURL("image/webp", 0.86);
    if (webp.startsWith("data:image/webp")) {
      return webp;
    }
    return canvas.toDataURL("image/jpeg", 0.88);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
