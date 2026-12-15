import { beforeEach, describe, expect, it, vi } from "vitest";

const { getServerSessionMock, messageFindUniqueMock, messageDeleteMock, delMock } =
  vi.hoisted(() => ({
    getServerSessionMock: vi.fn(),
    messageFindUniqueMock: vi.fn(),
    messageDeleteMock: vi.fn(),
    delMock: vi.fn(),
  }));

vi.mock("next-auth", () => ({
  getServerSession: getServerSessionMock,
}));

vi.mock("@/lib/auth", () => ({
  authOptions: {},
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    message: {
      findUnique: messageFindUniqueMock,
      delete: messageDeleteMock,
    },
  },
}));

vi.mock("@vercel/blob", () => ({
  del: delMock,
}));

import { DELETE } from "../../../app/api/mensajes/mensaje/[mensajeId]/route";

describe("DELETE /api/mensajes/mensaje/[mensajeId]", () => {
  const context = { params: Promise.resolve({ mensajeId: "msg-1" }) };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve 401 si no hay sesión", async () => {
    getServerSessionMock.mockResolvedValue(null);
    const res = await DELETE(new Request("http://localhost", { method: "DELETE" }), context);
    expect(res.status).toBe(401);
  });

  it("devuelve 404 si el mensaje no existe", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    messageFindUniqueMock.mockResolvedValue(null);

    const res = await DELETE(new Request("http://localhost", { method: "DELETE" }), context);
    expect(res.status).toBe(404);
  });

  it("devuelve 403 si intenta borrar un mensaje ajeno", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    messageFindUniqueMock.mockResolvedValue({
      id: "msg-1",
      senderId: "user-2",
      imageUrl: null,
    });

    const res = await DELETE(new Request("http://localhost", { method: "DELETE" }), context);
    expect(res.status).toBe(403);
    expect(messageDeleteMock).not.toHaveBeenCalled();
  });

  it("elimina el mensaje propio y limpia su imagen de Vercel Blob", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    messageFindUniqueMock.mockResolvedValue({
      id: "msg-1",
      senderId: "user-1",
      imageUrl: "https://demo.public.blob.vercel-storage.com/mensajes/a.webp",
    });
    messageDeleteMock.mockResolvedValue({ id: "msg-1" });
    delMock.mockResolvedValue(undefined);

    const res = await DELETE(new Request("http://localhost", { method: "DELETE" }), context);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ eliminado: true });
    expect(messageDeleteMock).toHaveBeenCalledWith({ where: { id: "msg-1" } });
    expect(delMock).toHaveBeenCalledWith(
      "https://demo.public.blob.vercel-storage.com/mensajes/a.webp",
    );
  });
});