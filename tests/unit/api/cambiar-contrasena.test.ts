import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getServerSessionMock,
  userFindUniqueMock,
  userUpdateMock,
  compareMock,
  hashMock,
} = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  userFindUniqueMock: vi.fn(),
  userUpdateMock: vi.fn(),
  compareMock: vi.fn(),
  hashMock: vi.fn(),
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
      update: userUpdateMock,
    },
  },
}));

vi.mock("bcryptjs", () => ({
  compare: compareMock,
  hash: hashMock,
}));

import { PATCH } from "../../../app/api/usuarios/contrasena/route";

describe("PATCH /api/usuarios/contrasena", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve 401 si no hay sesión", async () => {
    getServerSessionMock.mockResolvedValue(null);
    const req = new Request("http://localhost/api/usuarios/contrasena", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actual: "1234567890", nueva: "nueva12345678" }),
    });
    const res = await PATCH(req);
    expect(res.status).toBe(401);
  });

  it("devuelve 400 si la contraseña nueva es demasiado corta", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    const req = new Request("http://localhost/api/usuarios/contrasena", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actual: "1234567890", nueva: "corta" }),
    });
    const res = await PATCH(req);
    expect(res.status).toBe(400);
  });

  it("devuelve 400 si la contraseña actual no coincide", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    userFindUniqueMock.mockResolvedValue({
      id: "user-1",
      passwordHash: "hash-actual",
    });
    compareMock.mockResolvedValue(false);

    const req = new Request("http://localhost/api/usuarios/contrasena", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actual: "incorrecta123",
        nueva: "nuevaClaveSegura123",
      }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(400);
    expect(userUpdateMock).not.toHaveBeenCalled();
  });

  it("actualiza el hash cuando la contraseña actual es correcta", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    userFindUniqueMock.mockResolvedValue({
      id: "user-1",
      passwordHash: "hash-actual",
    });
    compareMock.mockResolvedValue(true);
    hashMock.mockResolvedValue("nuevo-hash");
    userUpdateMock.mockResolvedValue({ id: "user-1" });

    const req = new Request("http://localhost/api/usuarios/contrasena", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actual: "actualClave123",
        nueva: "nuevaClaveSegura123",
      }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(hashMock).toHaveBeenCalledWith("nuevaClaveSegura123", 12);
    expect(userUpdateMock).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { passwordHash: "nuevo-hash" },
    });
  });
});