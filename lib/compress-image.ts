export async function compressImage(file: File, maxSizeMB = 0.8): Promise<File> {
  const imageCompression = (await import("browser-image-compression")).default;
  return imageCompression(file, {
    maxSizeMB,
    maxWidthOrHeight: 1600,
    useWebWorker: true,
  });
}

export function fileToBlobUrl(blob: Blob): string {
  return URL.createObjectURL(blob);
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function base64ToBlob(base64: string, mimeType: string): Promise<Blob> {
  const res = await fetch(base64);
  return res.blob().then((b) => new Blob([b], { type: mimeType }));
}
