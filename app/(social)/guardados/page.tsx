import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { consultarPublicacionesGuardadas } from "@/features/publicaciones/consultar-publicaciones";
import { formatearTiempo } from "@/features/fechas/formatear-tiempo";
import { CuerpoPublicacion } from "@/components/publicaciones/cuerpo-publicacion";
import { BotonMeGusta } from "@/components/publicaciones/boton-me-gusta";
import { BotonGuardar } from "@/components/publicaciones/boton-guardar";
import { ListaComentarios } from "@/components/publicaciones/lista-comentarios";
import { BotonCompartir } from "@/components/publicaciones/boton-compartir";

export default async function GuardadosPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/acceso");
  }

  const publicaciones = await consultarPublicacionesGuardadas(session.user.id);

  return (
    <section className="max-w-3xl mx-auto">
      <header className="pg-cabecera">
        <p className="eyebrow">Marcadores</p>
        <h1>Guardados</h1>
        <p>Publicaciones que has guardado para volver a verlas más tarde.</p>
      </header>

      {publicaciones.length === 0 ? (
        <div className="pg-vacio">
          <p className="mb-3">Todavía no has guardado ninguna publicación.</p>
          <Link href="/inicio" className="pg-btn">
            Explorar Inicio
          </Link>
        </div>
      ) : (
        <div className="lista-publicaciones">
          {publicaciones.map((publicacion) => (
            <article className="tarjeta-publicacion" key={publicacion.id}>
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
          ))}
        </div>
      )}
    </section>
  );
}