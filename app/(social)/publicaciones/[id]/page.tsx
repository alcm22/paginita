import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { BotonGuardar } from "@/components/publicaciones/boton-guardar";
import { authOptions } from "@/lib/auth";
import { consultarPublicacionPorId } from "@/features/publicaciones/consultar-publicaciones";
import { formatearTiempo } from "@/features/fechas/formatear-tiempo";
import { CuerpoPublicacion } from "@/components/publicaciones/cuerpo-publicacion";
import { BotonMeGusta } from "@/components/publicaciones/boton-me-gusta";
import { ListaComentarios } from "@/components/publicaciones/lista-comentarios";
import { BotonCompartir } from "@/components/publicaciones/boton-compartir";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PublicacionDetallePage({ params }: PageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/acceso");
  }

  const { id } = await params;
  const publicacion = await consultarPublicacionPorId(id, session.user.id);

  if (!publicacion) {
    notFound();
  }

  return (
    <section className="max-w-3xl mx-auto">
      <div className="mb-4">
        <Link href="/inicio" className="pg-btn-secundario text-xs">
          ← Volver a Inicio
        </Link>
      </div>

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
          esAutor={session.user.id === publicacion.author.id}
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
          usuarioActualId={session.user.id}
          comentarios={publicacion.comments}
        />
      </article>
    </section>
  );
}