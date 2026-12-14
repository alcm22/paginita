import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { put } from "@vercel/blob";

import { authOptions } from "@/lib/auth";

const MAX_TAMANO_BYTES = 4 * 1024 * 1024; // 4 MB

const EXTENSIONES_PERMITIDAS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const CARPETAS_PERMITIDAS = new Set(["avatares", "publicaciones", "mensajes"]);

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión para subir imágenes." },
      { status: 401 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "La petición no contiene un formulario válido." },
      { status: 400 },
    );
  }

  const archivo = formData.get("archivo");
  if (!archivo || typeof archivo === "string") {
    return NextResponse.json(
      { error: "Debes seleccionar una imagen para subir." },
      { status: 400 },
    );
  }

  const extension = EXTENSIONES_PERMITIDAS[archivo.type];
  if (!extension) {
    return NextResponse.json(
      { error: "Formato no permitido. Usa JPG, PNG, WebP o GIF." },
      { status: 400 },
    );
  }

  if (archivo.size === 0 || archivo.size > MAX_TAMANO_BYTES) {
    return NextResponse.json(
      { error: "La imagen debe pesar menos de 4 MB." },
      { status: 400 },
    );
  }

  const carpetaRaw = formData.get("carpeta");
  const carpeta =
    typeof carpetaRaw === "string" && CARPETAS_PERMITIDAS.has(carpetaRaw)
      ? carpetaRaw
      : "publicaciones";

  const nombreArchivo = `${carpeta}/${session.user.id}-${Date.now()}.${extension}`;

  try {
    const blob = await put(nombreArchivo, archivo, {
      access: "public",
      addRandomSuffix: true,
    });

    return NextResponse.json({ url: blob.url }, { status: 201 });
  } catch (error) {
    console.error("Error al subir imagen a Vercel Blob:", error);
    return NextResponse.json(
      { error: "No se ha podido subir la imagen." },
      { status: 500 },
    );
  }
}