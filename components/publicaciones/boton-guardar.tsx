"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast";

export function BotonGuardar({
  publicacionId,
  guardadoInicial,
  refrescarAlCambiar = false,
}: {
  publicacionId: string;
  guardadoInicial: boolean;
  refrescarAlCambiar?: boolean;
}) {
  const router = useRouter();
  const { mostrarToast } = useToast();
  const [guardado, setGuardado] = useState(guardadoInicial);
  const [cargando, setCargando] = useState(false);

  async function alternarGuardado() {
    if (cargando) return;
    setCargando(true);

    try {
      const res = await fetch(`/api/publicaciones/${publicacionId}/guardar`, {
        method: "POST",
      });
      if (!res.ok) {
        mostrarToast("No se pudo actualizar guardados", "error");
        return;
      }
      const datos = (await res.json()) as { saved?: boolean };
      if (typeof datos.saved === "boolean") {
        setGuardado(datos.saved);
        mostrarToast(
          datos.saved ? "Publicación guardada" : "Quitada de guardados",
          datos.saved ? "exito" : "info",
        );
        if (refrescarAlCambiar) {
          router.refresh();
        }
      }
    } catch {
      mostrarToast("Error de conexión al guardar", "error");
    } finally {
      setCargando(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void alternarGuardado()}
      disabled={cargando}
      aria-pressed={guardado}
      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
        guardado
          ? "border-[var(--accent)] bg-[#1f392a] text-[var(--accent-strong)]"
          : "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--accent)]"
      }`}
    >
      {guardado ? "★ Guardado" : "☆ Guardar"}
    </button>
  );
}