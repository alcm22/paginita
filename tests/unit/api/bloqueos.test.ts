import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getServerSessionMock,
  userFindUniqueMock,
  userBlockUpsertMock,
  userBlockDeleteManyMock,
  friendshipDeleteManyMock,
  friendRequestDeleteManyMock,
} = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  userFindUniqueMock: vi.fn(),
  userBlockUpsertMock: vi.fn(),
  userBlockDeleteManyMock: vi.fn(),
  friendshipDeleteManyMock: vi.fn(),
  friendRequestDeleteManyMock: vi.fn(),
}));

vi.mock("next-auth", () => ({
  getServerSession: getServerSessionMock,
}));

vi.mock("@/lib/auth", () => ({
  authOptions: {},
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    user: {
      findUnique: userFindUniqueMock,
    },
    userBlock: {
      upsert: userBlockUpsertMock,
      deleteMany: userBlockDeleteManyMock,
    },
    friendship: {
      deleteMany: friendshipDeleteManyMock,
    },
    friendRequest: {
      deleteMany: friendRequestDeleteManyMock,
    },
  },
}));

import { POST, DELETE } from "../../../app/api/usuarios/bloquear/route";

describe("API /api/usuarios/bloquear", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve 401 si no hay sesión", async () => {
    getServerSessionMock.mockResolvedValue(null);
    const req = new Request("http://localhost/api/usuarios/bloquear", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuarioId: "user-2" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("devuelve 400 si intenta bloquearse a sí mismo", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    const req = new Request("http://localhost/api/usuarios/bloquear", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuarioId: "user-1" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("bloquea al usuario y elimina amistad y solicitudes", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    userFindUniqueMock.mockResolvedValue({ id: "user-2" });
    userBlockUpsertMock.mockResolvedValue({ id: "blk-1" });
    friendshipDeleteManyMock.mockResolvedValue({ count: 1 });
    friendRequestDeleteManyMock.mockResolvedValue({ count: 0 });

    const req = new Request("http://localhost/api/usuarios/bloquear", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuarioId: "user-2" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ blocked: true });
    expect(friendshipDeleteManyMock).toHaveBeenCalledTimes(1);
    expect(friendRequestDeleteManyMock).toHaveBeenCalledTimes(1);
  });

  it("desbloquea al usuario con DELETE", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    userBlockDeleteManyMock.mockResolvedValue({ count: 1 });

    const req = new Request("http://localhost/api/usuarios/bloquear", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuarioId: "user-2" }),
    });

    const res = await DELETE(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ blocked: false });
  });
});