import type { AttachedFile } from "@/types/garage";

/**
 * Comprime una imagen en el navegador para evitar que el almacenamiento local
 * o los payloads de IA crezcan demasiado, o lee PDFs hasta 2 MB.
 */
export async function readFileAsAttached(file: File): Promise<AttachedFile> {
  const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const isImage = file.type.startsWith("image/");

  if (isImage) {
    const compressedUrl = await compressImageFile(file, 1400, 0.8);
    return {
      id,
      name: file.name,
      mimeType: "image/jpeg",
      url: compressedUrl,
      sizeBytes: Math.round((compressedUrl.length * 3) / 4),
      uploadedAt: new Date().toISOString(),
    };
  }

  if (file.size > 2.5 * 1024 * 1024) {
    throw new Error("El documento supera 2,5 MB. Comprímelo antes de adjuntarlo.");
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
    reader.readAsDataURL(file);
  });

  return {
    id,
    name: file.name,
    mimeType: file.type || "application/pdf",
    url: dataUrl,
    sizeBytes: file.size,
    uploadedAt: new Date().toISOString(),
  };
}

function compressImageFile(
  file: File,
  maxWidth: number,
  quality: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Error leyendo la imagen."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagen no válida."));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}
