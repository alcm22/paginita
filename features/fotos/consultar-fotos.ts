import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { obtenerIdsBloqueados } from "@/features/bloqueos/consultar-bloqueos";

export type FiltroFotos = "todas" | "amigos" | "mias";

export async function consultarFotos(
  usuarioId: string,
  filtro: FiltroFotos = "todas",
) {
  const bloqueadosIds = await obtenerIdsBloqueados(usuarioId);
  const condiciones: Prisma.PostWhereInput[] = [{ imageUrl: { not: null } }];

  if (bloqueadosIds.length > 0) {
    condiciones.push({ authorId: { notIn: bloqueadosIds } });
  }

  if (filtro === "mias") {
    condiciones.push({ authorId: usuarioId });
  } else if (filtro === "amigos") {
    const amistades = await prisma.friendship.findMany({
      where: {
        OR: [{ userAId: usuarioId }, { userBId: usuarioId }],
      },
      select: {
        userAId: true,
        userBId: true,
      },
    });

    const amigosIds = amistades.map((a) =>
      a.userAId === usuarioId ? a.userBId : a.userAId,
    );

    condiciones.push({ authorId: { in: [usuarioId, ...amigosIds] } });
  }

  const publicaciones = await prisma.post.findMany({
    where: { AND: condiciones },
    orderBy: { createdAt: "desc" },
    take: 60,
    select: {
      id: true,
      content: true,
      imageUrl: true,
      createdAt: true,
      author: {
        select: {
          id: true,
          displayName: true,
          username: true,
          avatarUrl: true,
        },
      },
      _count: {
        select: {
          likes: true,
          comments: true,
        },
      },
    },
  });

  return publicaciones.filter(
    (p): p is typeof p & { imageUrl: string } => Boolean(p.imageUrl),
  );
}