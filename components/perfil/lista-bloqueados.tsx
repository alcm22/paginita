"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast";

type UsuarioBloqueado = {
  id: string;
  blocked: {
    id: string;
    displayName: string;
    username: string;
    avatarUrl: string | null;
  };
};

export function ListaBloqueados({
  bloqueados,
}: {
  bloqueados: UsuarioBloqueado[];
}) {
  const router = useRouter();
  const { mostrarToast } = useToast();
  const [procesandoId, setProcesandoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function desbloquear(usuarioId: string) {
    setProcesandoId(usuarioId);
    setError(null);

    try {
      const res = await fetch("/api/usuarios/bloquear", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuarioId }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "No se pudo desbloquear.");
      }

      mostrarToast("Usuario desbloqueado", "info");
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error al desbloquear.";
      setError(msg);
      mostrarToast(msg, "error");
    } finally {
      setProcesandoId(null);
    }
  }

  return (
    <section className="pg-card p-6 mt-6">
      <h2 className="text-lg font-bold m-0 mb-1">Usuarios bloqueados</h2>
      <p className="text-sm text-[var(--muted)] m-0 mb-4">
        Las personas bloqueadas no pueden enviarte mensajes, solicitudes ni ver tus publicaciones.
      </p>

      {error && <div className="pg-alerta-error mb-3">{error}</div>}

      {bloqueados.length === 0 ? (
        <p className="text-sm text-[var(--muted)] m-0">
          No tienes ningún usuario bloqueado.
        </p>
      ) : (
        <ul className="list-none p-0 m-0 flex flex-col gap-3">
          {bloqueados.map((item) => (
            <li
              key={item.id}
              className="pg-card-suave p-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full overflow-hidden border border-[var(--border)] bg-[#314f3d] flex items-center justify-center font-bold text-sm text-[#eaffdb] flex-shrink-0">
                  {item.blocked.avatarUrl ? (
                    <Image
                      src={item.blocked.avatarUrl}
                      alt={item.blocked.displayName}
                      width={40}
                      height={40}
                      unoptimized
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    item.blocked.displayName.charAt(0).toUpperCase()
                  )}
                </div>

                <div className="min-w-0">
                  <strong className="block text-sm truncate">
                    {item.blocked.displayName}
                  </strong>
                  <span className="block text-xs text-[var(--muted)] truncate">
                    @{item.blocked.username}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={procesandoId === item.blocked.id}
                onClick={() => void desbloquear(item.blocked.id)}
                className="pg-btn-secundario text-xs flex-shrink-0"
              >
                {procesandoId === item.blocked.id ? "Quitando..." : "Desbloquear"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}