"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

interface FormularioRestablecerProps {
  token: string;
}

export function FormularioRestablecer({ token }: FormularioRestablecerProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password.length < 10) {
      setError("La nueva contraseña debe tener al menos 10 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/restablecer-contrasena", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "No se ha podido restablecer la contraseña.");
        return;
      }

      setMensaje(
        data.message ?? "Tu contraseña se ha actualizado correctamente.",
      );
      setPassword("");
      setConfirmPassword("");
    } catch {
      setError("Error de conexión. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <main className="auth-page">
        <div className="auth-form">
          <p className="eyebrow">Paginita</p>

          <h1>Restablecer contraseña</h1>

          <p className="auth-error" role="alert">
            El enlace de recuperación no es válido o está incompleto.
          </p>

          <p className="auth-footer">
            <Link href="/olvide-contrasena">Solicitar un nuevo enlace</Link>
          </p>

          <p className="auth-footer">
            <Link href="/acceso">Volver a iniciar sesión</Link>
          </p>
        </div>
      </main>
    );
  }

  if (mensaje) {
    return (
      <main className="auth-page">
        <div className="auth-form">
          <p className="eyebrow">Paginita</p>

          <h1>Contraseña actualizada</h1>

          <p className="pg-alerta-ok" role="status">
            {mensaje}
          </p>

          <p className="auth-footer">
            <Link href="/acceso">Iniciar sesión</Link>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <p className="eyebrow">Paginita</p>

        <h1>Nueva contraseña</h1>

        <p className="auth-description">
          Elige una nueva contraseña de al menos 10 caracteres.
        </p>

        <label>
          Nueva contraseña
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>

        <label>
          Confirmar contraseña
          <input
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </label>

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? "Guardando..." : "Guardar nueva contraseña"}
        </button>

        <p className="auth-footer">
          <Link href="/olvide-contrasena">Solicitar otro enlace</Link>
        </p>
      </form>
    </main>
  );
}