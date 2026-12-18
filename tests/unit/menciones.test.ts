import { beforeEach, describe, expect, it, vi } from "vitest";

const { userFindManyMock, userBlockFindManyMock, notificationCreateMock } =
  vi.hoisted(() => ({
    userFindManyMock: vi.fn(),
    userBlockFindManyMock: vi.fn(),
    notificationCreateMock: vi.fn(),
  }));

vi.mock("@/lib/db", () => ({
  prisma: {
    user: {
      findMany: userFindManyMock,
    },
    userBlock: {
      findMany: userBlockFindManyMock,
    },
    notification: {
      create: notificationCreateMock,
    },
  },
}));

import {
  extraerMenciones,
  notificarMenciones,
} from "../../features/notificaciones/menciones";

describe("Menciones @usuario", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("extrae usuarios válidos sin duplicados e ignora correos electrónicos", () => {
    const resultado = extraerMenciones(
      "Hola @Manuel, mira esto con @ana_22 y @manuel. Escribe a test@gmail.com o @ab.",
    );
    expect(resultado).toEqual(["manuel", "ana_22"]);
  });

  it("notifica solo a usuarios válidos no excluidos ni bloqueados", async () => {
    userFindManyMock.mockResolvedValue([
      { id: "user-1" },
      { id: "user-2" },
      { id: "user-3" },
      { id: "user-4" },
    ]);
    userBlockFindManyMock.mockResolvedValue([
      { blockerId: "user-1", blockedId: "user-4" },
    ]);
    notificationCreateMock.mockResolvedValue({ id: "notif-1" });

    await notificarMenciones({
      texto: "Hola @uno @dos @tres @cuatro",
      actorId: "user-1",
      publicacionId: "post-1",
      excluirIds: ["user-2"],
    });

    expect(notificationCreateMock).toHaveBeenCalledTimes(1);
    expect(notificationCreateMock).toHaveBeenCalledWith({
      data: {
        userId: "user-3",
        actorId: "user-1",
        type: "MENTION",
        postId: "post-1",
      },
    });
  });

  it("omite menciones que ya estaban presentes en textoAnterior al editar", async () => {
    userFindManyMock.mockResolvedValue([{ id: "user-3" }]);
    userBlockFindManyMock.mockResolvedValue([]);
    notificationCreateMock.mockResolvedValue({ id: "notif-2" });

    await notificarMenciones({
      texto: "Hola @uno y @tres",
      textoAnterior: "Hola @uno",
      actorId: "user-1",
      publicacionId: "post-1",
    });

    expect(userFindManyMock).toHaveBeenCalledWith({
      where: { username: { in: ["tres"] } },
      select: { id: true },
    });
    expect(notificationCreateMock).toHaveBeenCalledTimes(1);
  });
});