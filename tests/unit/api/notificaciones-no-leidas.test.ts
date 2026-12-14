import { beforeEach, describe, expect, it, vi } from "vitest";

const { getServerSessionMock, notificationCountMock } = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  notificationCountMock: vi.fn(),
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
      count: notificationCountMock,
    },
  },
}));

import { GET } from "../../../app/api/notificaciones/no-leidas/route";

describe("GET /api/notificaciones/no-leidas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devuelve 401 si no hay sesión", async () => {
    getServerSessionMock.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(401);
  });

  it("devuelve el total de notificaciones sin leer", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-1" } });
    notificationCountMock.mockResolvedValue(3);

    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ totalNoLeidos: 3 });
    expect(notificationCountMock).toHaveBeenCalledWith({
      where: { userId: "user-1", read: false },
    });
  });
});