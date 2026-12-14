import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { crearNotificacion } from "@/features/notificaciones/crear-notificacion";
import { existeBloqueoEntre } from "@/features/bloqueos/consultar-bloqueos";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  const body = await request.json();
  const receiverId = body.receiverId;

  if (typeof receiverId !== "string" || receiverId.length === 0) {
    return NextResponse.json(
      { error: "El destinatario no es válido." },
      { status: 400 },
    );
  }

  if (receiverId === session.user.id) {
    return NextResponse.json(
      { error: "No puedes enviarte una solicitud a ti mismo." },
      { status: 400 },
    );
  }

  const receiver = await prisma.user.findUnique({
    where: {
      id: receiverId,
    },
  });

  if (!receiver) {
    return NextResponse.json(
      { error: "El usuario no existe." },
      { status: 404 },
    );
  }

  const bloqueo = await existeBloqueoEntre(session.user.id, receiverId);
  if (bloqueo.bloqueadoPorMi || bloqueo.meHaBloqueado) {
    return NextResponse.json(
      { error: "No puedes enviar una solicitud de amistad a este usuario." },
      { status: 403 },
    );
  }

  const [userAId, userBId] = [session.user.id, receiverId].sort();

  const existingFriendship = await prisma.friendship.findUnique({
    where: {
      userAId_userBId: {
        userAId,
        userBId,
      },
    },
  });

  if (existingFriendship) {
    return NextResponse.json(
      { error: "Ya sois amigos." },
      { status: 409 },
    );
  }

  const existingRequest = await prisma.friendRequest.findUnique({
    where: {
      senderId_receiverId: {
        senderId: session.user.id,
        receiverId,
      },
    },
  });

  const incomingRequest = await prisma.friendRequest.findUnique({
    where: {
      senderId_receiverId: {
        senderId: receiverId,
        receiverId: session.user.id,
      },
    },
  });

  if (incomingRequest) {
    return NextResponse.json(
      {
        error: "Esta persona ya te ha enviado una solicitud de amistad.",
      },
      { status: 409 },
    );
  }

  if (existingRequest) {
    return NextResponse.json(
      { error: "Ya existe una solicitud pendiente." },
      { status: 409 },
    );
  }

  const friendRequest = await prisma.friendRequest.create({
    data: {
      senderId: session.user.id,
      receiverId,
    },
  });

  // Notificar al usuario que ha recibido una solicitud de amistad
  await crearNotificacion({
    usuarioDestinoId: receiverId,
    actorId: session.user.id,
    tipo: "FRIEND_REQUEST",
  });

  return NextResponse.json(
    {
      id: friendRequest.id,
      message: "Solicitud de amistad enviada.",
    },
    { status: 201 },
  );
}

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  const requests = await prisma.friendRequest.findMany({
    where: {
      receiverId: session.user.id,
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      sender: {
        select: {
          id: true,
          displayName: true,
          username: true,
          avatarUrl: true,
        },
      },
    },
  });

  return NextResponse.json(requests);
}