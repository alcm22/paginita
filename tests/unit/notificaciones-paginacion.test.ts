import { beforeEach, describe, expect, it, vi } from "vitest";

const { notificationFindManyMock, userBlockFindManyMock } = vi.hoisted(() => ({
  notificationFindManyMock: vi.fn(),
  userBlockFindManyMock: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    notification: {
      findMany: notificationFindManyMock,
    },
    userBlock: {
      findMany: userBlockFindManyMock,
    },
  },
}));

import { consultarNotificaciones } from "../../features/notificaciones/consultar-notificaciones";

describe("consultarNotificaciones", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("excluye actores bloqueados e indica hayMas cuando supera el límite", async () => {
    userBlockFindManyMock.mockResolvedValue([
      { blockerId: "user-1", blockedId: "user-bloqueado" },
    ]);
    notificationFindManyMock.mockResolvedValue([
      { id: "n1" },
      { id: "n2" },
      { id: "n3" },
    ]);

    const resultado = await consultarNotificaciones("user-1", 2);

    expect(resultado).toEqual({
      notificaciones: [{ id: "n1" }, { id: "n2" }],
      hayMas: true,
    });
    expect(notificationFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 3,
        where: {
          userId: "user-1",
          actorId: { notIn: ["user-bloqueado"] },
        },
      }),
    );
  });

  it("devuelve lista vacía si no hay usuario", async () => {
    const resultado = await consultarNotificaciones(undefined);

    expect(resultado).toEqual({ notificaciones: [], hayMas: false });
    expect(notificationFindManyMock).not.toHaveBeenCalled();
  });
});