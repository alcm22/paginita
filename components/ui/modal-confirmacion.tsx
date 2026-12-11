"use client";

import { useEffect } from "react";

type ModalConfirmacionProps = {
  abierto: boolean;
  titulo: string;
  descripcion: string;
  textoConfirmar?: string;
  textoCancelar?: string;
  cargando?: boolean;
  peligroso?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
};

export function ModalConfirmacion({
  abierto,
  titulo,
  descripcion,
  textoConfirmar = "Confirmar",
  textoCancelar = "Cancelar",
  cargando = false,
  peligroso = true,
  onConfirmar,
  onCancelar,
}: ModalConfirmacionProps) {
  useEffect(() => {
    if (!abierto || cargando) return;

    function manejarTecla(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCancelar();
      }
    }

    window.addEventListener("keydown", manejarTecla);
    return () => window.removeEventListener("keydown", manejarTecla);
  }, [abierto, cargando, onCancelar]);

  if (!abierto) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-confirmacion-titulo"
      onClick={() => {
        if (!cargando) onCancelar();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pg-card max-w-md w-full p-5 flex flex-col gap-3"
      >
        <h3
          id="modal-confirmacion-titulo"
          className="text-base font-bold text-[var(--text)] m-0"
        >
          {titulo}
        </h3>

        <p className="text-sm text-[var(--muted)] m-0 leading-relaxed">
          {descripcion}
        </p>

        <div className="flex justify-end gap-2 mt-2">
          <button
            type="button"
            disabled={cargando}
            onClick={onCancelar}
            className="pg-btn-secundario"
          >
            {textoCancelar}
          </button>

          <button
            type="button"
            disabled={cargando}
            onClick={onConfirmar}
            className={peligroso ? "pg-btn-peligro" : "pg-btn"}
          >
            {cargando ? "Procesando..." : textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}