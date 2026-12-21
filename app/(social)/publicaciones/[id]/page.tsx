import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { consultarPublicacionPorId } from "@/features/publicaciones/consultar-publicaciones";
import { TarjetaPublicacion } from "@/components/publicaciones/tarjeta-publicacion";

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

      <TarjetaPublicacion
        publicacion={publicacion}
        usuarioActualId={session.user.id}
        comentariosAbiertosInicialmente
      />
    </section>
  );
}
