import { NextResponse } from "next/server";

import { enviarCorreoRestablecimiento } from "@/features/auth/correo-restablecimiento";
import {
  DURACION_TOKEN_MINUTOS,
  generarTokenRestablecimiento,
  hashearTokenRestablecimiento,
} from "@/features/auth/restablecimiento";
import { forgotPasswordSchema } from "@/features/auth/validation";
import { prisma } from "@/lib/db";

const MENSAJE_GENERICO =
  "Si existe una cuenta asociada a ese correo, recibirás un enlace para restablecer tu contraseña.";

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

  const validacion = forgotPasswordSchema.safeParse(body);
  if (!validacion.success) {
    return NextResponse.json(
      { error: validacion.error.issues[0]?.message ?? "Datos no válidos." },
      { status: 400 },
    );
  }

  const { email } = validacion.data;

  try {
    const usuario = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        displayName: true,
      },
    });

    if (!usuario) {
      return NextResponse.json({ ok: true, message: MENSAJE_GENERICO });
    }

    const token = generarTokenRestablecimiento();
    const tokenHash = hashearTokenRestablecimiento(token);
    const expiresAt = new Date(
      Date.now() + DURACION_TOKEN_MINUTOS * 60 * 1000,
    );

    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({
        where: { userId: usuario.id, usedAt: null },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: usuario.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    try {
      await enviarCorreoRestablecimiento({
        to: usuario.email,
        displayName: usuario.displayName,
        token,
        expiresInMinutes: DURACION_TOKEN_MINUTOS,
      });
    } catch (error) {
      await prisma.passwordResetToken
        .deleteMany({ where: { tokenHash } })
        .catch(() => {});
      throw error;
    }

    return NextResponse.json({ ok: true, message: MENSAJE_GENERICO });
  } catch (error) {
    console.error("Error al solicitar restablecimiento de contraseña:", error);
    return NextResponse.json(
      {
        error:
          "No se ha podido procesar la solicitud en este momento. Inténtalo de nuevo más tarde.",
      },
      { status: 500 },
    );
  }
}