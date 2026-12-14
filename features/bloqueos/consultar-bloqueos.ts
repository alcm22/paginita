import { prisma } from "@/lib/db";

export async function obtenerIdsBloqueados(
  usuarioId?: string,
): Promise<string[]> {
  if (!usuarioId || !prisma.userBlock) {
    return [];
  }

  const bloqueos = await prisma.userBlock.findMany({
    where: {
      OR: [{ blockerId: usuarioId }, { blockedId: usuarioId }],
    },
    select: {
      blockerId: true,
      blockedId: true,
    },
  });

  const ids = new Set<string>();
  for (const b of bloqueos) {
    ids.add(b.blockerId === usuarioId ? b.blockedId : b.blockerId);
  }
  return Array.from(ids);
}

export async function existeBloqueoEntre(
  usuarioAId: string,
  usuarioBId: string,
): Promise<{ bloqueadoPorMi: boolean; meHaBloqueado: boolean }> {
  if (!prisma.userBlock) {
    return { bloqueadoPorMi: false, meHaBloqueado: false };
  }

  const bloqueos = await prisma.userBlock.findMany({
    where: {
      OR: [
        { blockerId: usuarioAId, blockedId: usuarioBId },
        { blockerId: usuarioBId, blockedId: usuarioAId },
      ],
    },
    select: {
      blockerId: true,
      blockedId: true,
    },
  });

  return {
    bloqueadoPorMi: bloqueos.some(
      (b) => b.blockerId === usuarioAId && b.blockedId === usuarioBId,
    ),
    meHaBloqueado: bloqueos.some(
      (b) => b.blockerId === usuarioBId && b.blockedId === usuarioAId,
    ),
  };
}

export async function consultarUsuariosBloqueados(usuarioId: string) {
  return prisma.userBlock.findMany({
    where: { blockerId: usuarioId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      blocked: {
        select: {
          id: true,
          displayName: true,
          username: true,
          avatarUrl: true,
        },
      },
    },
  });
}