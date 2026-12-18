import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { existeBloqueoEntre } from "@/features/bloqueos/consultar-bloqueos";

type ContextoRuta = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: ContextoRuta) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión para guardar publicaciones." },
      { status: 401 },
    );
  }

  const { id: postId } = await context.params;
  const userId = session.user.id;

  try {
    const publicacion = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true },
    });

    if (!publicacion) {
      return NextResponse.json(
        { error: "La publicación no existe." },
        { status: 404 },
      );
    }

    if (publicacion.authorId && publicacion.authorId !== userId) {
      const bloqueo = await existeBloqueoEntre(userId, publicacion.authorId);
      if (bloqueo.bloqueadoPorMi || bloqueo.meHaBloqueado) {
        return NextResponse.json(
          { error: "No puedes guardar esta publicación." },
          { status: 403 },
        );
      }
    }

    const yaGuardado = await prisma.savedPost.findUnique({
      where: {
        userId_postId: { userId, postId },
      },
      select: { id: true },
    });

    if (yaGuardado) {
      await prisma.savedPost.delete({
        where: { id: yaGuardado.id },
      });
      return NextResponse.json({ saved: false });
    }

    await prisma.savedPost.create({
      data: { userId, postId },
    });

    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("Error al guardar publicación:", error);
    return NextResponse.json(
      { error: "No se ha podido actualizar el guardado." },
      { status: 500 },
    );
  }
}