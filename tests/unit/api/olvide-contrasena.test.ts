import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  userFindUniqueMock,
  tokenDeleteManyMock,
  tokenCreateMock,
  transactionMock,
  generarTokenMock,
  hashearTokenMock,
  enviarCorreoMock,
} = vi.hoisted(() => ({
  userFindUniqueMock: vi.fn(),
  tokenDeleteManyMock: vi.fn(),
  tokenCreateMock: vi.fn(),
  transactionMock: vi.fn(),
  generarTokenMock: vi.fn(),
  hashearTokenMock: vi.fn(),
  enviarCorreoMock: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    user: {
      findUnique: userFindUniqueMock,
    },
    passwordResetToken: {
      deleteMany: tokenDeleteManyMock,
      create: tokenCreateMock,
    },
    $transaction: transactionMock,
  },
}));

vi.mock("@/features/auth/restablecimiento", () => ({
  DURACION_TOKEN_MINUTOS: 60,
  generarTokenRestablecimiento: generarTokenMock,
  hashearTokenRestablecimiento: hashearTokenMock,
}));

vi.mock("@/features/auth/correo-restablecimiento", () => ({
  enviarCorreoRestablecimiento: enviarCorreoMock,
}));

import { POST } from "../../../app/api/auth/olvide-contrasena/route";

function crearPeticion(cuerpo: unknown) {
  return new Request("http://localhost/api/auth/olvide-contrasena", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
}

describe("POST /api/auth/olvide-contrasena", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve 400 si el JSON no es válido", async () => {
    const req = new Request("http://localhost/api/auth/olvide-contrasena", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{mal",
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("devuelve 400 si el correo no tiene un formato válido", async () => {
    const res = await POST(crearPeticion({ email: "no-es-un-correo" }));

    expect(res.status).toBe(400);
    expect(userFindUniqueMock).not.toHaveBeenCalled();
  });

  it("devuelve 200 genérico si el correo no existe sin enviar nada", async () => {
    userFindUniqueMock.mockResolvedValue(null);

    const res = await POST(crearPeticion({ email: "Nadie@Ejemplo.com" }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(userFindUniqueMock).toHaveBeenCalledWith({
      where: { email: "nadie@ejemplo.com" },
      select: { id: true, email: true, displayName: true },
    });
    expect(transactionMock).not.toHaveBeenCalled();
    expect(enviarCorreoMock).not.toHaveBeenCalled();
  });

  it("crea el token hasheado, limpia pendientes previos y envía el correo", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "user-1",
      email: "ana@ejemplo.com",
      displayName: "Ana",
    });
    generarTokenMock.mockReturnValue("token-en-claro");
    hashearTokenMock.mockReturnValue("hash-sha256");
    tokenDeleteManyMock.mockReturnValue("op-delete");
    tokenCreateMock.mockReturnValue("op-create");
    transactionMock.mockResolvedValue([]);
    enviarCorreoMock.mockResolvedValue({ id: "email-1" });

    const res = await POST(crearPeticion({ email: "ANA@ejemplo.com" }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(tokenDeleteManyMock).toHaveBeenCalledWith({
      where: { userId: "user-1", usedAt: null },
    });
    expect(tokenCreateMock).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        tokenHash: "hash-sha256",
        expiresAt: expect.any(Date),
      },
    });
    expect(transactionMock).toHaveBeenCalledWith(["op-delete", "op-create"]);
    expect(enviarCorreoMock).toHaveBeenCalledWith({
      to: "ana@ejemplo.com",
      displayName: "Ana",
      token: "token-en-claro",
      expiresInMinutes: 60,
    });
  });

  it("devuelve 500 y limpia el token recién creado si Resend falla", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    userFindUniqueMock.mockResolvedValue({
      id: "user-1",
      email: "ana@ejemplo.com",
      displayName: "Ana",
    });
    generarTokenMock.mockReturnValue("token-en-claro");
    hashearTokenMock.mockReturnValue("hash-sha256");
    tokenDeleteManyMock.mockResolvedValue({ count: 1 });
    tokenCreateMock.mockReturnValue("op-create");
    transactionMock.mockResolvedValue([]);
    enviarCorreoMock.mockRejectedValue(new Error("Fallo de Resend"));

    const res = await POST(crearPeticion({ email: "ana@ejemplo.com" }));

    expect(res.status).toBe(500);
    expect(tokenDeleteManyMock).toHaveBeenCalledWith({
      where: { tokenHash: "hash-sha256" },
    });
    errorSpy.mockRestore();
  });
});