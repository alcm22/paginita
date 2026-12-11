"use client";

import { useEffect, useRef, useState } from "react";

export type OpcionMenu = {
  etiqueta: string;
  onClick: () => void;
  peligroso?: boolean;
  deshabilitado?: boolean;
};

export function MenuOpciones({
  opciones,
  etiquetaAria = "Más opciones",
}: {
  opciones: OpcionMenu[];
  etiquetaAria?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;

    function cerrarSiFuera(event: MouseEvent) {
      if (
        contenedorRef.current &&
        !contenedorRef.current.contains(event.target as Node)
      ) {
        setAbierto(false);
      }
    }

    function cerrarConEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAbierto(false);
      }
    }

    document.addEventListener("mousedown", cerrarSiFuera);
    window.addEventListener("keydown", cerrarConEscape);
    return () => {
      document.removeEventListener("mousedown", cerrarSiFuera);
      window.removeEventListener("keydown", cerrarConEscape);
    };
  }, [abierto]);

  return (
    <div ref={contenedorRef} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label={etiquetaAria}
        onClick={() => setAbierto((prev) => !prev)}
        className="w-8 h-8 rounded-lg border border-transparent flex items-center justify-center text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:border-[var(--border)] hover:text-[var(--text)] transition-colors cursor-pointer"
      >
        ···
      </button>

      {abierto && (
        <div
          role="menu"
          className="absolute right-0 mt-1 w-40 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl p-1 z-30 flex flex-col gap-0.5"
        >
          {opciones.map((opcion) => (
            <button
              key={opcion.etiqueta}
              type="button"
              role="menuitem"
              disabled={opcion.deshabilitado}
              onClick={() => {
                setAbierto(false);
                opcion.onClick();
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                opcion.peligroso
                  ? "text-[#f5b4b4] hover:bg-[#2f1a1a]"
                  : "text-[var(--text)] hover:bg-[var(--surface-hover)]"
              }`}
            >
              {opcion.etiqueta}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}