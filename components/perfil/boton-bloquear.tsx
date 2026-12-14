"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ModalConfirmacion } from "@/components/ui/modal-confirmacion";

export function BotonBloquear({
  usuarioDestinoId,
  nombreUsuario,
  bloqueadoInicial = false,
}: {
  usuarioDestinoId: string;
  nombreUsuario: string;
  bloqueadoInicial?: boolean;
}) {
  const router = useRouter();
  const [confirmar, setConfirmar] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function bloquear() {
    setCargando(true);
    setError(null);

    try {
      const res = await fetch("/api/usuarios/bloquear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuarioId: usuarioDestinoId }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "No se pudo bloquear al usuario.");
      }

      setConfirmar(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al bloquear.");
      setConfirmar(false);
    } finally {
      setCargando(false);
    }
  }

  async function desbloquear() {
    setCargando(true);
    setError(null);

    try {
      const res = await fetch("/api/usuarios/bloquear", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuarioId: usuarioDestinoId }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "No se pudo desbloquear al usuario.");
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al desbloquear.");
    } finally {
      setCargando(false);
    }
  }

  if (bloqueadoInicial) {
    return (
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          disabled={cargando}
          onClick={() => void desbloquear()}
          className="pg-btn-secundario text-xs"
        >
          {cargando ? "Desbloqueando..." : "Desbloquear usuario"}
        </button>
        {error && <p className="text-xs text-[#f5b4b4] m-0">{error}</p>}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        disabled={cargando}
        onClick={() => setConfirmar(true)}
        className="pg-btn-peligro text-xs"
      >
        Bloquear
      </button>

      {error && <p className="text-xs text-[#f5b4b4] m-0">{error}</p>}

      <ModalConfirmacion
        abierto={confirmar}
        titulo={`Bloquear a ${nombreUsuario}`}
        descripcion="Ya no podrá enviarte mensajes, ver tus publicaciones ni enviarte solicitudes de amistad. Si erais amigos, se eliminará la amistad."
        textoConfirmar="Bloquear"
        cargando={cargando}
        onConfirmar={() => void bloquear()}
        onCancelar={() => setConfirmar(false)}
      />
    </>
  );
}