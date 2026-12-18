import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getServerSessionMock,
  requestFindUniqueMock,
  requestDeleteMock,
  friendshipUpsertMock,
  userBlockFindManyMock,
  transactionMock,
} = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  requestFindUniqueMock: vi.fn(),
  requestDeleteMock: vi.fn(),
  friendshipUpsertMock: vi.fn(),
  userBlockFindManyMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("next-auth", () => ({
  getServerSession: getServerSessionMock,
}));

vi.mock("@/lib/auth", () => ({
  authOptions: {},
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    friendRequest: {
      findUnique: requestFindUniqueMock,
    },
    userBlock: {
      findMany: userBlockFindManyMock,
    },
    $transaction: transactionMock,
  },
}));

import { POST } from "../../../app/api/amigos/solicitudes/[id]/aceptar/route";

describe("POST /api/amigos/solicitudes/[id]/aceptar", () => {
  const context = { params: Promise.resolve({ id: "sol-1" }) };

  beforeEach(() => {
    vi.clearAllMocks();
    userBlockFindManyMock.mockResolvedValue([]);
    transactionMock.mockImplementation(async (callback) =>
      callback({
        friendship: { upsert: friendshipUpsertMock },
        friendRequest: { delete: requestDeleteMock },
      }),
    );
  });

  it("acepta la solicitud dentro de una transacción", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-b" } });
    requestFindUniqueMock.mockResolvedValue({
      id: "sol-1",
      senderId: "user-a",
      receiverId: "user-b",
    });
    friendshipUpsertMock.mockResolvedValue({ id: "amistad-1" });
    requestDeleteMock.mockResolvedValue({ id: "sol-1" });

    const res = await POST(new Request("http://localhost", { method: "POST" }), context);

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      id: "amistad-1",
      message: "Solicitud de amistad aceptada.",
    });
    expect(transactionMock).toHaveBeenCalledTimes(1);
    expect(friendshipUpsertMock).toHaveBeenCalledWith({
      where: { userAId_userBId: { userAId: "user-a", userBId: "user-b" } },
      update: {},
      create: { userAId: "user-a", userBId: "user-b" },
    });
    expect(requestDeleteMock).toHaveBeenCalledWith({ where: { id: "sol-1" } });
  });

  it("devuelve 403 si existe un bloqueo entre ambos usuarios", async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: "user-b" } });
    requestFindUniqueMock.mockResolvedValue({
      id: "sol-1",
      senderId: "user-a",
      receiverId: "user-b",
    });
    userBlockFindManyMock.mockResolvedValue([
      { blockerId: "user-b", blockedId: "user-a" },
    ]);

    const res = await POST(new Request("http://localhost", { method: "POST" }), context);

    expect(res.status).toBe(403);
    expect(transactionMock).not.toHaveBeenCalled();
  });
});
