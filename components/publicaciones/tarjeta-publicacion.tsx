import Image from "next/image";
import Link from "next/link";

import { formatearTiempo } from "@/features/fechas/formatear-tiempo";
import { CuerpoPublicacion } from "@/components/publicaciones/cuerpo-publicacion";
import { BotonMeGusta } from "@/components/publicaciones/boton-me-gusta";
import { BotonCompartir } from "@/components/publicaciones/boton-compartir";
import { BotonGuardar } from "@/components/publicaciones/boton-guardar";
import { ListaComentarios } from "@/components/publicaciones/lista-comentarios";

export type PublicacionTarjeta = {
  id: string;
  content: string;
  imageUrl: string | null;
  createdAt: Date;
  author: {
    id: string;
    displayName: string;
    username: string;
    avatarUrl: string | null;
  };
  _count: {
    likes: number;
  };
  likes: { id: string }[];
  savedBy: { id: string }[];
  comments: {
    id: string;
    content: string;
    createdAt: Date;
    author: {
      id: string;
      displayName: string;
      username: string;
      avatarUrl: string | null;
    };
    replies: {
      id: string;
      content: string;
      createdAt: Date;
      author: {
        id: string;
        displayName: string;
        username: string;
        avatarUrl: string | null;
      };
    }[];
  }[];
};

type TarjetaPublicacionProps = {
  publicacion: PublicacionTarjeta;
  usuarioActualId?: string;
  comentariosAbiertosInicialmente?: boolean;
};

export function TarjetaPublicacion({
  publicacion,
  usuarioActualId,
  comentariosAbiertosInicialmente = false,
}: TarjetaPublicacionProps) {
  const esAutor = Boolean(usuarioActualId && usuarioActualId === publicacion.author.id);

  return (
    <article className="tarjeta-publicacion">
      <header className="publicacion-autor">
        <Link
          href={`/perfil/${publicacion.author.username}`}
          className="avatar-publicacion hover:opacity-85 transition-opacity"
        >
          {publicacion.author.avatarUrl ? (
            <Image
              src={publicacion.author.avatarUrl}
              alt={`Foto de perfil de ${publicacion.author.displayName}`}
              width={44}
              height={44}
              unoptimized
              className="avatar-imagen"
            />
          ) : (
            <span aria-hidden="true">
              {publicacion.author.displayName.charAt(0).toUpperCase()}
            </span>
          )}
        </Link>

        <div>
          <Link
            href={`/perfil/${publicacion.author.username}`}
            className="hover:underline font-bold text-inherit block"
          >
            {publicacion.author.displayName}
          </Link>
          <Link
            href={`/perfil/${publicacion.author.username}`}
            className="text-xs text-[var(--muted)] hover:underline block"
          >
            @{publicacion.author.username}
          </Link>
          <time dateTime={publicacion.createdAt.toISOString()}>
            {formatearTiempo(publicacion.createdAt)}
          </time>
        </div>
      </header>

      <CuerpoPublicacion
        imagenUrl={publicacion.imageUrl}
        publicacionId={publicacion.id}
        contenidoInicial={publicacion.content}
        esAutor={esAutor}
      />

      <div className="mt-4 pt-3.5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <BotonMeGusta
          publicacionId={publicacion.id}
          meGustaInicial={publicacion.likes.length > 0}
          cantidadInicial={publicacion._count.likes}
        />
        <div className="flex flex-wrap items-center gap-2">
          <BotonCompartir publicacionId={publicacion.id} />
          <BotonGuardar
            publicacionId={publicacion.id}
            guardadoInicial={publicacion.savedBy.length > 0}
          />
        </div>
      </div>

      <ListaComentarios
        publicacionId={publicacion.id}
        usuarioActualId={usuarioActualId ?? ""}
        comentarios={publicacion.comments}
        abiertoPorDefecto={comentariosAbiertosInicialmente}
      />
    </article>
  );
}
