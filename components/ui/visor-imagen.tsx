"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

type VisorImagenProps = {
  url: string | null;
  alt?: string;
  enlaceHref?: string;
  enlaceTexto?: string;
  alCerrar: () => void;
};

export function VisorImagen({
  url,
  alt = "Imagen ampliada",
  enlaceHref,
  enlaceTexto = "Ver publicación",
  alCerrar,
}: VisorImagenProps) {
  useEffect(() => {
    if (!url) return;

    function manejarTecla(event: KeyboardEvent) {
      if (event.key === "Escape") {
        alCerrar();
      }
    }

    window.addEventListener("keydown", manejarTecla);
    return () => window.removeEventListener("keydown", manejarTecla);
  }, [url, alCerrar]);

  if (!url) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={alCerrar}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pg-card max-w-4xl w-full overflow-hidden flex flex-col"
      >
        <div className="p-3 sm:p-4 flex items-center justify-between gap-3 border-b border-[var(--border)]">
          <span className="text-sm font-semibold text-[var(--text)] truncate">
            {alt}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            {enlaceHref && (
              <Link href={enlaceHref} className="pg-btn text-xs">
                {enlaceTexto}
              </Link>
            )}
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="pg-btn-secundario text-xs"
            >
              Abrir original
            </a>
            <button
              type="button"
              onClick={alCerrar}
              className="pg-btn-secundario text-xs"
            >
              Cerrar
            </button>
          </div>
        </div>

        <div className="bg-[var(--background)] flex items-center justify-center max-h-[80vh] overflow-hidden">
          <Image
            src={url}
            alt={alt}
            width={1200}
            height={900}
            unoptimized
            className="w-full max-h-[80vh] object-contain"
          />
        </div>
      </div>
    </div>
  );
}