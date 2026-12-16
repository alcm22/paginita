import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { compare } from "bcryptjs";
import { z } from "zod";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { borrarImagenBlob } from "@/features/imagenes/borrar-blob";

const esquemaEliminarCuenta = z.object({
  contrasena: z.string().min(1, "Debes introducir tu contraseña actual."),
});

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

  const validacion = esquemaEliminarCuenta.safeParse(body);
  if (!validacion.success) {
    return NextResponse.json(
      { error: validacion.error.issues[0]?.message ?? "Datos no válidos." },
      { status: 400 },
    );
  }

  try {
    const usuario = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        passwordHash: true,
        avatarUrl: true,
      },
    });

    if (!usuario) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 },
      );
    }

    const coincide = await compare(
      validacion.data.contrasena,
      usuario.passwordHash,
    );

    if (!coincide) {
      return NextResponse.json(
        { error: "La contraseña actual no es correcta." },
        { status: 400 },
      );
    }

    const [postsConImagen, mensajesConImagen] = await Promise.all([
      prisma.post.findMany({
        where: { authorId: session.user.id, imageUrl: { not: null } },
        select: { imageUrl: true },
      }),
      prisma.message.findMany({
        where: {
          imageUrl: { not: null },
          conversation: {
            OR: [{ userAId: session.user.id }, { userBId: session.user.id }],
          },
        },
        select: { imageUrl: true },
      }),
    ]);

    const urlsABorrar = new Set<string>();
    if (usuario.avatarUrl) {
      urlsABorrar.add(usuario.avatarUrl);
    }
    for (const post of postsConImagen) {
      if (post.imageUrl) {
        urlsABorrar.add(post.imageUrl);
      }
    }
    for (const mensaje of mensajesConImagen) {
      if (mensaje.imageUrl) {
        urlsABorrar.add(mensaje.imageUrl);
      }
    }

    await prisma.user.delete({
      where: { id: session.user.id },
    });

    if (urlsABorrar.size > 0) {
      await Promise.allSettled(
        Array.from(urlsABorrar, (url) => borrarImagenBlob(url)),
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error al eliminar la cuenta:", error);
    return NextResponse.json(
      { error: "No se ha podido eliminar la cuenta." },
      { status: 500 },
    );
  }
}