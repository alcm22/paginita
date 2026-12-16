"use client";

import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { useToast } from "@/components/ui/toast";

export function EliminarCuenta() {
  const { mostrarToast } = useToast();
  const [abierto, setAbierto] = useState(false);
  const [contrasena, setContrasena] = useState("");
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!abierto || eliminando) return;

    function manejarTecla(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAbierto(false);
        setContrasena("");
        setError(null);
      }
    }

    window.addEventListener("keydown", manejarTecla);
    return () => window.removeEventListener("keydown", manejarTecla);
  }, [abierto, eliminando]);

  function cerrarModal() {
    if (eliminando) return;
    setAbierto(false);
    setContrasena("");
    setError(null);
  }

  async function confirmarEliminacion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!contrasena) {
      setError("Debes introducir tu contraseña actual.");
      return;
    }

    setEliminando(true);

    try {
      const res = await fetch("/api/usuarios/cuenta", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contrasena }),
      });

      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        throw new Error(data.error ?? "No se ha podido eliminar la cuenta.");
      }

      mostrarToast("Tu cuenta ha sido eliminada", "info");
      await signOut({ callbackUrl: "/acceso" });
    } catch (err) {
      const mensaje =
        err instanceof Error ? err.message : "Error inesperado al eliminar.";
      setError(mensaje);
      mostrarToast(mensaje, "error");
      setEliminando(false);
    }
  }

  return (
    <section className="pg-card p-6 mt-6 border-[#6b3535]/70">
      <h2 className="text-lg font-bold m-0 mb-1 text-[#f5b4b4]">
        Zona de peligro
      </h2>
      <p className="text-sm text-[var(--muted)] m-0 mb-4">
        Si eliminas tu cuenta se borrarán de forma permanente tu perfil,
        publicaciones, fotos, comentarios, amistades y conversaciones.
      </p>

      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="pg-btn-peligro"
      >
        Eliminar cuenta
      </button>

      {abierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-eliminar-cuenta-titulo"
          onClick={cerrarModal}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="pg-card max-w-md w-full p-5 flex flex-col gap-3"
          >
            <h3
              id="modal-eliminar-cuenta-titulo"
              className="text-base font-bold text-[#f5b4b4] m-0"
            >
              ¿Eliminar cuenta definitivamente?
            </h3>

            <p className="text-sm text-[var(--muted)] m-0 leading-relaxed">
              Esta acción no se puede deshacer. Introduce tu contraseña actual
              para confirmar el borrado completo de tu cuenta.
            </p>

            <form
              onSubmit={(e) => void confirmarEliminacion(e)}
              className="flex flex-col gap-3 mt-1"
            >
              <div>
                <label
                  htmlFor="eliminar-cuenta-contrasena"
                  className="block text-xs font-semibold text-[var(--muted)] mb-1.5"
                >
                  Contraseña actual
                </label>
                <input
                  id="eliminar-cuenta-contrasena"
                  type="password"
                  autoComplete="current-password"
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  disabled={eliminando}
                  placeholder="Tu contraseña actual"
                  className="pg-input w-full"
                  autoFocus
                />
              </div>

              {error && (
                <p role="alert" className="text-sm text-[#f5b4b4] m-0">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 mt-1">
                <button
                  type="button"
                  disabled={eliminando}
                  onClick={cerrarModal}
                  className="pg-btn-secundario"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={eliminando || !contrasena}
                  className="pg-btn-peligro"
                >
                  {eliminando ? "Eliminando..." : "Eliminar mi cuenta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}