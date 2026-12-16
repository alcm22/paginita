"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/toast";

export function FormularioCambiarContrasena() {
  const { mostrarToast } = useToast();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [cargando, setCargando] = useState(false);
  const [exito, setExito] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function manejarEnvio(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setExito(false);

    if (nueva.length < 10) {
      setError("La nueva contraseña debe tener al menos 10 caracteres.");
      return;
    }

    if (nueva !== confirmacion) {
      setError("La nueva contraseña y su repetición no coinciden.");
      return;
    }

    setCargando(true);

    try {
      const res = await fetch("/api/usuarios/contrasena", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actual, nueva }),
      });

      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo cambiar la contraseña.");
      }

      setActual("");
      setNueva("");
      setConfirmacion("");
      setExito(true);
      mostrarToast("Contraseña actualizada", "exito");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error inesperado al guardar.",
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <section className="pg-card p-6 mt-6">
      <h2 className="text-lg font-bold m-0 mb-1">Cambiar contraseña</h2>
      <p className="text-sm text-[var(--muted)] m-0 mb-4">
        Usa una contraseña segura de al menos 10 caracteres.
      </p>

      <form onSubmit={manejarEnvio} className="flex flex-col gap-4 max-w-xl">
        {exito && (
          <div className="pg-alerta-ok">
            ✓ Contraseña actualizada correctamente.
          </div>
        )}

        {error && <div className="pg-alerta-error">{error}</div>}

        <div>
          <label
            htmlFor="contrasena-actual"
            className="block text-sm font-medium text-[var(--muted)] mb-1"
          >
            Contraseña actual
          </label>
          <input
            id="contrasena-actual"
            type="password"
            required
            autoComplete="current-password"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            className="pg-input"
          />
        </div>

        <div>
          <label
            htmlFor="contrasena-nueva"
            className="block text-sm font-medium text-[var(--muted)] mb-1"
          >
            Nueva contraseña
          </label>
          <input
            id="contrasena-nueva"
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            className="pg-input"
          />
        </div>

        <div>
          <label
            htmlFor="contrasena-confirmacion"
            className="block text-sm font-medium text-[var(--muted)] mb-1"
          >
            Repetir nueva contraseña
          </label>
          <input
            id="contrasena-confirmacion"
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            value={confirmacion}
            onChange={(e) => setConfirmacion(e.target.value)}
            className="pg-input"
          />
        </div>

        <div>
          <button
            type="submit"
            disabled={cargando || !actual || !nueva || !confirmacion}
            className="pg-btn"
          >
            {cargando ? "Actualizando..." : "Actualizar contraseña"}
          </button>
        </div>
      </form>
    </section>
  );
}