import { beforeEach, describe, expect, it, vi } from "vitest";

const { getServerSessionMock, putMock } = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  putMock: vi.fn(),
}));

vi.mock("next-auth", () => ({
  getServerSession: getServerSessionMock,
}));

vi.mock("@/lib/auth", () => ({
  authOptions: {},
}));

vi.mock("@vercel/blob", () => ({
  put: putMock,
}));

import { POST } from "../../../app/api/subir/route";

function crearPeticionConFormData(formData: FormData): Request {
  const request = new Request("http://localhost/api/subir", {
    method: "POST",
  });
  vi.spyOn(request, "formData").mockResolvedValue(formData);
  return request;
}

describe("POST /api/subir", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve 401 si no hay sesión", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const request = crearPeticionConFormData(new FormData());
    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it("devuelve 400 si no se adjunta archivo", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });

    const request = crearPeticionConFormData(new FormData());
    const response = await POST(request);
    expect(response.status).toBe(400);
    expect(putMock).not.toHaveBeenCalled();
  });

  it("devuelve 400 si el tipo de archivo no es imagen permitida", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });

    const formData = new FormData();
    formData.append(
      "archivo",
      new File(["hola"], "documento.pdf", { type: "application/pdf" }),
    );

    const request = crearPeticionConFormData(formData);
    const response = await POST(request);
    expect(response.status).toBe(400);
    expect(putMock).not.toHaveBeenCalled();
  });

  it("devuelve 400 si la imagen supera 4 MB", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });

    const bytesGrandes = new Uint8Array(4 * 1024 * 1024 + 10);
    const formData = new FormData();
    formData.append(
      "archivo",
      new File([bytesGrandes], "grande.jpg", { type: "image/jpeg" }),
    );

    const request = crearPeticionConFormData(formData);
    const response = await POST(request);
    expect(response.status).toBe(400);
    expect(putMock).not.toHaveBeenCalled();
  });

  it("sube una imagen válida a Vercel Blob y devuelve la URL", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    putMock.mockResolvedValue({
      url: "https://demo.public.blob.vercel-storage.com/avatares/foto.webp",
    });

    const formData = new FormData();
    formData.append(
      "archivo",
      new File([new Uint8Array([1, 2, 3])], "avatar.webp", {
        type: "image/webp",
      }),
    );
    formData.append("carpeta", "avatares");

    const request = crearPeticionConFormData(formData);
    const response = await POST(request);
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      url: "https://demo.public.blob.vercel-storage.com/avatares/foto.webp",
    });
    expect(putMock).toHaveBeenCalledWith(
      expect.stringMatching(/^avatares\/user-1-\d+\.webp$/),
      expect.anything(),
      { access: "public", addRandomSuffix: true },
    );
  });

  it("devuelve 500 si falla Vercel Blob", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    putMock.mockRejectedValue(new Error("Fallo de red"));

    const formData = new FormData();
    formData.append(
      "archivo",
      new File([new Uint8Array([1, 2, 3])], "foto.png", { type: "image/png" }),
    );

    const request = crearPeticionConFormData(formData);
    const response = await POST(request);
    expect(response.status).toBe(500);
  });
});