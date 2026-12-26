const MAX_SIDE = 1600;

/**
 * Shrinks a photo and re-saves it as a JPEG in the browser. Redrawing it also
 * drops hidden details such as the GPS location where it was taken, so if this
 * fails the photo must be refused, never uploaded as it is.
 */
export async function preparePhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas isn't available");
    // JPEG has no transparency. Without this, see-through areas turn black.
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob) throw new Error("Couldn't save the photo");
    return blob;
  } finally {
    bitmap.close();
  }
}
