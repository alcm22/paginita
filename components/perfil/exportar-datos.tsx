"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/toast";

export function ExportarDatos() {
  const { mostrarToast } = useToast();
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function descargarDatos() {
    if (descargando) return;
    setDescargando(true);
    setError(null);

    try {
      const res = await fetch("/api/usuarios/exportar", {
        cache: "no-store",
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "No se pudieron exportar tus datos.");
      }

      const disposicion = res.headers.get("Content-Disposition") ?? "";
      const matchNombre = /filename="([^"]+)"/.exec(disposicion);
      const nombreArchivo = matchNombre?.[1] ?? "paginita-datos.json";

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      URL.revokeObjectURL(url);

      mostrarToast("Datos exportados en JSON", "exito");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error inesperado al exportar.";
      setError(msg);
      mostrarToast(msg, "error");
    } finally {
      setDescargando(false);
    }
  }

  return (
    <section className="pg-card p-6 mt-6">
      <h2 className="text-lg font-bold m-0 mb-1">Tus datos en Paginita</h2>
      <p className="text-sm text-[var(--muted)] m-0 mb-4">
        Descarga una copia en formato JSON con tu perfil, publicaciones,
        comentarios, amistades, guardados y conversaciones.
      </p>

      {error && <div className="pg-alerta-error mb-3">{error}</div>}

      <button
        type="button"
        disabled={descargando}
        onClick={() => void descargarDatos()}
        className="pg-btn-secundario"
      >
        {descargando ? "Preparando archivo..." : "Descargar mis datos (JSON)"}
      </button>
    </section>
  );
}