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

export async function consultarNotificaciones(usuarioId?: string) {
  if (!usuarioId) {
    return [];
  }

  const bloqueadosIds = await obtenerIdsBloqueados(usuarioId);

  return prisma.notification.findMany({
    where: {
      userId: usuarioId,
      ...(bloqueadosIds.length > 0
        ? { actorId: { notIn: bloqueadosIds } }
        : {}),
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 30,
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
}
