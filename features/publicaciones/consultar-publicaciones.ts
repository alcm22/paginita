import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import {
  existeBloqueoEntre,
  obtenerIdsBloqueados,
} from "@/features/bloqueos/consultar-bloqueos";

export type FiltroFeed = "amigos" | "todos";

function selectPublicacion(usuarioId?: string) {
  return {
    id: true,
    content: true,
    imageUrl: true,
    createdAt: true,
    updatedAt: true,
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
      },
    },
    likes: {
      where: usuarioId ? { userId: usuarioId } : { userId: "__sin_usuario__" },
      select: {
        id: true,
      },
      take: 1,
    },
    savedBy: {
      where: usuarioId ? { userId: usuarioId } : { userId: "__sin_usuario__" },
      select: {
        id: true,
      },
      take: 1,
    },
    comments: {
      orderBy: {
        createdAt: "asc" as const,
      },
      select: {
        id: true,
        content: true,
        createdAt: true,
        author: {
          select: {
            id: true,
            displayName: true,
            username: true,
            avatarUrl: true,
          },
        },
        replies: {
          orderBy: {
            createdAt: "asc" as const,
          },
          select: {
            id: true,
            content: true,
            createdAt: true,
            author: {
              select: {
                id: true,
                displayName: true,
                username: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    },
  };
}

export async function consultarPublicaciones(
  usuarioId?: string,
  filtro: FiltroFeed = "todos",
) {
  let whereClause = undefined;

  if (filtro === "amigos") {
    if (!usuarioId) {
      return [];
    }

    const amistades = await prisma.friendship.findMany({
      where: {
        OR: [{ userAId: usuarioId }, { userBId: usuarioId }],
      },
      select: {
        userAId: true,
        userBId: true,
      },
    });

    const amigosIds = amistades.map((amistad) =>
      amistad.userAId === usuarioId ? amistad.userBId : amistad.userAId,
    );

    whereClause = {
      authorId: {
        in: [usuarioId, ...amigosIds],
      },
    };
  }

  return prisma.post.findMany({
    where: whereClause,
    orderBy: {
      createdAt: "desc",
    },
    take: 50,
    select: selectPublicacion(usuarioId),
  });
}

export async function consultarPublicacionPorId(
  publicacionId: string,
  usuarioId?: string,
) {
  const post = await prisma.post.findUnique({
    where: { id: publicacionId },
    select: selectPublicacion(usuarioId),
  });

  if (!post) return null;

  if (usuarioId && usuarioId !== post.author.id) {
    const bloqueo = await existeBloqueoEntre(usuarioId, post.author.id);
    if (bloqueo.bloqueadoPorMi || bloqueo.meHaBloqueado) {
      return null;
    }
  }

  return post;
}

export async function consultarPublicacionesGuardadas(usuarioId: string) {
  const guardados = await prisma.savedPost.findMany({
    where: { userId: usuarioId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      post: {
        select: selectPublicacion(usuarioId),
      },
    },
  });

  return guardados.map((item) => item.post);
}

async function construirCondicionesFeed(
  usuarioId: string | undefined,
  filtro: FiltroFeed,
  busqueda: string,
): Promise<Prisma.PostWhereInput[] | null> {
  const condiciones: Prisma.PostWhereInput[] = [];

  if (usuarioId) {
    const bloqueadosIds = await obtenerIdsBloqueados(usuarioId);
    if (bloqueadosIds.length > 0) {
      condiciones.push({
        authorId: { notIn: bloqueadosIds },
      });
    }
  }

  if (filtro === "amigos") {
    if (!usuarioId) {
      return null;
    }

    const amistades = await prisma.friendship.findMany({
      where: {
        OR: [{ userAId: usuarioId }, { userBId: usuarioId }],
      },
      select: {
        userAId: true,
        userBId: true,
      },
    });

    const amigosIds = amistades.map((amistad) =>
      amistad.userAId === usuarioId ? amistad.userBId : amistad.userAId,
    );

    condiciones.push({
      authorId: {
        in: [usuarioId, ...amigosIds],
      },
    });
  }

  if (busqueda.length > 0) {
    condiciones.push({
      OR: [
        { content: { contains: busqueda, mode: "insensitive" } },
        { author: { displayName: { contains: busqueda, mode: "insensitive" } } },
        { author: { username: { contains: busqueda, mode: "insensitive" } } },
      ],
    });
  }

  return condiciones;
}

export async function consultarFeedPaginado(
  usuarioId?: string,
  filtro: FiltroFeed = "todos",
  opciones?: { busqueda?: string; limite?: number },
) {
  const limite = Math.min(Math.max(opciones?.limite ?? 20, 1), 100);
  const busqueda = opciones?.busqueda?.trim() ?? "";

  const condiciones = await construirCondicionesFeed(
    usuarioId,
    filtro,
    busqueda,
  );

  if (!condiciones) {
    return { publicaciones: [], hayMas: false };
  }

  const resultados = await prisma.post.findMany({
    where: condiciones.length > 0 ? { AND: condiciones } : undefined,
    orderBy: {
      createdAt: "desc",
    },
    take: limite + 1,
    select: selectPublicacion(usuarioId),
  });

  return {
    publicaciones: resultados.slice(0, limite),
    hayMas: resultados.length > limite,
  };
}

export async function contarPublicacionesNuevas(
  usuarioId: string | undefined,
  filtro: FiltroFeed,
  desde: Date,
  busqueda = "",
): Promise<number> {
  const condiciones = await construirCondicionesFeed(
    usuarioId,
    filtro,
    busqueda.trim(),
  );

  if (!condiciones) {
    return 0;
  }

  condiciones.push({
    createdAt: { gt: desde },
  });

  if (usuarioId) {
    condiciones.push({
      authorId: { not: usuarioId },
    });
  }

  return prisma.post.count({
    where: { AND: condiciones },
  });
}