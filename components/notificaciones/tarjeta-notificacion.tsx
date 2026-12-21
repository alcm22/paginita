"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { formatearTiempo } from "@/features/fechas/formatear-tiempo";

export type NotificacionItem = {
  id: string;
  type: string;
  read: boolean;
  createdAt: Date;
  actor: {
    id: string;
    displayName: string;
    username: string;
    avatarUrl: string | null;
  };
  post: {
    id: string;
    content: string;
    imageUrl: string | null;
  } | null;
};

function textoNotificacion(tipo: string) {
  switch (tipo) {
    case "LIKE":
      return "le ha gustado tu publicación.";
    case "COMMENT":
      return "ha comentado en tu publicación.";
    case "REPLY":
      return "ha respondido a tu comentario.";
    case "FRIEND_REQUEST":
      return "te ha enviado una solicitud de amistad.";
    case "MENTION":
      return "te ha mencionado en una publicación.";
    default:
      return "ha interactuado contigo.";
  }
}

export function TarjetaNotificacion({
  notificacion,
}: {
  notificacion: NotificacionItem;
}) {
  const router = useRouter();
  const [marcadaLocalmente, setMarcadaLocalmente] = useState(false);
  const [marcando, setMarcando] = useState(false);

  const leida = notificacion.read || marcadaLocalmente;

  async function marcarComoLeida(refrescarPagina: boolean) {
    if (leida || marcando) return;

    setMarcadaLocalmente(true);
    setMarcando(true);

    try {
      const res = await fetch(`/api/notificaciones/${notificacion.id}/leer`, {
        method: "POST",
        keepalive: true,
      });

      if (!res.ok) {
        setMarcadaLocalmente(false);
        return;
      }

      window.dispatchEvent(new Event("paginita:notificaciones-actualizadas"));

      if (refrescarPagina) {
        router.refresh();
      }
    } catch {
      setMarcadaLocalmente(false);
    } finally {
      setMarcando(false);
    }
  }

  function manejarClickTarjeta(evento: MouseEvent<HTMLElement>) {
    if (leida) return;

    const objetivo = evento.target;
    const pulsoEnlace =
      objetivo instanceof Element && objetivo.closest("a") !== null;
    const pulsoBoton =
      objetivo instanceof Element && objetivo.closest("button") !== null;

    if (pulsoBoton) return;

    void marcarComoLeida(!pulsoEnlace);
  }

  return (
    <article
      onClick={manejarClickTarjeta}
      className={`flex flex-wrap items-start gap-3 p-4 rounded-xl border transition-colors ${
        leida
          ? "bg-[var(--surface)] border-[var(--border)]"
          : "bg-[#1a2b21] border-[#4b7d5f] cursor-pointer hover:border-[var(--accent)]"
      }`}
    >
      <Link
        href={`/perfil/${notificacion.actor.username}`}
        className="flex-shrink-0 w-10 h-10 rounded-full overflow-hidden border border-[var(--border)] bg-[#314f3d] flex items-center justify-center font-bold text-[#eaffdb] hover:opacity-85 transition-opacity"
      >
        {notificacion.actor.avatarUrl ? (
          <Image
            src={notificacion.actor.avatarUrl}
            alt={notificacion.actor.displayName}
            width={40}
            height={40}
            unoptimized
            className="object-cover w-full h-full"
          />
        ) : (
          notificacion.actor.displayName.charAt(0).toUpperCase()
        )}
      </Link>

      <div className="flex-1 min-w-[180px]">
        <p className="text-sm text-[var(--text)] m-0">
          <Link
            href={`/perfil/${notificacion.actor.username}`}
            className="font-semibold hover:underline"
          >
            {notificacion.actor.displayName}
          </Link>{" "}
          {textoNotificacion(notificacion.type)}
        </p>

        {notificacion.post && (
          <p className="text-xs text-[var(--muted)] truncate mt-1 italic mb-0">
            {notificacion.post.content
              ? `“${notificacion.post.content}”`
              : "Publicación con imagen"}
          </p>
        )}

        <time className="text-xs text-[var(--muted)] mt-1 block">
          {formatearTiempo(notificacion.createdAt)}
        </time>
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {notificacion.type === "FRIEND_REQUEST" && (
          <Link href="/amigos" className="pg-btn text-xs">
            Ver solicitud
          </Link>
        )}

        {notificacion.post && (
          <Link
            href={`/publicaciones/${notificacion.post.id}`}
            className="pg-btn-secundario text-xs"
          >
            Ver publicación
          </Link>
        )}

        {!leida && (
          <button
            type="button"
            onClick={() => void marcarComoLeida(true)}
            disabled={marcando}
            aria-label="Marcar notificación como leída"
            title="Marcar como leída"
            className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-strong)] border-0 p-0 cursor-pointer flex-shrink-0"
          />
        )}
      </div>
    </article>
  );
}