import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getServerSessionMock,
  compareMock,
  borrarImagenBlobMock,
  userFindUniqueMock,
  userDeleteMock,
  postFindManyMock,
  messageFindManyMock,
} = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  compareMock: vi.fn(),
  borrarImagenBlobMock: vi.fn(),
  userFindUniqueMock: vi.fn(),
  userDeleteMock: vi.fn(),
  postFindManyMock: vi.fn(),
  messageFindManyMock: vi.fn(),
}));

vi.mock("next-auth", () => ({
  getServerSession: getServerSessionMock,
}));

vi.mock("@/lib/auth", () => ({
  authOptions: {},
}));

vi.mock("bcryptjs", () => ({
  compare: compareMock,
}));

vi.mock("@/features/imagenes/borrar-blob", () => ({
  borrarImagenBlob: borrarImagenBlobMock,
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    user: {
      findUnique: userFindUniqueMock,
      delete: userDeleteMock,
    },
    post: {
      findMany: postFindManyMock,
    },
    message: {
      findMany: messageFindManyMock,
    },
  },
}));

import { DELETE } from "../../../app/api/usuarios/cuenta/route";

function crearPeticion(cuerpo: unknown) {
  return new Request("http://localhost/api/usuarios/cuenta", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
}

describe("DELETE /api/usuarios/cuenta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve 401 si no hay sesión iniciada", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const response = await DELETE(crearPeticion({ contrasena: "secreta123" }));

    expect(response.status).toBe(401);
    expect(userFindUniqueMock).not.toHaveBeenCalled();
  });

  it("devuelve 400 si falta la contraseña", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "usuario-1" } });

    const response = await DELETE(crearPeticion({ contrasena: "" }));

    expect(response.status).toBe(400);
    expect(userFindUniqueMock).not.toHaveBeenCalled();
  });

  it("devuelve 400 si la contraseña actual no coincide", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "usuario-1" } });
    userFindUniqueMock.mockResolvedValue({
      id: "usuario-1",
      passwordHash: "hash-guardado",
      avatarUrl: null,
    });
    compareMock.mockResolvedValue(false);

    const response = await DELETE(crearPeticion({ contrasena: "incorrecta" }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "La contraseña actual no es correcta.",
    });
    expect(userDeleteMock).not.toHaveBeenCalled();
    expect(borrarImagenBlobMock).not.toHaveBeenCalled();
  });

  it("devuelve 404 si el usuario no existe", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "usuario-1" } });
    userFindUniqueMock.mockResolvedValue(null);

    const response = await DELETE(crearPeticion({ contrasena: "secreta123" }));

    expect(response.status).toBe(404);
    expect(userDeleteMock).not.toHaveBeenCalled();
  });

  it("elimina la cuenta y limpia avatar, fotos de posts y mensajes en Blob", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "usuario-1" } });
    userFindUniqueMock.mockResolvedValue({
      id: "usuario-1",
      passwordHash: "hash-guardado",
      avatarUrl: "https://a.public.blob.vercel-storage.com/avatar.webp",
    });
    compareMock.mockResolvedValue(true);
    postFindManyMock.mockResolvedValue([
      { imageUrl: "https://a.public.blob.vercel-storage.com/post-1.webp" },
      { imageUrl: "https://a.public.blob.vercel-storage.com/avatar.webp" },
    ]);
    messageFindManyMock.mockResolvedValue([
      { imageUrl: "https://a.public.blob.vercel-storage.com/msg-1.webp" },
    ]);
    userDeleteMock.mockResolvedValue({ id: "usuario-1" });
    borrarImagenBlobMock.mockResolvedValue(true);

    const response = await DELETE(crearPeticion({ contrasena: "secreta123" }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(userDeleteMock).toHaveBeenCalledWith({
      where: { id: "usuario-1" },
    });
    expect(borrarImagenBlobMock).toHaveBeenCalledTimes(3);
    expect(borrarImagenBlobMock).toHaveBeenCalledWith(
      "https://a.public.blob.vercel-storage.com/avatar.webp",
    );
    expect(borrarImagenBlobMock).toHaveBeenCalledWith(
      "https://a.public.blob.vercel-storage.com/post-1.webp",
    );
    expect(borrarImagenBlobMock).toHaveBeenCalledWith(
      "https://a.public.blob.vercel-storage.com/msg-1.webp",
    );
  });

  it("devuelve 500 si falla la base de datos", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    getServerSessionMock.mockResolvedValue({ user: { id: "usuario-1" } });
    userFindUniqueMock.mockRejectedValue(new Error("Fallo de BD"));

    const response = await DELETE(crearPeticion({ contrasena: "secreta123" }));

    expect(response.status).toBe(500);
    errorSpy.mockRestore();
  });
});