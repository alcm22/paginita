import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { expect, test, type Page } from "@playwright/test";

dotenv.config({ path: ".env.local" });

const marcaTiempo = Date.now();
const password = "ClaveSeguraE2E123!";

const usuarioA = {
  displayName: `E2E Usuario A ${marcaTiempo}`,
  username: `e2e_a_${marcaTiempo}`,
  email: `e2e_a_${marcaTiempo}@paginita.test`,
};

const usuarioB = {
  displayName: `E2E Usuario B ${marcaTiempo}`,
  username: `e2e_b_${marcaTiempo}`,
  email: `e2e_b_${marcaTiempo}@paginita.test`,
};

async function registrarYEntrar(
  page: Page,
  usuario: { displayName: string; username: string; email: string },
) {
  await page.goto("/registro");
  await page.locator('input[name="displayName"]').fill(usuario.displayName);
  await page.locator('input[name="username"]').fill(usuario.username);
  await page.locator('input[name="email"]').fill(usuario.email);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('select[name="allowMessagesFrom"]').selectOption("EVERYONE");
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page).toHaveURL(/\/acceso/, { timeout: 15_000 });

  await page.locator('input[name="email"]').fill(usuario.email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();

  await expect(page).toHaveURL(/\/inicio/, { timeout: 15_000 });
}

test.afterAll(async () => {
  if (!process.env.DATABASE_URL) return;

  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  });
  const prisma = new PrismaClient({ adapter });

  try {
    await prisma.user.deleteMany({
      where: {
        email: { in: [usuarioA.email, usuarioB.email] },
      },
    });
  } finally {
    await prisma.$disconnect();
  }
});

test("mensajería con leído/borrado, bloqueos, toasts y eliminación de cuenta", async ({
  browser,
}) => {
  test.setTimeout(90_000);

  const contextA = await browser.newContext();
  const contextB = await browser.newContext();

  try {
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    // 1. Registro y acceso de ambos usuarios
    await registrarYEntrar(pageA, usuarioA);
    await registrarYEntrar(pageB, usuarioB);

    // 2. Usuario A envía un mensaje a Usuario B
    await pageA.goto("/mensajes");
    await pageA
      .getByPlaceholder("Buscar usuario para escribir...")
      .fill(usuarioB.username);
    await pageA
      .getByRole("button", { name: new RegExp(`@${usuarioB.username}`) })
      .click();

    const textoMensaje = `Hola B desde E2E ${marcaTiempo}`;
    await pageA.getByPlaceholder("Escribe un mensaje...").fill(textoMensaje);
    await pageA.getByRole("button", { name: "Enviar", exact: true }).click();

    await expect(pageA.getByText(textoMensaje, { exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(pageA.getByText("· Enviado")).toBeVisible();

    // 3. Usuario B abre /mensajes y lee la conversación
    await pageB.goto("/mensajes");
    await pageB
      .getByRole("button", { name: new RegExp(usuarioA.displayName) })
      .click();
    await expect(
      pageB.getByText(textoMensaje, { exact: true }).first(),
    ).toBeVisible({ timeout: 15_000 });

    // 4. Usuario A recarga /mensajes, comprueba "· Leído" y elimina su mensaje
    await pageA.reload();
    await pageA
      .getByRole("button", { name: new RegExp(usuarioB.displayName) })
      .click();
    await expect(pageA.getByText("· Leído")).toBeVisible({ timeout: 15_000 });

    await pageA.getByRole("button", { name: "· Eliminar" }).click();
    const dialogoEliminarMensaje = pageA.getByRole("dialog", {
      name: "Eliminar mensaje",
    });
    await expect(dialogoEliminarMensaje).toBeVisible();
    await dialogoEliminarMensaje
      .getByRole("button", { name: "Eliminar", exact: true })
      .click();
    await expect(
      pageA.getByText(textoMensaje, { exact: true }),
    ).not.toBeVisible({ timeout: 15_000 });

    // 5. Bloqueo desde perfil y desbloqueo desde /configuracion
    await pageA.goto(`/perfil/${usuarioB.username}`);
    await pageA.getByRole("button", { name: "Bloquear", exact: true }).click();
    const dialogoBloquear = pageA.getByRole("dialog", {
      name: `Bloquear a ${usuarioB.displayName}`,
    });
    await expect(dialogoBloquear).toBeVisible();
    await dialogoBloquear
      .getByRole("button", { name: "Bloquear", exact: true })
      .click();
    await expect(
      pageA.getByRole("button", { name: "Desbloquear usuario" }),
    ).toBeVisible({ timeout: 15_000 });

    await pageA.goto("/configuracion");
    await expect(pageA.getByText(`@${usuarioB.username}`)).toBeVisible({
      timeout: 15_000,
    });
    await pageA
      .getByRole("button", { name: "Desbloquear", exact: true })
      .click();
    await expect(
      pageA.getByText("No tienes ningún usuario bloqueado."),
    ).toBeVisible({ timeout: 15_000 });

    // 6. Toast al guardar publicación en /inicio
    await pageA.goto("/inicio");
    const textoPost = `Post efímero E2E ${marcaTiempo}`;
    await pageA.locator("#contenido-publicacion").fill(textoPost);
    await pageA.getByRole("button", { name: "Publicar" }).click();

    const tarjeta = pageA
      .locator("article.tarjeta-publicacion")
      .filter({ hasText: textoPost })
      .first();
    await expect(tarjeta).toBeVisible({ timeout: 15_000 });

    await tarjeta.getByRole("button", { name: /Guardar/ }).click();
    await expect(
      pageA.getByRole("status").filter({ hasText: "Publicación guardada" }),
    ).toBeVisible({ timeout: 15_000 });

    // 7. Eliminar cuenta definitivamente en /configuracion y verificar bloqueo de acceso
    await pageA.goto("/configuracion");
    await pageA.getByRole("button", { name: "Eliminar cuenta" }).click();

    const dialogoCuenta = pageA.getByRole("dialog", {
      name: "¿Eliminar cuenta definitivamente?",
    });
    await expect(dialogoCuenta).toBeVisible();
    await dialogoCuenta.getByLabel("Contraseña actual").fill(password);
    await dialogoCuenta
      .getByRole("button", { name: "Eliminar mi cuenta" })
      .click();

    await expect(pageA).toHaveURL(/\/acceso/, { timeout: 15_000 });

    await pageA.locator('input[name="email"]').fill(usuarioA.email);
    await pageA.locator('input[name="password"]').fill(password);
    await pageA.getByRole("button", { name: "Iniciar sesión" }).click();

    await expect(pageA).toHaveURL(/\/acceso/);
    await expect(
      pageA.getByRole("button", { name: "Iniciar sesión" }),
    ).toBeVisible();
  } finally {
    await contextA.close();
    await contextB.close();
  }
});