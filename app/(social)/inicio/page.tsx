import Link from "next/link";
import Image from "next/image";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { FormularioPublicacion } from "@/components/publicaciones/formulario-publicacion";
import {
  consultarFeedPaginado,
  type FiltroFeed,
} from "@/features/publicaciones/consultar-publicaciones";
import { formatearTiempo } from "@/features/fechas/formatear-tiempo";
import { BotonMeGusta } from "@/components/publicaciones/boton-me-gusta";
import { BotonGuardar } from "@/components/publicaciones/boton-guardar";
import { ListaComentarios } from "@/components/publicaciones/lista-comentarios";
import { CuerpoPublicacion } from "@/components/publicaciones/cuerpo-publicacion";
import { BotonCompartir } from "@/components/publicaciones/boton-compartir";
import { AvisoNuevasPublicaciones } from "@/components/publicaciones/aviso-nuevas-publicaciones";

type InicioPageProps = {
  searchParams?: Promise<{ filtro?: string; q?: string; limite?: string }>;
};

function urlInicio({
  filtro,
  q,
  limite,
}: {
  filtro: FiltroFeed;
  q?: string;
  limite?: number;
}) {
  const sp = new URLSearchParams();
  sp.set("filtro", filtro);
  if (q) sp.set("q", q);
  if (limite && limite > 20) sp.set("limite", String(limite));
  return `/inicio?${sp.toString()}`;
}

export default async function InicioPage({ searchParams }: InicioPageProps) {
  const session = await getServerSession(authOptions);
  const resolvedParams = await searchParams;

  const estaAutenticado = Boolean(session?.user?.id);
  const filtro: FiltroFeed =
    resolvedParams?.filtro === "todos" || !estaAutenticado ? "todos" : "amigos";
  const q = resolvedParams?.q?.trim() ?? "";
  const limiteRaw = Number(resolvedParams?.limite);
  const limite =
    Number.isFinite(limiteRaw) && limiteRaw >= 20
      ? Math.min(Math.floor(limiteRaw), 100)
      : 20;

  const { publicaciones, hayMas } = await consultarFeedPaginado(
    session?.user?.id,
    filtro,
    { busqueda: q, limite },
  );

  const desdeInicial = (publicaciones[0]?.createdAt ?? new Date()).toISOString();

  return (
    <section className="inicio">
      <header className="inicio-cabecera">
        <p className="eyebrow">Tu comunidad</p>
        <h1>Inicio</h1>
        <p>Comparte tus ideas y cuéntales a tus amistades qué tal estás.</p>
      </header>

      <FormularioPublicacion />

      <section className="muro-publicaciones" aria-labelledby="titulo-muro">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <h2 id="titulo-muro" className="text-xl font-bold m-0">
            {filtro === "amigos" ? "Publicaciones de amigos" : "Todas las publicaciones"}
          </h2>

          <nav className="flex gap-2" aria-label="Filtro de publicaciones">
            <Link
              href={urlInicio({ filtro: "amigos", q })}
              className={filtro === "amigos" ? "pg-tab-activa" : "pg-tab"}
            >
              Amigos
            </Link>
            <Link
              href={urlInicio({ filtro: "todos", q })}
              className={filtro === "todos" ? "pg-tab-activa" : "pg-tab"}
            >
              Todos
            </Link>
          </nav>
        </div>

        <form method="GET" action="/inicio" className="flex flex-wrap gap-2">
          <input type="hidden" name="filtro" value={filtro} />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Buscar en publicaciones o autores..."
            className="pg-input flex-1 min-w-[200px]"
          />
          <button type="submit" className="pg-btn-secundario">
            Buscar
          </button>
          {q && (
            <Link
              href={urlInicio({ filtro })}
              className="pg-btn-secundario"
            >
              Limpiar
            </Link>
          )}
        </form>

        <AvisoNuevasPublicaciones
          key={`${filtro}-${q}-${desdeInicial}`}
          filtro={filtro}
          busqueda={q}
          desdeInicial={desdeInicial}
        />

        {publicaciones.length === 0 ? (
          <div className="muro-vacio">
            {q ? (
              <p>
                No hay publicaciones que coincidan con{" "}
                <strong>&ldquo;{q}&rdquo;</strong>.
              </p>
            ) : filtro === "amigos" ? (
              <div>
                <p>Todavía no hay publicaciones de tus amigos.</p>
                <p className="mt-2 text-sm opacity-90">
                  Puedes buscar a otras personas en{" "}
                  <Link href="/amigos" className="underline font-semibold text-[var(--accent-strong)]">
                    Amigos
                  </Link>{" "}
                  o explorar el muro{" "}
                  <Link href="/inicio?filtro=todos" className="underline font-semibold text-[var(--accent-strong)]">
                    Global (Todos)
                  </Link>.
                </p>
              </div>
            ) : (
              <p>Todavía no hay publicaciones. ¡Sé la primera persona en compartir algo!</p>
            )}
          </div>
        ) : (
          <>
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
                    esAutor={session?.user?.id === publicacion.author.id}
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
                    usuarioActualId={session?.user?.id ?? ""}
                    comentarios={publicacion.comments}
                  />
                </article>
              ))}
            </div>

            {hayMas && (
              <div className="flex justify-center mt-4">
                <Link
                  href={urlInicio({ filtro, q, limite: limite + 20 })}
                  scroll={false}
                  className="pg-btn-secundario"
                >
                  Cargar más publicaciones
                </Link>
              </div>
            )}
          </>
        )}
      </section>
    </section>
  );
}