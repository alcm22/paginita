import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getServerSessionMock,
  postFindUniqueMock,
  savedPostFindUniqueMock,
  savedPostCreateMock,
  savedPostDeleteMock,
} = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  postFindUniqueMock: vi.fn(),
  savedPostFindUniqueMock: vi.fn(),
  savedPostCreateMock: vi.fn(),
  savedPostDeleteMock: vi.fn(),
}));

vi.mock("next-auth", () => ({
  getServerSession: getServerSessionMock,
}));

vi.mock("@/lib/auth", () => ({
  authOptions: {},
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    post: {
      findUnique: postFindUniqueMock,
    },
    savedPost: {
      findUnique: savedPostFindUniqueMock,
      create: savedPostCreateMock,
      delete: savedPostDeleteMock,
    },
  },
}));

import { POST } from "../../../app/api/publicaciones/[id]/guardar/route";

describe("POST /api/publicaciones/[id]/guardar", () => {
  const context = { params: Promise.resolve({ id: "post-1" }) };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve 401 si no hay sesión", async () => {
    getServerSessionMock.mockResolvedValue(null);
    const res = await POST(new Request("http://localhost", { method: "POST" }), context);
    expect(res.status).toBe(401);
  });

  it("devuelve 404 si la publicación no existe", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    postFindUniqueMock.mockResolvedValue(null);

    const res = await POST(new Request("http://localhost", { method: "POST" }), context);
    expect(res.status).toBe(404);
  });

  it("guarda la publicación si no estaba guardada", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    postFindUniqueMock.mockResolvedValue({ id: "post-1" });
    savedPostFindUniqueMock.mockResolvedValue(null);
    savedPostCreateMock.mockResolvedValue({ id: "save-1" });

    const res = await POST(new Request("http://localhost", { method: "POST" }), context);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ saved: true });
    expect(savedPostCreateMock).toHaveBeenCalledWith({
      data: { userId: "user-1", postId: "post-1" },
    });
  });

  it("quita la publicación de guardados si ya estaba guardada", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    postFindUniqueMock.mockResolvedValue({ id: "post-1" });
    savedPostFindUniqueMock.mockResolvedValue({ id: "save-1" });
    savedPostDeleteMock.mockResolvedValue({ id: "save-1" });

    const res = await POST(new Request("http://localhost", { method: "POST" }), context);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ saved: false });
    expect(savedPostDeleteMock).toHaveBeenCalledWith({
      where: { id: "save-1" },
    });
  });
});