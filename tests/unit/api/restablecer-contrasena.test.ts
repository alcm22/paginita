import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  tokenFindUniqueMock,
  txTokenUpdateManyMock,
  txTokenDeleteManyMock,
  txUserUpdateMock,
  transactionMock,
  hashMock,
  hashearTokenMock,
} = vi.hoisted(() => ({
  tokenFindUniqueMock: vi.fn(),
  txTokenUpdateManyMock: vi.fn(),
  txTokenDeleteManyMock: vi.fn(),
  txUserUpdateMock: vi.fn(),
  transactionMock: vi.fn(),
  hashMock: vi.fn(),
  hashearTokenMock: vi.fn(),
}));

const txMock = {
  passwordResetToken: {
    updateMany: txTokenUpdateManyMock,
    deleteMany: txTokenDeleteManyMock,
  },
  user: {
    update: txUserUpdateMock,
  },
};

vi.mock("@/lib/db", () => ({
  prisma: {
    passwordResetToken: {
      findUnique: tokenFindUniqueMock,
    },
    $transaction: transactionMock,
  },
}));

vi.mock("bcryptjs", () => ({
  hash: hashMock,
}));

vi.mock("@/features/auth/restablecimiento", () => ({
  hashearTokenRestablecimiento: hashearTokenMock,
}));

import { POST } from "../../../app/api/auth/restablecer-contrasena/route";

function crearPeticion(cuerpo: unknown) {
  return new Request("http://localhost/api/auth/restablecer-contrasena", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
}

describe("POST /api/auth/restablecer-contrasena", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hashearTokenMock.mockReturnValue("hash-del-token");
    transactionMock.mockImplementation(
      async (callback: (tx: typeof txMock) => Promise<unknown>) =>
        callback(txMock),
    );
  });

  it("devuelve 400 si el JSON no es válido", async () => {
    const req = new Request(
      "http://localhost/api/auth/restablecer-contrasena",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{invalido",
      },
    );

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("devuelve 400 si la contraseña tiene menos de 10 caracteres", async () => {
    const res = await POST(
      crearPeticion({ token: "tok-123", password: "corta" }),
    );

    expect(res.status).toBe(400);
    expect(tokenFindUniqueMock).not.toHaveBeenCalled();
  });

  it("devuelve 400 si el token no existe", async () => {
    tokenFindUniqueMock.mockResolvedValue(null);

    const res = await POST(
      crearPeticion({
        token: "tok-inexistente",
        password: "nuevaClaveSegura123",
      }),
    );

    expect(res.status).toBe(400);
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it("devuelve 400 si el token ya ha sido usado", async () => {
    tokenFindUniqueMock.mockResolvedValue({
      id: "reset-1",
      userId: "user-1",
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: new Date(),
    });

    const res = await POST(
      crearPeticion({
        token: "tok-usado",
        password: "nuevaClaveSegura123",
      }),
    );

    expect(res.status).toBe(400);
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it("devuelve 400 si el token está caducado", async () => {
    tokenFindUniqueMock.mockResolvedValue({
      id: "reset-1",
      userId: "user-1",
      expiresAt: new Date(Date.now() - 10_000),
      usedAt: null,
    });

    const res = await POST(
      crearPeticion({
        token: "tok-caducado",
        password: "nuevaClaveSegura123",
      }),
    );

    expect(res.status).toBe(400);
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it("devuelve 400 si el token fue reclamado por otra petición simultánea", async () => {
    tokenFindUniqueMock.mockResolvedValue({
      id: "reset-1",
      userId: "user-1",
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
    });
    hashMock.mockResolvedValue("nuevo-hash");
    txTokenUpdateManyMock.mockResolvedValue({ count: 0 });

    const res = await POST(
      crearPeticion({
        token: "tok-valido",
        password: "nuevaClaveSegura123",
      }),
    );

    expect(res.status).toBe(400);
    expect(txUserUpdateMock).not.toHaveBeenCalled();
  });

  it("marca el token como usado y actualiza la contraseña dentro de la transacción", async () => {
    tokenFindUniqueMock.mockResolvedValue({
      id: "reset-1",
      userId: "user-1",
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
    });
    hashMock.mockResolvedValue("nuevo-hash");
    txTokenUpdateManyMock.mockResolvedValue({ count: 1 });
    txUserUpdateMock.mockResolvedValue({ id: "user-1" });
    txTokenDeleteManyMock.mockResolvedValue({ count: 0 });

    const res = await POST(
      crearPeticion({
        token: "tok-valido",
        password: "nuevaClaveSegura123",
      }),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      message: "Tu contraseña se ha actualizado correctamente.",
    });
    expect(hashMock).toHaveBeenCalledWith("nuevaClaveSegura123", 12);
    expect(txTokenUpdateManyMock).toHaveBeenCalledWith({
      where: {
        id: "reset-1",
        usedAt: null,
        expiresAt: { gt: expect.any(Date) },
      },
      data: { usedAt: expect.any(Date) },
    });
    expect(txUserUpdateMock).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { passwordHash: "nuevo-hash" },
    });
    expect(txTokenDeleteManyMock).toHaveBeenCalledWith({
      where: {
        userId: "user-1",
        usedAt: null,
      },
    });
  });
});