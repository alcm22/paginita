import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { compare, hash } from "bcryptjs";
import { z } from "zod";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

const esquemaContrasena = z.object({
  actual: z.string().min(1, "Debes introducir tu contraseña actual."),
  nueva: z
    .string()
    .min(10, "La nueva contraseña debe tener al menos 10 caracteres.")
    .max(128, "La nueva contraseña no puede superar los 128 caracteres."),
});

export async function PATCH(request: Request) {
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

  const validacion = esquemaContrasena.safeParse(body);
  if (!validacion.success) {
    return NextResponse.json(
      { error: validacion.error.issues[0]?.message ?? "Datos no válidos." },
      { status: 400 },
    );
  }

  const { actual, nueva } = validacion.data;

  if (actual === nueva) {
    return NextResponse.json(
      { error: "La nueva contraseña debe ser distinta a la actual." },
      { status: 400 },
    );
  }

  try {
    const usuario = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, passwordHash: true },
    });

    if (!usuario) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 },
      );
    }

    const coincide = await compare(actual, usuario.passwordHash);
    if (!coincide) {
      return NextResponse.json(
        { error: "La contraseña actual no es correcta." },
        { status: 400 },
      );
    }

    const nuevoHash = await hash(nueva, 12);

    await prisma.user.update({
      where: { id: session.user.id },
      data: { passwordHash: nuevoHash },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error al cambiar contraseña:", error);
    return NextResponse.json(
      { error: "No se ha podido cambiar la contraseña." },
      { status: 500 },
    );
  }
}