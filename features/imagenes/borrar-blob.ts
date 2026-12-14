import { del } from "@vercel/blob";

export function esUrlVercelBlob(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

export async function borrarImagenBlob(
  url: string | null | undefined,
): Promise<boolean> {
  if (!esUrlVercelBlob(url)) {
    return false;
  }

  try {
    await del(url);
    return true;
  } catch (error) {
    console.error("Error al borrar imagen antigua en Vercel Blob:", error);
    return false;
  }
}