import { prisma } from "@/lib/db";
import { crearNotificacion } from "@/features/notificaciones/crear-notificacion";
import { obtenerIdsBloqueados } from "@/features/bloqueos/consultar-bloqueos";

const REGEX_MENCION = /(?:^|[^a-zA-Z0-9_])@([a-zA-Z0-9_]{3,30})/g;

export function extraerMenciones(texto: string): string[] {
  const encontrados = new Set<string>();

  for (const match of texto.matchAll(REGEX_MENCION)) {
    const username = match[1]?.toLowerCase();
    if (username) {
      encontrados.add(username);
    }
    if (encontrados.size >= 10) {
      break;
    }
  }

  return Array.from(encontrados);
}

export async function notificarMenciones({
  texto,
  textoAnterior,
  actorId,
  publicacionId,
  excluirIds = [],
}: {
  texto: string;
  textoAnterior?: string;
  actorId: string;
  publicacionId: string;
  excluirIds?: string[];
}) {
  const mencionesPrevias = new Set(
    textoAnterior ? extraerMenciones(textoAnterior) : [],
  );
  const usernames = extraerMenciones(texto).filter(
    (username) => !mencionesPrevias.has(username),
  );
  if (usernames.length === 0 || !prisma.user?.findMany) {
    return;
  }

  try {
    const [usuarios, bloqueadosIds] = await Promise.all([
      prisma.user.findMany({
        where: {
          username: { in: usernames },
        },
        select: { id: true },
      }),
      obtenerIdsBloqueados(actorId),
    ]);

    const excluidos = new Set([actorId, ...excluirIds, ...bloqueadosIds]);

    await Promise.all(
      usuarios
        .filter((u) => !excluidos.has(u.id))
        .map((u) =>
          crearNotificacion({
            usuarioDestinoId: u.id,
            actorId,
            tipo: "MENTION",
            publicacionId,
          }),
        ),
    );
  } catch (error) {
    console.error("Error al procesar menciones:", error);
  }
}