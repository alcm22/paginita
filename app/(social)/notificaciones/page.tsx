import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import {
  consultarNotificaciones,
  contarNotificacionesNoLeidas,
} from "@/features/notificaciones/consultar-notificaciones";
import { BotonMarcarLeidas } from "@/components/notificaciones/boton-marcar-leidas";
import { TarjetaNotificacion } from "@/components/notificaciones/tarjeta-notificacion";

const LIMITE_INICIAL = 20;
const LIMITE_MAXIMO = 200;

type NotificacionesPageProps = {
  searchParams?: Promise<{ limite?: string }>;
};

export default async function NotificacionesPage({
  searchParams,
}: NotificacionesPageProps) {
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

  const [{ notificaciones, hayMas }, totalNoLeidas] = await Promise.all([
    consultarNotificaciones(session.user.id, limite),
    contarNotificacionesNoLeidas(session.user.id),
  ]);

  const tieneNoLeidas = totalNoLeidas > 0;

  return (
    <section className="max-w-3xl mx-auto">
      <header className="pg-cabecera flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Actividad</p>
          <h1>Notificaciones</h1>
          <p>Mantente al tanto de la actividad de tu cuenta.</p>
        </div>

        {tieneNoLeidas && <BotonMarcarLeidas />}
      </header>

      {notificaciones.length === 0 ? (
        <div className="pg-vacio">
          <p>No tienes notificaciones todavía.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {notificaciones.map((notif) => (
              <TarjetaNotificacion key={notif.id} notificacion={notif} />
            ))}
          </div>

          {hayMas && limite < LIMITE_MAXIMO && (
            <div className="flex justify-center mt-6">
              <Link
                href={`/notificaciones?limite=${limite + LIMITE_INICIAL}`}
                scroll={false}
                className="pg-btn-secundario"
              >
                Cargar más notificaciones
              </Link>
            </div>
          )}
        </>
      )}
    </section>
  );
}