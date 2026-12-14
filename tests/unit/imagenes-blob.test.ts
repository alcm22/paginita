import { beforeEach, describe, expect, it, vi } from "vitest";

const { delMock } = vi.hoisted(() => ({
  delMock: vi.fn(),
}));

vi.mock("@vercel/blob", () => ({
  del: delMock,
}));

import {
  borrarImagenBlob,
  esUrlVercelBlob,
} from "../../features/imagenes/borrar-blob";

describe("Utilidades de borrado de Vercel Blob", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("identifica solo URLs legítimas de Vercel Blob", () => {
    expect(
      esUrlVercelBlob("https://abc.public.blob.vercel-storage.com/foto.webp"),
    ).toBe(true);
    expect(esUrlVercelBlob("https://ejemplo.com/foto.jpg")).toBe(false);
    expect(
      esUrlVercelBlob(
        "https://atacante.com/?x=.public.blob.vercel-storage.com",
      ),
    ).toBe(false);
    expect(esUrlVercelBlob(null)).toBe(false);
  });

  it("borra el archivo solo cuando la URL es de Vercel Blob", async () => {
    delMock.mockResolvedValue(undefined);

    const borradoExterno = await borrarImagenBlob("https://ejemplo.com/a.jpg");
    expect(borradoExterno).toBe(false);
    expect(delMock).not.toHaveBeenCalled();

    const borradoBlob = await borrarImagenBlob(
      "https://abc.public.blob.vercel-storage.com/foto.webp",
    );
    expect(borradoBlob).toBe(true);
    expect(delMock).toHaveBeenCalledWith(
      "https://abc.public.blob.vercel-storage.com/foto.webp",
    );
  });
});