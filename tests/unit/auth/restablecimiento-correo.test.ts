import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { emailsSendMock, resendCtorMock } = vi.hoisted(() => ({
  emailsSendMock: vi.fn(),
  resendCtorMock: vi.fn(),
}));

vi.mock("resend", () => ({
  Resend: class ResendMock {
    emails = {
      send: emailsSendMock,
    };

    constructor(apiKey?: string) {
      resendCtorMock(apiKey);
    }
  },
}));

import {
  construirCorreoRestablecimiento,
  enviarCorreoRestablecimiento,
  obtenerUrlBase,
} from "@/features/auth/correo-restablecimiento";
import {
  generarTokenRestablecimiento,
  hashearTokenRestablecimiento,
} from "@/features/auth/restablecimiento";

describe("utilidades de restablecimiento y correo", () => {
  const envOriginal = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...envOriginal };
  });

  afterEach(() => {
    process.env = { ...envOriginal };
  });

  it("genera tokens hexadecimales únicos y los hashea con SHA-256", () => {
    const tokenA = generarTokenRestablecimiento();
    const tokenB = generarTokenRestablecimiento();

    expect(tokenA).toMatch(/^[a-f0-9]{64}$/);
    expect(tokenB).toMatch(/^[a-f0-9]{64}$/);
    expect(tokenA).not.toBe(tokenB);

    const hash1 = hashearTokenRestablecimiento(tokenA);
    const hash2 = hashearTokenRestablecimiento(tokenA);

    expect(hash1).toMatch(/^[a-f0-9]{64}$/);
    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(tokenA);
  });

  it("construye el enlace usando NEXTAUTH_URL sin barra final", () => {
    process.env.NEXTAUTH_URL = "https://paginita.ejemplo/";
    expect(obtenerUrlBase()).toBe("https://paginita.ejemplo");

    const correo = construirCorreoRestablecimiento({
      displayName: '<script>alert("x")</script>',
      token: "token+prueba",
      expiresInMinutes: 60,
    });

    expect(correo.enlace).toBe(
      "https://paginita.ejemplo/restablecer-contrasena?token=token%2Bprueba",
    );
    expect(correo.html).not.toContain("<script>");
    expect(correo.html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    expect(correo.text).toContain(correo.enlace);
  });

  it("lanza error si falta RESEND_API_KEY", async () => {
    delete process.env.RESEND_API_KEY;

    await expect(
      enviarCorreoRestablecimiento({
        to: "ana@ejemplo.com",
        displayName: "Ana",
        token: "abc",
      }),
    ).rejects.toThrow("RESEND_API_KEY");
    expect(emailsSendMock).not.toHaveBeenCalled();
  });

  it("envía el correo con Resend cuando está configurado", async () => {
    process.env.RESEND_API_KEY = "re_test_123";
    process.env.RESEND_FROM_EMAIL = "Paginita <hola@paginita.test>";
    process.env.NEXTAUTH_URL = "http://localhost:3000";
    emailsSendMock.mockResolvedValue({ data: { id: "email-1" }, error: null });

    const resultado = await enviarCorreoRestablecimiento({
      to: "ana@ejemplo.com",
      displayName: "Ana",
      token: "tok-123",
    });

    expect(resultado).toEqual({ id: "email-1" });
    expect(resendCtorMock).toHaveBeenCalledWith("re_test_123");
    expect(emailsSendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "Paginita <hola@paginita.test>",
        to: "ana@ejemplo.com",
        subject: "Restablece tu contraseña en Paginita",
      }),
    );
  });

  it("lanza error si Resend devuelve un fallo", async () => {
    process.env.RESEND_API_KEY = "re_test_123";
    emailsSendMock.mockResolvedValue({
      data: null,
      error: { message: "Dominio no verificado" },
    });

    await expect(
      enviarCorreoRestablecimiento({
        to: "ana@ejemplo.com",
        displayName: "Ana",
        token: "tok-123",
      }),
    ).rejects.toThrow("Dominio no verificado");
  });
});