import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getServerSessionMock,
  userFindUniqueMock,
  postFindManyMock,
  commentFindManyMock,
  commentReplyFindManyMock,
  postLikeFindManyMock,
  savedPostFindManyMock,
  friendshipFindManyMock,
  userBlockFindManyMock,
  conversationFindManyMock,
} = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  userFindUniqueMock: vi.fn(),
  postFindManyMock: vi.fn(),
  commentFindManyMock: vi.fn(),
  commentReplyFindManyMock: vi.fn(),
  postLikeFindManyMock: vi.fn(),
  savedPostFindManyMock: vi.fn(),
  friendshipFindManyMock: vi.fn(),
  userBlockFindManyMock: vi.fn(),
  conversationFindManyMock: vi.fn(),
}));

vi.mock("next-auth", () => ({
  getServerSession: getServerSessionMock,
}));

vi.mock("@/lib/auth", () => ({
  authOptions: {},
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    user: { findUnique: userFindUniqueMock },
    post: { findMany: postFindManyMock },
    comment: { findMany: commentFindManyMock },
    commentReply: { findMany: commentReplyFindManyMock },
    postLike: { findMany: postLikeFindManyMock },
    savedPost: { findMany: savedPostFindManyMock },
    friendship: { findMany: friendshipFindManyMock },
    userBlock: { findMany: userBlockFindManyMock },
    conversation: { findMany: conversationFindManyMock },
  },
}));

import { GET } from "../../../app/api/usuarios/exportar/route";

describe("GET /api/usuarios/exportar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve 401 si no hay sesión iniciada", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(userFindUniqueMock).not.toHaveBeenCalled();
  });

  it("devuelve 404 si el usuario no existe", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "usuario-1" } });
    userFindUniqueMock.mockResolvedValue(null);

    const response = await GET();

    expect(response.status).toBe(404);
  });

  it("devuelve un JSON descargable con los datos del usuario y sin passwordHash", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "usuario-1" } });
    userFindUniqueMock.mockResolvedValue({
      id: "usuario-1",
      email: "ana@paginita.test",
      displayName: "Ana",
      username: "ana_ok",
      avatarUrl: null,
      bio: "Hola",
      allowMessagesFrom: "EVERYONE",
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-10T10:00:00.000Z",
    });
    postFindManyMock.mockResolvedValue([
      {
        id: "post-1",
        content: "Mi primer post",
        imageUrl: null,
        createdAt: "2026-12-02T10:00:00.000Z",
        updatedAt: "2026-12-02T10:00:00.000Z",
      },
    ]);
    commentFindManyMock.mockResolvedValue([]);
    commentReplyFindManyMock.mockResolvedValue([]);
    postLikeFindManyMock.mockResolvedValue([]);
    savedPostFindManyMock.mockResolvedValue([]);
    friendshipFindManyMock.mockResolvedValue([
      {
        id: "am-1",
        createdAt: "2026-12-03T10:00:00.000Z",
        userA: { id: "usuario-1", username: "ana_ok", displayName: "Ana" },
        userB: { id: "usuario-2", username: "luis", displayName: "Luis" },
      },
    ]);
    userBlockFindManyMock.mockResolvedValue([]);
    conversationFindManyMock.mockResolvedValue([
      {
        id: "conv-1",
        createdAt: "2026-12-04T10:00:00.000Z",
        userA: { id: "usuario-2", username: "luis", displayName: "Luis" },
        userB: { id: "usuario-1", username: "ana_ok", displayName: "Ana" },
        messages: [
          {
            id: "msg-1",
            content: "Hola Ana",
            imageUrl: null,
            createdAt: "2026-12-04T10:05:00.000Z",
            sender: { username: "luis" },
          },
        ],
      },
    ]);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Disposition")).toBe(
      'attachment; filename="paginita-datos-ana_ok.json"',
    );
    expect(response.headers.get("Cache-Control")).toBe("no-store");

    const texto = await response.text();
    const datos = JSON.parse(texto) as {
      usuario: Record<string, unknown>;
      publicaciones: unknown[];
      amistades: { usuario: { username: string } }[];
      conversaciones: {
        con: { username: string };
        mensajes: { autor: string; contenido: string }[];
      }[];
    };

    expect(datos.usuario.username).toBe("ana_ok");
    expect(datos.usuario).not.toHaveProperty("passwordHash");
    expect(datos.publicaciones).toHaveLength(1);
    expect(datos.amistades[0]?.usuario.username).toBe("luis");
    expect(datos.conversaciones[0]?.con.username).toBe("luis");
    expect(datos.conversaciones[0]?.mensajes[0]).toMatchObject({
      autor: "luis",
      contenido: "Hola Ana",
    });
  });

  it("devuelve 500 si falla la base de datos", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    getServerSessionMock.mockResolvedValue({ user: { id: "usuario-1" } });
    userFindUniqueMock.mockRejectedValue(new Error("Fallo de BD"));

    const response = await GET();

    expect(response.status).toBe(500);
    errorSpy.mockRestore();
  });
});