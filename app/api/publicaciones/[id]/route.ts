import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { borrarImagenBlob } from "@/features/imagenes/borrar-blob";
import { notificarMenciones } from "@/features/notificaciones/menciones";

const esquemaEdicion = z
  .object({
    content: z
      .string()
      .trim()
      .max(5000, "El contenido no puede superar los 5000 caracteres.")
      .default(""),
    imageUrl: z
      .string()
      .trim()
      .url("La imagen debe ser una URL válida.")
      .optional()
      .nullable()
      .or(z.literal("")),
  })
  .refine(
    (data) => data.content.length > 0 || Boolean(data.imageUrl),
    {
      message: "La publicación debe tener texto o una imagen.",
      path: ["content"],
    },
  );

type ContextoRuta = {
  params: Promise<{ id: string }>;
};

// EDITAR PUBLICACIÓN
export async function PATCH(request: Request, context: ContextoRuta) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  const { id: postId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la petición no es JSON válido." },
      { status: 400 },
    );
  }

  const validacion = esquemaEdicion.safeParse(body);
  if (!validacion.success) {
    return NextResponse.json(
      { error: validacion.error.issues[0]?.message ?? "Contenido no válido." },
      { status: 400 },
    );
  }

  try {
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true, content: true, imageUrl: true },
    });

    if (!post) {
      return NextResponse.json(
        { error: "La publicación no existe." },
        { status: 404 },
      );
    }

    if (post.authorId !== session.user.id) {
      return NextResponse.json(
        { error: "No tienes permiso para editar esta publicación." },
        { status: 403 },
      );
    }

    const publicacionActualizada = await prisma.post.update({
      where: { id: postId },
      data: {
        content: validacion.data.content,
        ...(validacion.data.imageUrl !== undefined
          ? { imageUrl: validacion.data.imageUrl ? validacion.data.imageUrl : null }
          : {}),
      },
      select: {
        id: true,
        content: true,
        imageUrl: true,
        updatedAt: true,
      },
    });

    if (
      validacion.data.imageUrl !== undefined &&
      post.imageUrl &&
      post.imageUrl !== publicacionActualizada.imageUrl
    ) {
      await borrarImagenBlob(post.imageUrl);
    }

    await notificarMenciones({
      texto: publicacionActualizada.content,
      textoAnterior: post.content,
      actorId: session.user.id,
      publicacionId: publicacionActualizada.id,
    });

    return NextResponse.json(publicacionActualizada);
  } catch (error) {
    console.error("Error al actualizar la publicación:", error);
    return NextResponse.json(
      { error: "No se ha podido actualizar la publicación." },
      { status: 500 },
    );
  }
}

// ELIMINAR PUBLICACIÓN
export async function DELETE(_request: Request, context: ContextoRuta) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  const { id: postId } = await context.params;

  try {
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true, content: true, imageUrl: true },
    });

    if (!post) {
      return NextResponse.json(
        { error: "La publicación no existe." },
        { status: 404 },
      );
    }

    if (post.authorId !== session.user.id) {
      return NextResponse.json(
        { error: "No tienes permiso para eliminar esta publicación." },
        { status: 403 },
      );
    }

    await prisma.post.delete({
      where: { id: postId },
    });

    if (post.imageUrl) {
      await borrarImagenBlob(post.imageUrl);
    }

    return NextResponse.json({
      ok: true,
      message: "Publicación eliminada correctamente.",
    });
  } catch (error) {
    console.error("Error al eliminar la publicación:", error);
    return NextResponse.json(
      { error: "No se ha podido eliminar la publicación." },
      { status: 500 },
    );
  }
}