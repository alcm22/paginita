"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FiltroFeed } from "@/features/publicaciones/consultar-publicaciones";

const INTERVALO_MS = 25000;

export function AvisoNuevasPublicaciones({
  filtro,
  busqueda,
  desdeInicial,
}: {
  filtro: FiltroFeed;
  busqueda: string;
  desdeInicial: string;
}) {
  const router = useRouter();
  const [nuevas, setNuevas] = useState(0);

  useEffect(() => {
    let activo = true;

    async function comprobar() {
      if (document.visibilityState !== "visible") return;

      try {
        const sp = new URLSearchParams({
          filtro,
          desde: desdeInicial,
        });
        if (busqueda) {
          sp.set("q", busqueda);
        }

        const res = await fetch(`/api/publicaciones/nuevas?${sp.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;

        const datos = (await res.json()) as { total?: number };
        if (activo && typeof datos.total === "number") {
          setNuevas(datos.total);
        }
      } catch {
        // Ignoramos errores puntuales de red
      }
    }

    function alCambiarVisibilidad() {
      if (document.visibilityState === "visible") {
        void comprobar();
      }
    }

    const intervalo = setInterval(() => {
      void comprobar();
    }, INTERVALO_MS);

    document.addEventListener("visibilitychange", alCambiarVisibilidad);

    return () => {
      activo = false;
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, [filtro, busqueda, desdeInicial]);

  if (nuevas <= 0) {
    return null;
  }

  function verNuevas() {
    setNuevas(0);
    router.refresh();
    document.getElementById("titulo-muro")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  return (
    <div className="sticky top-3 z-20 flex justify-center">
      <button
        type="button"
        onClick={verNuevas}
        className="px-4 py-2 rounded-full border border-[var(--accent)] bg-[#172b20]/95 text-[var(--accent-strong)] text-xs font-bold shadow-[var(--shadow-card)] backdrop-blur-md hover:bg-[#1f392a] transition-colors cursor-pointer"
      >
        ↑{" "}
        {nuevas === 1
          ? "1 publicación nueva"
          : `${nuevas} publicaciones nuevas`}{" "}
        · Ver
      </button>
    </div>
  );
}