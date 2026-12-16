"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/toast";

export function BotonCompartir({
  publicacionId,
}: {
  publicacionId: string;
}) {
  const [copiado, setCopiado] = useState(false);
  const { mostrarToast } = useToast();

  async function copiarEnlace() {
    const url = `${window.location.origin}/publicaciones/${publicacionId}`;

    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      mostrarToast("Enlace copiado al portapapeles", "exito");
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      window.prompt("Copia este enlace:", url);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copiarEnlace()}
      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
        copiado
          ? "border-[var(--accent)] bg-[#1f392a] text-[var(--accent-strong)]"
          : "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--accent)]"
      }`}
    >
      {copiado ? "✓ Enlace copiado" : "↗ Compartir"}
    </button>
  );
}