"use client";

import { useState } from "react";
import Image from "next/image";
import { VisorImagen } from "@/components/ui/visor-imagen";

export type FotoPerfilItem = {
  id: string;
  imageUrl: string;
  content: string;
  createdAt: string;
};

export function GaleriaPerfil({ fotos }: { fotos: FotoPerfilItem[] }) {
  const [fotoActiva, setFotoActiva] = useState<FotoPerfilItem | null>(null);

  if (fotos.length === 0) {
    return (
      <div className="pg-vacio">
        <p>Este usuario todavía no ha subido ninguna foto.</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {fotos.map((foto) => (
          <button
            key={foto.id}
            type="button"
            onClick={() => setFotoActiva(foto)}
            aria-label={
              foto.content
                ? `Ver foto: ${foto.content.slice(0, 60)}`
                : "Ver foto de publicación"
            }
            className="aspect-square relative rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] cursor-zoom-in group p-0"
          >
            <Image
              src={foto.imageUrl}
              alt={foto.content || "Foto de publicación"}
              fill
              unoptimized
              sizes="(max-width: 640px) 50vw, 240px"
              className="object-cover group-hover:scale-105 transition-transform duration-200"
            />
          </button>
        ))}
      </div>

      <VisorImagen
        url={fotoActiva?.imageUrl ?? null}
        alt={fotoActiva?.content || "Foto del perfil"}
        enlaceHref={fotoActiva ? `/publicaciones/${fotoActiva.id}` : undefined}
        enlaceTexto="Ver publicación"
        alCerrar={() => setFotoActiva(null)}
      />
    </>
  );
}