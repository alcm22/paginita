import { z } from "zod";

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "El nombre visible debe tener al menos 2 caracteres.")
    .max(60, "El nombre visible no puede superar los 60 caracteres."),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9_]{3,30}$/,
      "El nombre de usuario debe tener entre 3 y 30 caracteres (letras, números o _).",
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Introduce un correo electrónico válido."),
  password: z
    .string()
    .min(10, "La contraseña debe tener al menos 10 caracteres.")
    .max(128, "La contraseña no puede superar los 128 caracteres."),
  allowMessagesFrom: z.enum(["EVERYONE", "FRIENDS"]).default("EVERYONE"),
});

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "El nombre para mostrar no puede estar vacío.")
    .max(50, "El nombre no puede superar los 50 caracteres."),
  bio: z
    .string()
    .trim()
    .max(280, "La biografía no puede superar los 280 caracteres.")
    .optional()
    .nullable(),
  avatarUrl: z
    .string()
    .trim()
    .url("El avatar debe ser una URL válida (ej. https://...).")
    .optional()
    .nullable()
    .or(z.literal("")),
  allowMessagesFrom: z
    .enum(["EVERYONE", "FRIENDS"], {
      message: "La preferencia de mensajes debe ser EVERYONE o FRIENDS.",
    })
    .optional(),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Introduce un correo electrónico válido."),
});

export const resetPasswordSchema = z.object({
  token: z
    .string()
    .trim()
    .min(1, "El enlace de recuperación no es válido."),
  password: z
    .string()
    .min(10, "La nueva contraseña debe tener al menos 10 caracteres.")
    .max(128, "La nueva contraseña no puede superar los 128 caracteres."),
});
