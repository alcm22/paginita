import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { existeBloqueoEntre } from "@/features/bloqueos/consultar-bloqueos";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  const { id } = await params;

  const friendRequest = await prisma.friendRequest.findUnique({
    where: {
      id,
    },
  });

  if (!friendRequest) {
    return NextResponse.json(
      { error: "La solicitud no existe." },
      { status: 404 },
    );
  }

  if (friendRequest.receiverId !== session.user.id) {
    return NextResponse.json(
      { error: "No puedes aceptar esta solicitud." },
      { status: 403 },
    );
  }

  const bloqueo = await existeBloqueoEntre(
    friendRequest.senderId,
    friendRequest.receiverId,
  );
  if (bloqueo.bloqueadoPorMi || bloqueo.meHaBloqueado) {
    return NextResponse.json(
      { error: "No puedes aceptar la solicitud debido a un bloqueo." },
      { status: 403 },
    );
  }

  const [userAId, userBId] = [
    friendRequest.senderId,
    friendRequest.receiverId,
  ].sort();

  const friendship = await prisma.$transaction(async (tx) => {
    const creada = await tx.friendship.upsert({
      where: {
        userAId_userBId: {
          userAId,
          userBId,
        },
      },
      update: {},
      create: {
        userAId,
        userBId,
      },
    });

    await tx.friendRequest.delete({
      where: {
        id: friendRequest.id,
      },
    });

    return creada;
  });

  return NextResponse.json(
    {
      id: friendship.id,
      message: "Solicitud de amistad aceptada.",
    },
    { status: 201 },
  );
}
