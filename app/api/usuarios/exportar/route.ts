import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  const usuarioId = session.user.id;

  try {
    const usuario = await prisma.user.findUnique({
      where: { id: usuarioId },
      select: {
        id: true,
        email: true,
        displayName: true,
        username: true,
        avatarUrl: true,
        bio: true,
        allowMessagesFrom: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!usuario) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 },
      );
    }

    const [
      publicaciones,
      comentarios,
      respuestas,
      meGusta,
      guardados,
      amistades,
      bloqueados,
      conversaciones,
    ] = await Promise.all([
      prisma.post.findMany({
        where: { authorId: usuarioId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          content: true,
          imageUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.comment.findMany({
        where: { authorId: usuarioId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          content: true,
          postId: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.commentReply.findMany({
        where: { authorId: usuarioId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          content: true,
          commentId: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.postLike.findMany({
        where: { userId: usuarioId },
        orderBy: { createdAt: "desc" },
        select: {
          postId: true,
          createdAt: true,
        },
      }),
      prisma.savedPost.findMany({
        where: { userId: usuarioId },
        orderBy: { createdAt: "desc" },
        select: {
          postId: true,
          createdAt: true,
        },
      }),
      prisma.friendship.findMany({
        where: {
          OR: [{ userAId: usuarioId }, { userBId: usuarioId }],
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          userA: { select: { id: true, username: true, displayName: true } },
          userB: { select: { id: true, username: true, displayName: true } },
        },
      }),
      prisma.userBlock.findMany({
        where: { blockerId: usuarioId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          blocked: { select: { username: true, displayName: true } },
        },
      }),
      prisma.conversation.findMany({
        where: {
          OR: [{ userAId: usuarioId }, { userBId: usuarioId }],
        },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          userA: { select: { id: true, username: true, displayName: true } },
          userB: { select: { id: true, username: true, displayName: true } },
          messages: {
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              content: true,
              imageUrl: true,
              createdAt: true,
              sender: { select: { username: true } },
            },
          },
        },
      }),
    ]);

    const payload = {
      exportadoEn: new Date().toISOString(),
      usuario,
      publicaciones,
      comentarios,
      respuestas,
      meGusta,
      guardados,
      amistades: amistades.map((a) => {
        const otro = a.userA.id === usuarioId ? a.userB : a.userA;
        return {
          id: a.id,
          desde: a.createdAt,
          usuario: {
            username: otro.username,
            displayName: otro.displayName,
          },
        };
      }),
      bloqueados: bloqueados.map((b) => ({
        id: b.id,
        desde: b.createdAt,
        usuario: b.blocked,
      })),
      conversaciones: conversaciones.map((c) => {
        const otro = c.userA.id === usuarioId ? c.userB : c.userA;
        return {
          id: c.id,
          con: {
            username: otro.username,
            displayName: otro.displayName,
          },
          mensajes: c.messages.map((m) => ({
            id: m.id,
            autor: m.sender.username,
            contenido: m.content,
            imagenUrl: m.imageUrl,
            creadoEn: m.createdAt,
          })),
        };
      }),
    };

    const nombreLimpio =
      usuario.username.replace(/[^a-zA-Z0-9_-]/g, "") || "usuario";

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="paginita-datos-${nombreLimpio}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error al exportar los datos del usuario:", error);
    return NextResponse.json(
      { error: "No se han podido exportar tus datos." },
      { status: 500 },
    );
  }
}