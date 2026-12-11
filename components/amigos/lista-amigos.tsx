"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { PerfilBasico } from "@/features/amigos/consultar-datos-amigos";
import { ModalConfirmacion } from "@/components/ui/modal-confirmacion";

type ListaAmigosProps = {
  amigos: PerfilBasico[];
};

export function ListaAmigos({ amigos }: ListaAmigosProps) {
  const router = useRouter();
  const [amigoAConfirmar, setAmigoAConfirmar] = useState<{
    id: string;
    nombre: string;
  } | null>(null);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirmarEliminarAmigo() {
    if (!amigoAConfirmar) return;

    const { id } = amigoAConfirmar;
    setEliminandoId(id);
    setError(null);

    try {
      const res = await fetch(`/api/amigos/${id}`, {
        method: "DELETE",
      });

      const datos: unknown = await res.json();

      if (!res.ok) {
        const mensaje =
          typeof datos === "object" &&
          datos !== null &&
          "error" in datos &&
          typeof datos.error === "string"
            ? datos.error
            : "No se ha podido eliminar la amistad.";
        throw new Error(mensaje);
      }

      setAmigoAConfirmar(null);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al eliminar la amistad.",
      );
      setAmigoAConfirmar(null);
    } finally {
      setEliminandoId(null);
    }
  }

  return (
    <section className="seccion-amigos" aria-labelledby="titulo-mis-amigos">
      <h2 id="titulo-mis-amigos">Mis amigos ({amigos.length})</h2>

      {error && (
        <p role="alert" className="mensaje-error">
          {error}
        </p>
      )}

      {amigos.length === 0 ? (
        <p className="amigos-vacio">
          Todavía no tienes amigos agregados. ¡Envía una solicitud para conectar con otras personas!
        </p>
      ) : (
        <ul className="lista-amigos-cuadricula">
          {amigos.map((amigo) => {
            const ocupado = eliminandoId === amigo.id;
            return (
              <li key={amigo.id} className="tarjeta-amigo">
                <Link
                  href={`/perfil/${amigo.username}`}
                  className="avatar-usuario hover:opacity-85 transition-opacity"
                >
                  {amigo.avatarUrl ? (
                    <Image
                      src={amigo.avatarUrl}
                      alt={`Foto de ${amigo.displayName}`}
                      width={48}
                      height={48}
                      unoptimized
                      className="avatar-imagen"
                    />
                  ) : (
                    <span aria-hidden="true">
                      {amigo.displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </Link>

                <div className="datos-usuario">
                  <Link
                    href={`/perfil/${amigo.username}`}
                    className="hover:underline block"
                  >
                    <strong>{amigo.displayName}</strong>
                    <span>@{amigo.username}</span>
                  </Link>
                </div>

                <div className="acciones-amigo">
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() =>
                      setAmigoAConfirmar({
                        id: amigo.id,
                        nombre: amigo.displayName,
                      })
                    }
                  >
                    {ocupado ? "Eliminando..." : "Eliminar"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ModalConfirmacion
        abierto={amigoAConfirmar !== null}
        titulo="Eliminar amistad"
        descripcion={
          amigoAConfirmar
            ? `¿Seguro que quieres eliminar a ${amigoAConfirmar.nombre} de tus amigos?`
            : ""
        }
        textoConfirmar="Eliminar"
        cargando={eliminandoId !== null}
        onConfirmar={() => void confirmarEliminarAmigo()}
        onCancelar={() => setAmigoAConfirmar(null)}
      />
    </section>
  );
}