"use client";

import { useActionState } from "react";
import Link from "next/link";

import {
  registrarUsuario,
  type EstadoRegistro,
} from "@/app/(auth)/registro/actions";

const ESTADO_INICIAL: EstadoRegistro = {
  error: null,
};

export function FormularioRegistro() {
  const [estado, accion, cargando] = useActionState(
    registrarUsuario,
    ESTADO_INICIAL,
  );

  return (
    <form className="auth-form" action={accion}>
      <p className="eyebrow">Paginita</p>
      <h1>Crea tu cuenta</h1>
      <p className="auth-description">
        Únete para compartir publicaciones, fotos y mensajes privados.
      </p>

      <label>
        Nombre visible
        <input
          name="displayName"
          defaultValue={estado.valores?.displayName ?? ""}
          required
        />
      </label>

      <label>
        Nombre de usuario
        <input
          name="username"
          defaultValue={estado.valores?.username ?? ""}
          required
        />
      </label>

      <label>
        Correo
        <input
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={estado.valores?.email ?? ""}
          required
        />
      </label>

      <label>
        Contraseña
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
        />
      </label>

      <label>
        ¿Quién puede enviarte mensajes privados?
        <select
          name="allowMessagesFrom"
          defaultValue={estado.valores?.allowMessagesFrom ?? "EVERYONE"}
          required
        >
          <option value="EVERYONE">Cualquier usuario</option>
          <option value="FRIENDS">Solo mis amistades</option>
        </select>
      </label>

      {estado.error && (
        <p className="auth-error" role="alert">
          {estado.error}
        </p>
      )}

      <button type="submit" disabled={cargando}>
        {cargando ? "Creando cuenta..." : "Crear cuenta"}
      </button>

      <p className="auth-footer">
        ¿Ya tienes cuenta? <Link href="/acceso">Iniciar sesión</Link>
      </p>
    </form>
  );
}
