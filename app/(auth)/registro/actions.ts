"use server";

import { hash } from "bcryptjs";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/db";
import { registerSchema } from "@/features/auth/validation";

export type EstadoRegistro = {
  error: string | null;
  valores?: {
    displayName: string;
    username: string;
    email: string;
    allowMessagesFrom: "EVERYONE" | "FRIENDS";
  };
};

export async function registrarUsuario(
  _estadoAnterior: EstadoRegistro,
  formData: FormData,
): Promise<EstadoRegistro> {
  const bruto = {
    displayName: String(formData.get("displayName") ?? ""),
    username: String(formData.get("username") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    allowMessagesFrom: String(formData.get("allowMessagesFrom") ?? "EVERYONE"),
  };

  const valores = {
    displayName: bruto.displayName.trim(),
    username: bruto.username.trim().toLowerCase(),
    email: bruto.email.trim().toLowerCase(),
    allowMessagesFrom: (bruto.allowMessagesFrom === "FRIENDS"
      ? "FRIENDS"
      : "EVERYONE") as "EVERYONE" | "FRIENDS",
  };

  const parsed = registerSchema.safeParse(bruto);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Revisa los datos introducidos.",
      valores,
    };
  }

  const data = parsed.data;
  const existente = await prisma.user.findFirst({
    where: { OR: [{ email: data.email }, { username: data.username }] },
    select: { email: true, username: true },
  });

  if (existente) {
    const mensaje =
      existente.email === data.email
        ? "Ya existe una cuenta con ese correo."
        : "Ese nombre de usuario ya está en uso.";

    return {
      error: mensaje,
      valores,
    };
  }

  const { password, ...userData } = data;
  await prisma.user.create({
    data: { ...userData, passwordHash: await hash(password, 12) },
  });

  redirect("/acceso");
}
