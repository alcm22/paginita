import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { consultarPublicacionesGuardadas } from "@/features/publicaciones/consultar-publicaciones";
import { TarjetaPublicacion } from "@/components/publicaciones/tarjeta-publicacion";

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
            <TarjetaPublicacion
              key={publicacion.id}
              publicacion={publicacion}
              usuarioActualId={session.user.id}
            />
          ))}
        </div>
      )}
    </section>
  );
}