import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

const esquemaBloqueo = z.object({
  usuarioId: z.string().trim().min(1, "Falta el identificador del usuario."),
});

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la petición no es JSON válido." },
      { status: 400 },
    );
  }

  const validacion = esquemaBloqueo.safeParse(body);
  if (!validacion.success) {
    return NextResponse.json(
      { error: validacion.error.issues[0]?.message ?? "Datos no válidos." },
      { status: 400 },
    );
  }

  const blockerId = session.user.id;
  const blockedId = validacion.data.usuarioId;

  if (blockerId === blockedId) {
    return NextResponse.json(
      { error: "No puedes bloquearte a ti mismo." },
      { status: 400 },
    );
  }

  try {
    const objetivo = await prisma.user.findUnique({
      where: { id: blockedId },
      select: { id: true },
    });

    if (!objetivo) {
      return NextResponse.json(
        { error: "El usuario no existe." },
        { status: 404 },
      );
    }

    await prisma.userBlock.upsert({
      where: {
        blockerId_blockedId: { blockerId, blockedId },
      },
      update: {},
      create: { blockerId, blockedId },
    });

    await Promise.all([
      prisma.friendship.deleteMany({
        where: {
          OR: [
            { userAId: blockerId, userBId: blockedId },
            { userAId: blockedId, userBId: blockerId },
          ],
        },
      }),
      prisma.friendRequest.deleteMany({
        where: {
          OR: [
            { senderId: blockerId, receiverId: blockedId },
            { senderId: blockedId, receiverId: blockerId },
          ],
        },
      }),
    ]);

    return NextResponse.json({ blocked: true }, { status: 201 });
  } catch (error) {
    console.error("Error al bloquear usuario:", error);
    return NextResponse.json(
      { error: "No se ha podido bloquear al usuario." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la petición no es JSON válido." },
      { status: 400 },
    );
  }

  const validacion = esquemaBloqueo.safeParse(body);
  if (!validacion.success) {
    return NextResponse.json(
      { error: validacion.error.issues[0]?.message ?? "Datos no válidos." },
      { status: 400 },
    );
  }

  try {
    await prisma.userBlock.deleteMany({
      where: {
        blockerId: session.user.id,
        blockedId: validacion.data.usuarioId,
      },
    });

    return NextResponse.json({ blocked: false });
  } catch (error) {
    console.error("Error al desbloquear usuario:", error);
    return NextResponse.json(
      { error: "No se ha podido desbloquear al usuario." },
      { status: 500 },
    );
  }
}