import { NextResponse } from "next/server";
import { hash } from "bcryptjs";

import { hashearTokenRestablecimiento } from "@/features/auth/restablecimiento";
import { resetPasswordSchema } from "@/features/auth/validation";
import { prisma } from "@/lib/db";

const MENSAJE_TOKEN_INVALIDO =
  "El enlace de recuperación no es válido o ha caducado.";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la petición no es JSON válido." },
      { status: 400 },
    );
  }

  const validacion = resetPasswordSchema.safeParse(body);
  if (!validacion.success) {
    return NextResponse.json(
      { error: validacion.error.issues[0]?.message ?? "Datos no válidos." },
      { status: 400 },
    );
  }

  const { token, password } = validacion.data;

  try {
    const tokenHash = hashearTokenRestablecimiento(token);
    const ahora = new Date();

    const registro = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        usedAt: true,
      },
    });

    if (!registro || registro.usedAt !== null || registro.expiresAt <= ahora) {
      return NextResponse.json(
        { error: MENSAJE_TOKEN_INVALIDO },
        { status: 400 },
      );
    }

    const nuevoHash = await hash(password, 12);

    const completado = await prisma.$transaction(async (tx) => {
      const reclamado = await tx.passwordResetToken.updateMany({
        where: {
          id: registro.id,
          usedAt: null,
          expiresAt: { gt: ahora },
        },
        data: { usedAt: ahora },
      });

      if (reclamado.count !== 1) {
        return false;
      }

      await tx.user.update({
        where: { id: registro.userId },
        data: { passwordHash: nuevoHash },
      });

      await tx.passwordResetToken.deleteMany({
        where: {
          userId: registro.userId,
          usedAt: null,
        },
      });

      return true;
    });

    if (!completado) {
      return NextResponse.json(
        { error: MENSAJE_TOKEN_INVALIDO },
        { status: 400 },
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Tu contraseña se ha actualizado correctamente.",
    });
  } catch (error) {
    console.error("Error al restablecer contraseña:", error);
    return NextResponse.json(
      { error: "No se ha podido restablecer la contraseña." },
      { status: 500 },
    );
  }
}