# Paginita

Red social privada construida con Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Prisma 7 sobre PostgreSQL, NextAuth v4 y Vercel Blob.

## Requisitos

- Node.js 20.9 o superior
- `pnpm` 11 o superior
- Base de datos PostgreSQL (por ejemplo, Neon) y token de Vercel Blob para subida de imágenes

## Desarrollo

1. Copia `.env.example` como `.env.local` y completa `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` y `BLOB_READ_WRITE_TOKEN`.
2. Instala las dependencias:

   ```bash
   pnpm install
   ```

3. Aplica las migraciones de Prisma si es una base de datos nueva:

   ```bash
   pnpm exec prisma migrate deploy
   ```

4. Inicia el servidor de desarrollo y abre `http://localhost:3000`:

   ```bash
   pnpm dev
   ```

## Comprobaciones

- `pnpm lint` — análisis estático con ESLint
- `pnpm typecheck` — comprobación de tipos con TypeScript
- `pnpm test:run` — pruebas unitarias y de rutas API con Vitest
- `pnpm test:e2e` — pruebas de extremo a extremo con Playwright (requiere `.env.local` con `DATABASE_URL` y `NEXTAUTH_SECRET`)
- `pnpm build` — compilación de producción
- `pnpm check` — ejecuta `lint`, `typecheck`, `test:run` y `build` en secuencia
