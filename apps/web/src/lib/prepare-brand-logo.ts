export const BRAND_LOGO_MAX_WIDTH = 480;
export const BRAND_LOGO_MAX_HEIGHT = 120;
export const MAX_BRAND_LOGO_SOURCE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_BRAND_LOGO_TYPES = "image/png,image/jpeg,image/webp";

const SUPPORTED_OUTPUT_TYPES = ["image/webp", "image/png"] as const;

export function fitBrandLogoSize(width: number, height: number) {
  const scale = Math.min(
    1,
    BRAND_LOGO_MAX_WIDTH / width,
    BRAND_LOGO_MAX_HEIGHT / height,
  );
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

async function decodeImage(file: File) {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file, { imageOrientation: "from-image" });
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("The image could not be read."));
      image.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, type, 0.9);
  });
}

async function blobToBase64(blob: Blob) {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index] as number);
  }
  return btoa(binary);
}

export async function prepareBrandLogo(file: File) {
  if (!ACCEPTED_BRAND_LOGO_TYPES.split(",").includes(file.type)) {
    throw new Error("Choose a PNG, JPEG, or WebP image.");
  }
  if (file.size > MAX_BRAND_LOGO_SOURCE_BYTES) {
    throw new Error("Choose an image smaller than 10MB.");
  }

  const source = await decodeImage(file);
  const width = "width" in source ? source.width : 0;
  const height = "height" in source ? source.height : 0;
  if (!width || !height) {
    throw new Error("The image could not be read.");
  }

  const fitted = fitBrandLogoSize(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = fitted.width;
  canvas.height = fitted.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The image could not be processed.");
  context.imageSmoothingQuality = "high";
  context.drawImage(
    source as CanvasImageSource,
    0,
    0,
    fitted.width,
    fitted.height,
  );
  if ("close" in source) source.close();

  const blob =
    (await toBlob(canvas, "image/webp")) ?? (await toBlob(canvas, "image/png"));
  if (
    !blob ||
    !(SUPPORTED_OUTPUT_TYPES as readonly string[]).includes(blob.type)
  ) {
    throw new Error("The image could not be processed.");
  }

  return { contentType: blob.type, data: await blobToBase64(blob) };
}
