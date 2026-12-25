/**
 * Redraws a photo as a JPEG no longer than 2000 pixels on a side. Phones take far bigger
 * ones than reading needs, and redrawing also drops where the photo was taken.
 */
const MAX_SIDE = 2_000;
const QUALITY = 0.85;

export async function shrink(photo: Blob): Promise<Blob> {
  const url = URL.createObjectURL(photo);
  try {
    const image = new Image();
    image.src = url;
    // The browser turns the picture upright here, as the camera meant it.
    await image.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const paper = canvas.getContext("2d")!;
    // A see-through background would turn black in a JPEG.
    paper.fillStyle = "#fff";
    paper.fillRect(0, 0, canvas.width, canvas.height);
    paper.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No picture"))), "image/jpeg", QUALITY));
  } finally {
    URL.revokeObjectURL(url);
  }
}
