import { beforeEach, describe, expect, it, vi } from "vitest";

const { friendshipFindManyMock, postFindManyMock, savedPostFindManyMock, userBlockFindManyMock } =
  vi.hoisted(() => ({
    friendshipFindManyMock: vi.fn(),
    postFindManyMock: vi.fn(),
    savedPostFindManyMock: vi.fn(),
    userBlockFindManyMock: vi.fn(),
  }));

vi.mock("@/lib/db", () => ({
  prisma: {
    friendship: {
      findMany: friendshipFindManyMock,
    },
    post: {
      findMany: postFindManyMock,
    },
    savedPost: {
      findMany: savedPostFindManyMock,
    },
    userBlock: {
      findMany: userBlockFindManyMock,
    },
  },
}));

import {
  consultarFeedPaginado,
  consultarPublicacionesGuardadas,
} from "../../features/publicaciones/consultar-publicaciones";

describe("consultarFeedPaginado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    userBlockFindManyMock.mockResolvedValue([]);
  });

  it("indica hayMas cuando existen más resultados que el límite", async () => {
    postFindManyMock.mockResolvedValue([
      { id: "p1" },
      { id: "p2" },
      { id: "p3" },
    ]);

    const resultado = await consultarFeedPaginado("user-1", "todos", {
      limite: 2,
    });

    expect(resultado.publicaciones).toHaveLength(2);
    expect(resultado.hayMas).toBe(true);
    expect(postFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 3,
      }),
    );
  });

  it("filtra por búsqueda y por amigos", async () => {
    friendshipFindManyMock.mockResolvedValue([
      { userAId: "user-1", userBId: "user-2" },
    ]);
    postFindManyMock.mockResolvedValue([{ id: "p1" }]);

    const resultado = await consultarFeedPaginado("user-1", "amigos", {
      busqueda: "café",
      limite: 20,
    });

    expect(resultado.publicaciones).toHaveLength(1);
    expect(resultado.hayMas).toBe(false);
    expect(postFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          AND: [
            { authorId: { in: ["user-1", "user-2"] } },
            {
              OR: [
                { content: { contains: "café", mode: "insensitive" } },
                { author: { displayName: { contains: "café", mode: "insensitive" } } },
                { author: { username: { contains: "café", mode: "insensitive" } } },
              ],
            },
          ],
        },
      }),
    );
  });
});

describe("consultarPublicacionesGuardadas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("excluye publicaciones guardadas de usuarios bloqueados", async () => {
    userBlockFindManyMock.mockResolvedValue([
      { blockerId: "user-1", blockedId: "user-bloqueado" },
    ]);
    savedPostFindManyMock.mockResolvedValue([{ post: { id: "p-ok" } }]);

    const resultado = await consultarPublicacionesGuardadas("user-1");

    expect(resultado).toEqual({
      publicaciones: [{ id: "p-ok" }],
      hayMas: false,
    });
    expect(savedPostFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 21,
        where: {
          userId: "user-1",
          post: { authorId: { notIn: ["user-bloqueado"] } },
        },
      }),
    );
  });

  it("indica hayMas cuando existen más guardados que el límite", async () => {
    userBlockFindManyMock.mockResolvedValue([]);
    savedPostFindManyMock.mockResolvedValue([
      { post: { id: "p1" } },
      { post: { id: "p2" } },
      { post: { id: "p3" } },
    ]);

    const resultado = await consultarPublicacionesGuardadas("user-1", 2);

    expect(resultado).toEqual({
      publicaciones: [{ id: "p1" }, { id: "p2" }],
      hayMas: true,
    });
    expect(savedPostFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 3,
      }),
    );
  });
});