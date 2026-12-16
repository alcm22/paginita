"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const INTERVALO_MS = 25000;

export function ContadorNotificaciones({ inicial }: { inicial: number }) {
  const [total, setTotal] = useState(inicial);
  const pathname = usePathname();

  useEffect(() => {
    let activo = true;

    async function actualizar() {
      try {
        const res = await fetch("/api/notificaciones/no-leidas", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { totalNoLeidos?: number };
        if (activo && typeof data.totalNoLeidos === "number") {
          setTotal(data.totalNoLeidos);
        }
      } catch {
        // Ignoramos errores puntuales de red
      }
    }

    function manejarEvento() {
      void actualizar();
    }

    function alCambiarVisibilidad() {
      if (document.visibilityState === "visible") {
        void actualizar();
      }
    }

    window.addEventListener("paginita:notificaciones-actualizadas", manejarEvento);
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    void actualizar();

    const intervalo = setInterval(() => {
      if (document.visibilityState === "visible") {
        void actualizar();
      }
    }, INTERVALO_MS);

    return () => {
      activo = false;
      clearInterval(intervalo);
      window.removeEventListener(
        "paginita:notificaciones-actualizadas",
        manejarEvento,
      );
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, [pathname]);

  if (total <= 0) {
    return null;
  }

  return (
    <span
      aria-label={`${total} notificaciones sin leer`}
      className="ml-auto inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[var(--accent)] text-[#0e1c14] text-xs font-bold"
    >
      {total > 99 ? "99+" : total}
    </span>
  );
}