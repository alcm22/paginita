import { createHash, randomBytes } from "node:crypto";

export const DURACION_TOKEN_MINUTOS = 60;

export function generarTokenRestablecimiento(): string {
  return randomBytes(32).toString("hex");
}

export function hashearTokenRestablecimiento(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}