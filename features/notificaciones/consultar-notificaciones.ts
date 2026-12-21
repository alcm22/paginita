import { prisma } from "@/lib/db";
import { obtenerIdsBloqueados } from "@/features/bloqueos/consultar-bloqueos";

export async function contarNotificacionesNoLeidas(
  usuarioId: string,
): Promise<number> {
  const bloqueadosIds = await obtenerIdsBloqueados(usuarioId);

  return prisma.notification.count({
    where: {
      userId: usuarioId,
      read: false,
      ...(bloqueadosIds.length > 0
        ? { actorId: { notIn: bloqueadosIds } }
        : {}),
    },
  });
}

export async function consultarNotificaciones(
  usuarioId?: string,
  limite = 20,
) {
  if (!usuarioId) {
    return { notificaciones: [], hayMas: false };
  }

  const limiteNormalizado = Math.min(Math.max(limite, 1), 200);
  const bloqueadosIds = await obtenerIdsBloqueados(usuarioId);

  const resultados = await prisma.notification.findMany({
    where: {
      userId: usuarioId,
      ...(bloqueadosIds.length > 0
        ? { actorId: { notIn: bloqueadosIds } }
        : {}),
    },
    orderBy: {
      createdAt: "desc",
    },
    take: limiteNormalizado + 1,
    include: {
      actor: {
        select: {
          id: true,
          displayName: true,
          username: true,
          avatarUrl: true,
        },
      },
      post: {
        select: {
          id: true,
          content: true,
          imageUrl: true,
        },
      },
    },
  });

  return {
    notificaciones: resultados.slice(0, limiteNormalizado),
    hayMas: resultados.length > limiteNormalizado,
  };
}
