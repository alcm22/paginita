import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getServerSessionMock,
  notificationFindUniqueMock,
  notificationUpdateMock,
} = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  notificationFindUniqueMock: vi.fn(),
  notificationUpdateMock: vi.fn(),
}));

vi.mock("next-auth", () => ({
  getServerSession: getServerSessionMock,
}));

vi.mock("@/lib/auth", () => ({
  authOptions: {},
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    notification: {
      findUnique: notificationFindUniqueMock,
      update: notificationUpdateMock,
    },
  },
}));

import { POST } from "../../../app/api/notificaciones/[id]/leer/route";

describe("POST /api/notificaciones/[id]/leer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve 401 si no hay sesión", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const response = await POST(
      new Request("http://localhost/api/notificaciones/notif-1/leer", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "notif-1" }) },
    );

    expect(response.status).toBe(401);
  });

  it("devuelve 404 si la notificación no existe o pertenece a otro usuario", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    notificationFindUniqueMock.mockResolvedValue({
      id: "notif-1",
      userId: "otro-usuario",
      read: false,
    });

    const response = await POST(
      new Request("http://localhost/api/notificaciones/notif-1/leer", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "notif-1" }) },
    );

    expect(response.status).toBe(404);
    expect(notificationUpdateMock).not.toHaveBeenCalled();
  });

  it("marca una notificación sin leer como leída", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    notificationFindUniqueMock.mockResolvedValue({
      id: "notif-1",
      userId: "user-1",
      read: false,
    });
    notificationUpdateMock.mockResolvedValue({ id: "notif-1", read: true });

    const response = await POST(
      new Request("http://localhost/api/notificaciones/notif-1/leer", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "notif-1" }) },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(notificationUpdateMock).toHaveBeenCalledWith({
      where: { id: "notif-1" },
      data: { read: true },
    });
  });

  it("devuelve 200 sin volver a actualizar si ya estaba leída", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    notificationFindUniqueMock.mockResolvedValue({
      id: "notif-1",
      userId: "user-1",
      read: true,
    });

    const response = await POST(
      new Request("http://localhost/api/notificaciones/notif-1/leer", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "notif-1" }) },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(notificationUpdateMock).not.toHaveBeenCalled();
  });
});