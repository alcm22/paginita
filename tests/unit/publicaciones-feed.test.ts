import { beforeEach, describe, expect, it, vi } from "vitest";

const { friendshipFindManyMock, postFindManyMock } = vi.hoisted(() => ({
  friendshipFindManyMock: vi.fn(),
  postFindManyMock: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    friendship: {
      findMany: friendshipFindManyMock,
    },
    post: {
      findMany: postFindManyMock,
    },
  },
}));

import { consultarFeedPaginado } from "../../features/publicaciones/consultar-publicaciones";

describe("consultarFeedPaginado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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