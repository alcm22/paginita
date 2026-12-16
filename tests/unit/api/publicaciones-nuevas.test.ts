import { beforeEach, describe, expect, it, vi } from "vitest";

const { getServerSessionMock, contarPublicacionesNuevasMock } = vi.hoisted(
  () => ({
    getServerSessionMock: vi.fn(),
    contarPublicacionesNuevasMock: vi.fn(),
  }),
);

vi.mock("next-auth", () => ({
  getServerSession: getServerSessionMock,
}));

vi.mock("@/lib/auth", () => ({
  authOptions: {},
}));

vi.mock("@/features/publicaciones/consultar-publicaciones", () => ({
  contarPublicacionesNuevas: contarPublicacionesNuevasMock,
}));

import { GET } from "../../../app/api/publicaciones/nuevas/route";

describe("GET /api/publicaciones/nuevas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve 401 si no hay sesión iniciada", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const request = new Request(
      "http://localhost/api/publicaciones/nuevas?desde=2026-12-16T10:00:00.000Z",
    );

    const response = await GET(request);

    expect(response.status).toBe(401);
    expect(contarPublicacionesNuevasMock).not.toHaveBeenCalled();
  });

  it("devuelve 400 si falta la fecha o es inválida", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "usuario-1" } });

    const sinFecha = await GET(
      new Request("http://localhost/api/publicaciones/nuevas"),
    );
    expect(sinFecha.status).toBe(400);

    const fechaMala = await GET(
      new Request(
        "http://localhost/api/publicaciones/nuevas?desde=no-es-una-fecha",
      ),
    );
    expect(fechaMala.status).toBe(400);
    expect(contarPublicacionesNuevasMock).not.toHaveBeenCalled();
  });

  it("devuelve el total de publicaciones nuevas con filtro y búsqueda", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "usuario-1" } });
    contarPublicacionesNuevasMock.mockResolvedValue(3);

    const fechaIso = "2026-12-16T10:00:00.000Z";
    const request = new Request(
      `http://localhost/api/publicaciones/nuevas?filtro=todos&q=hola&desde=${encodeURIComponent(fechaIso)}`,
    );

    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ total: 3 });
    expect(contarPublicacionesNuevasMock).toHaveBeenCalledWith(
      "usuario-1",
      "todos",
      new Date(fechaIso),
      "hola",
    );
  });
});