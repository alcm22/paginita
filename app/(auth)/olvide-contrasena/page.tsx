"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function OlvideContrasenaPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMensaje("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/olvide-contrasena", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        setError(
          data.error ??
            "No se ha podido procesar tu solicitud. Inténtalo de nuevo.",
        );
        return;
      }

      setMensaje(
        data.message ??
          "Si existe una cuenta asociada a ese correo, recibirás un enlace para restablecer tu contraseña.",
      );
    } catch {
      setError("Error de conexión. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <p className="eyebrow">Paginita</p>

        <h1>Recuperar contraseña</h1>

        <p className="auth-description">
          Introduce tu correo electrónico y te enviaremos un enlace para crear
          una nueva contraseña.
        </p>

        <label>
          Correo
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        {mensaje && (
          <p className="pg-alerta-ok" role="status">
            {mensaje}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? "Enviando..." : "Enviar enlace de recuperación"}
        </button>

        <p className="auth-footer">
          <Link href="/acceso">Volver a iniciar sesión</Link>
        </p>
      </form>
    </main>
  );
}