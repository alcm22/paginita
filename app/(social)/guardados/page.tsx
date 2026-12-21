import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { consultarPublicacionesGuardadas } from "@/features/publicaciones/consultar-publicaciones";
import { TarjetaPublicacion } from "@/components/publicaciones/tarjeta-publicacion";

const LIMITE_INICIAL = 20;
const LIMITE_MAXIMO = 200;

type GuardadosPageProps = {
  searchParams?: Promise<{ limite?: string }>;
};

export default async function GuardadosPage({ searchParams }: GuardadosPageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/acceso");
  }

  const resolvedParams = await searchParams;
  const limiteRaw = Number(resolvedParams?.limite);
  const limite =
    Number.isFinite(limiteRaw) && limiteRaw >= LIMITE_INICIAL
      ? Math.min(Math.floor(limiteRaw), LIMITE_MAXIMO)
      : LIMITE_INICIAL;

  const { publicaciones, hayMas } = await consultarPublicacionesGuardadas(
    session.user.id,
    limite,
  );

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
        <>
          <div className="lista-publicaciones">
            {publicaciones.map((publicacion) => (
              <TarjetaPublicacion
                key={publicacion.id}
                publicacion={publicacion}
                usuarioActualId={session.user.id}
              />
            ))}
          </div>

          {hayMas && limite < LIMITE_MAXIMO && (
            <div className="flex justify-center mt-6">
              <Link
                href={`/guardados?limite=${limite + LIMITE_INICIAL}`}
                scroll={false}
                className="pg-btn-secundario"
              >
                Cargar más guardados
              </Link>
            </div>
          )}
        </>
      )}
    </section>
  );
}