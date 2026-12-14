export async function comprimirImagen(
  archivo: File,
  maxLado = 1600,
): Promise<File> {
  if (archivo.type === "image/gif" || typeof window === "undefined") {
    return archivo;
  }

  const objectUrl = URL.createObjectURL(archivo);

  try {
    const imagen = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("No se pudo leer la imagen."));
      img.src = objectUrl;
    });

    const { width, height } = imagen;
    const escala = Math.min(1, maxLado / Math.max(width, height));
    const anchoFinal = Math.max(1, Math.round(width * escala));
    const altoFinal = Math.max(1, Math.round(height * escala));

    const canvas = document.createElement("canvas");
    canvas.width = anchoFinal;
    canvas.height = altoFinal;

    const ctx = canvas.getContext("2d");
    if (!ctx) return archivo;

    ctx.drawImage(imagen, 0, 0, anchoFinal, altoFinal);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((resultado) => resolve(resultado), "image/webp", 0.85);
    });

    if (!blob) return archivo;

    const nombreBase = archivo.name.replace(/\.[^.]+$/, "") || "imagen";
    const comprimido = new File([blob], `${nombreBase}.webp`, {
      type: "image/webp",
    });

    return comprimido.size < archivo.size ? comprimido : archivo;
  } catch {
    return archivo;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}