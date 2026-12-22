import { Resend } from "resend";

const MINUTOS_CADUCIDAD_DEFECTO = 60;

interface DatosCorreoRestablecimiento {
  to: string;
  displayName: string;
  token: string;
  expiresInMinutes?: number;
}

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function obtenerUrlBase(): string {
  const url =
    process.env.NEXTAUTH_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";

  return url.replace(/\/+$/, "");
}

export function construirEnlaceRestablecimiento(token: string): string {
  return `${obtenerUrlBase()}/restablecer-contrasena?token=${encodeURIComponent(token)}`;
}

export function construirCorreoRestablecimiento({
  displayName,
  token,
  expiresInMinutes = MINUTOS_CADUCIDAD_DEFECTO,
}: Omit<DatosCorreoRestablecimiento, "to">) {
  const enlace = construirEnlaceRestablecimiento(token);
  const nombreSeguro = escaparHtml(displayName.trim() || "hola");
  const enlaceSeguro = escaparHtml(enlace);

  const subject = "Restablece tu contraseña en Paginita";

  const text = [
    `Hola, ${displayName.trim() || "usuario"}:`,
    "",
    "Hemos recibido una solicitud para restablecer tu contraseña en Paginita.",
    `Abre el siguiente enlace (caduca en ${expiresInMinutes} minutos):`,
    enlace,
    "",
    "Si no solicitaste este cambio, puedes ignorar este correo. Tu contraseña seguirá siendo la misma.",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:24px 12px;background-color:#f2f6f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#14241b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background-color:#ffffff;border:1px solid #d7e3da;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="background-color:#122b1e;padding:20px 24px;">
          <span style="font-size:20px;font-weight:700;color:#ecfdf5;letter-spacing:-0.01em;">Paginita</span>
        </td>
      </tr>
      <tr>
        <td style="padding:28px 24px;">
          <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#122b1e;">
            Restablecer contraseña
          </h1>
          <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#273b30;">
            Hola, <strong>${nombreSeguro}</strong>:
          </p>
          <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#273b30;">
            Hemos recibido una solicitud para cambiar tu contraseña. Pulsa el botón de abajo para elegir una nueva. Este enlace caduca en <strong>${expiresInMinutes} minutos</strong> y solo se puede usar una vez.
          </p>
          <p style="margin:0 0 24px;text-align:center;">
            <a href="${enlaceSeguro}" style="display:inline-block;padding:12px 24px;background-color:#1d4d35;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;border-radius:8px;">
              Crear nueva contraseña
            </a>
          </p>
          <p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#4b6355;">
            Si el botón no funciona, copia y pega este enlace en tu navegador:
          </p>
          <p style="margin:0 0 20px;font-size:12px;line-height:1.5;word-break:break-all;color:#1d4d35;">
            <a href="${enlaceSeguro}" style="color:#1d4d35;">${enlaceSeguro}</a>
          </p>
          <hr style="border:none;border-top:1px solid #e3ece5;margin:20px 0;" />
          <p style="margin:0;font-size:12px;line-height:1.5;color:#5a7264;">
            Si no has solicitado este cambio, ignora este correo. Tu contraseña actual no se modificará.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text, enlace };
}

export async function enviarCorreoRestablecimiento({
  to,
  displayName,
  token,
  expiresInMinutes = MINUTOS_CADUCIDAD_DEFECTO,
}: DatosCorreoRestablecimiento): Promise<{ id?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("RESEND_API_KEY no está configurada");
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || "Paginita <onboarding@resend.dev>";

  const { subject, html, text } = construirCorreoRestablecimiento({
    displayName,
    token,
    expiresInMinutes,
  });

  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send({
    from,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(`Error al enviar correo con Resend: ${error.message}`);
  }

  return { id: data?.id };
}