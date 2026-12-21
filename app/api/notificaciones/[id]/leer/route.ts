import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const notificacionId = id.trim();

  if (!notificacionId) {
    return NextResponse.json(
      { error: "Notificación no válida." },
      { status: 400 },
    );
  }

  try {
    const notificacion = await prisma.notification.findUnique({
      where: { id: notificacionId },
      select: {
        id: true,
        userId: true,
        read: true,
      },
    });

    if (!notificacion || notificacion.userId !== session.user.id) {
      return NextResponse.json(
        { error: "Notificación no encontrada." },
        { status: 404 },
      );
    }

    if (!notificacion.read) {
      await prisma.notification.update({
        where: { id: notificacionId },
        data: { read: true },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error al marcar notificación como leída:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la notificación." },
      { status: 500 },
    );
  }
}