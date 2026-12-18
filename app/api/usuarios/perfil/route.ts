import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { profileSchema } from "@/features/auth/validation";
import { borrarImagenBlob } from "@/features/imagenes/borrar-blob";

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión para editar tu perfil." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la petición no contiene JSON válido." },
      { status: 400 },
    );
  }

  const validacion = profileSchema.safeParse(body);
  if (!validacion.success) {
    return NextResponse.json(
      { error: validacion.error.issues[0]?.message ?? "Datos de perfil no válidos." },
      { status: 400 },
    );
  }

  try {
    const usuarioPrevio = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { avatarUrl: true },
    });

    const usuarioActualizado = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        displayName: validacion.data.displayName,
        bio: validacion.data.bio ? validacion.data.bio : null,
        avatarUrl: validacion.data.avatarUrl ? validacion.data.avatarUrl : null,
        ...(validacion.data.allowMessagesFrom !== undefined
          ? { allowMessagesFrom: validacion.data.allowMessagesFrom }
          : {}),
      },
      select: {
        id: true,
        displayName: true,
        username: true,
        avatarUrl: true,
        bio: true,
        allowMessagesFrom: true,
      },
    });

    if (
      usuarioPrevio?.avatarUrl &&
      usuarioPrevio.avatarUrl !== usuarioActualizado.avatarUrl
    ) {
      await borrarImagenBlob(usuarioPrevio.avatarUrl);
    }

    return NextResponse.json(usuarioActualizado);
  } catch (error) {
    console.error("Error al actualizar perfil:", error);
    return NextResponse.json(
      { error: "No se ha podido actualizar el perfil." },
      { status: 500 },
    );
  }
}