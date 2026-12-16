"use client";

import { useRef, useState } from "react";
import { comprimirImagen } from "@/features/imagenes/comprimir-imagen";
import { useToast } from "@/components/ui/toast";

type SubirImagenProps = {
  carpeta: "avatares" | "publicaciones" | "mensajes";
  maxLado?: number;
  etiqueta?: string;
  deshabilitado?: boolean;
  alSubir: (url: string) => void;
};

export function SubirImagen({
  carpeta,
  maxLado = 1600,
  etiqueta = "Subir foto",
  deshabilitado = false,
  alSubir,
}: SubirImagenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { mostrarToast } = useToast();
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function manejarArchivo(event: React.ChangeEvent<HTMLInputElement>) {
    const archivo = event.target.files?.[0];
    event.target.value = "";

    if (!archivo) return;

    setSubiendo(true);
    setError(null);

    try {
      const optimizado = await comprimirImagen(archivo, maxLado);
      const formData = new FormData();
      formData.append("archivo", optimizado);
      formData.append("carpeta", carpeta);

      const res = await fetch("/api/subir", {
        method: "POST",
        body: formData,
      });

      const datos = (await res.json()) as { url?: string; error?: string };

      if (!res.ok || !datos.url) {
        throw new Error(datos.error ?? "No se pudo subir la imagen.");
      }

      alSubir(datos.url);
      mostrarToast("Imagen subida", "exito");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error al subir la foto.";
      setError(msg);
      mostrarToast(msg, "error");
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={(e) => void manejarArchivo(e)}
        className="sr-only"
      />

      <button
        type="button"
        disabled={deshabilitado || subiendo}
        onClick={() => inputRef.current?.click()}
        className="pg-btn-secundario self-start"
      >
        {subiendo ? "Subiendo imagen..." : etiqueta}
      </button>

      {error && (
        <p role="alert" className="text-xs text-[#f5b4b4] m-0">
          {error}
        </p>
      )}
    </div>
  );
}