import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { borrarImagenBlob } from "@/features/imagenes/borrar-blob";

type ContextoRuta = {
  params: Promise<{ mensajeId: string }>;
};

export async function DELETE(_request: Request, context: ContextoRuta) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  const { mensajeId } = await context.params;

  try {
    const mensaje = await prisma.message.findUnique({
      where: { id: mensajeId },
      select: {
        id: true,
        senderId: true,
        imageUrl: true,
      },
    });

    if (!mensaje) {
      return NextResponse.json(
        { error: "Mensaje no encontrado." },
        { status: 404 },
      );
    }

    if (mensaje.senderId !== session.user.id) {
      return NextResponse.json(
        { error: "No puedes eliminar mensajes de otra persona." },
        { status: 403 },
      );
    }

    await prisma.message.delete({
      where: { id: mensajeId },
    });

    if (mensaje.imageUrl) {
      await borrarImagenBlob(mensaje.imageUrl);
    }

    return NextResponse.json({ eliminado: true });
  } catch (error) {
    console.error("Error al eliminar mensaje:", error);
    return NextResponse.json(
      { error: "No se ha podido eliminar el mensaje." },
      { status: 500 },
    );
  }
}