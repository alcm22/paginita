# Estado del proyecto: Paginita

## 1. Objetivo

Desarrollar Paginita, una red social propia, sobre el repositorio existente.

## 2. Tecnologías

- Next.js
- React
- TypeScript
- Prisma
- PostgreSQL
- Neon
- NextAuth
- Tailwind CSS
- Vitest
- Playwright
- pnpm

## 3. Repositorio

https://github.com/alcm22/paginita

## 4. Método de trabajo

- ChatGPT ayuda a planificar, analizar y decidir.
- Codex realiza los cambios de código.
- Trabajar en tareas pequeñas, una cada vez.
- Explicar los cambios antes de realizarlos y esperar mi confirmación.
- No modificar archivos innecesariamente.
- Ejecutar las pruebas que correspondan.
- Comprobar el funcionamiento real en el navegador cuando sea necesario.
- No tomar decisiones importantes de arquitectura sin consultarme.
- Priorizar la mecánica antes que el diseño visual.

## 5. Estado conocido del proyecto

El proyecto ya tiene implementadas partes de:

- Registro e inicio de sesión.
- Perfiles de usuario.
- Publicaciones y listado de publicaciones.
- Me gusta.
- Comentarios.
- Edición y eliminación de comentarios.
- Respuestas a comentarios.

Según el historial anterior, las pruebas del backend de respuestas a comentarios pasaron. La interfaz de respuestas todavía debe comprobarse en el navegador.

**Importante:** este estado procede del historial de trabajo. Hay que contrastarlo con el código actual antes de darlo por confirmado.

## 6. Pendientes de comprobar

1. Revisar el estado actual de Git y GitHub.
2. Comprobar la interfaz de respuestas a comentarios.
3. Verificar la seguridad de las credenciales de Neon y confirmar que `.env.local` no está en Git.
4. Revisar qué funcionalidades sociales están implementadas y cuáles faltan.
5. Continuar con las funciones pendientes de Paginita.
6. Revisar el diseño visual.
7. Preparar las pruebas generales y el despliegue.

## 7. Registro de trabajo

Al terminar cada sesión, actualizar este documento con:

- Fecha.
- Tarea realizada.
- Archivos modificados.
- Pruebas ejecutadas y resultados.
- Problemas encontrados.
- Próxima tarea acordada.

No marcar una funcionalidad como terminada sin comprobarla.

## Registro de trabajo - 10/11/2026

- **Tareas realizadas:**
  1. Comprobada y consolidada la funcionalidad de búsqueda de usuarios y gestión de solicitudes de amistad.
  2. Implementado feed filtrado con pestañas "Amigos" (solo posts propios y de amistades) y "Todos" (feed global).
  3. Creado el sistema completo de notificaciones: modelo en BD (Neon), generador automático para likes, comentarios, respuestas y solicitudes, vista `/notificaciones` y acción de marcar como leídas.
  4. Implementadas páginas de perfil propias y ajenas (`/perfil/[username]`) con estadísticas (amigos, posts), estado interactivo de amistad y enlaces directos desde el feed.
  5. Creada la edición y eliminación de publicaciones propias (API PATCH/DELETE con autorización 403, pruebas unitarias y componente interactivo con edición inline).

- **Archivos modificados/creados:**
  - `prisma/schema.prisma`
  - `features/publicaciones/consultar-publicaciones.ts`
  - `app/(social)/inicio/page.tsx`
  - `features/notificaciones/crear-notificacion.ts`
  - `features/notificaciones/consultar-notificaciones.ts`
  - `app/api/notificaciones/marcar-leidas/route.ts`
  - `app/(social)/notificaciones/page.tsx`
  - `components/notificaciones/boton-marcar-leidas.tsx`
  - `app/api/publicaciones/[id]/me-gusta/route.ts`
  - `app/api/publicaciones/[id]/comentarios/route.ts`
  - `app/api/publicaciones/[id]/comentarios/[comentarioId]/respuestas/route.ts`
  - `app/api/amigos/solicitudes/route.ts`
  - `features/perfiles/consultar-perfil.ts`
  - `components/perfil/boton-accion-perfil.tsx`
  - `app/(social)/perfil/[username]/page.tsx`
  - `app/(social)/perfil/page.tsx`
  - `app/api/publicaciones/[id]/route.ts`
  - `tests/unit/api/editar-eliminar-publicacion.test.ts`
  - `components/publicaciones/cuerpo-publicacion.tsx`

- **Pruebas ejecutadas y resultados:**
  - Vitest: 11 suites de tests ejecutadas, 59 pruebas unitarias pasando al 100% en verde.
  - Comprobación manual en navegador: alternancia de feed, recepción y marcado de notificaciones, navegación entre perfiles, edición en vivo de publicaciones y eliminación con confirmación.

- **Problemas encontrados:**
  - En PowerShell, las rutas con paréntesis como `(social)` requirieron entrecomillado.
  - Sincronización de tipos de Prisma requirió `pnpm prisma generate` tras el modelo `Notification`. Ambos resueltos satisfactoriamente.

- **Próximas tareas acordadas:**
  - Implementar la edición de perfil (biografía, nombre visible, avatar) en `/configuracion`.
  - Revisión visual y preparación para despliegue / pruebas E2E (Playwright).

  ## Registro de trabajo - 10/11/2026

- **Tareas realizadas:**
  1. Comprobada y consolidada la búsqueda de usuarios y gestión de amistades (solicitudes y listado).
  2. Implementado feed filtrado de inicio con alternancia entre pestañas "Amigos" y "Todos".
  3. Creado sistema integral de notificaciones (modelo Prisma en Neon, generación en likes, comentarios, respuestas y solicitudes, y vista `/notificaciones` con marcado de leídas).
  4. Creadas páginas dinámicas de perfil (`/perfil/[username]`) con estadísticas (posts, amigos), estado interactivo de relación de amistad y enlaces directos desde los autores del feed.
  5. Creada edición y borrado de publicaciones propias con autorización estricta (403), pruebas unitarias y edición inline en el cliente.
  6. Implementada edición de perfil en `/configuracion` (nombre para mostrar, biografía con contador de 280 caracteres, URL de avatar y vista previa) con API PATCH y pruebas unitarias.

- **Pruebas ejecutadas y resultados:**
  - Vitest: 12 archivos de pruebas, 64 tests unitarios ejecutados y pasando al 100% en verde.
  - Navegador (localhost): comprobado el flujo completo de perfiles, edición de bio/nombre, notificaciones en vivo y borrado de posts.

- **Próximas tareas disponibles:**
  - Ejecutar verificación general (`pnpm check`) que incluye linting, chequeo de tipos TypeScript y build de producción.
  - Implementar módulo de fotos (`/fotos`) o mensajería privada (`/mensajes`).
  - Revisión y pulido del diseño visual con Tailwind.

## Registro de trabajo - 17/11/2026

- **Tareas realizadas:**
  1. Sincronizado historial de migraciones de Prisma en Neon (incluida migración de `Notification`).
  2. Implementada mensajería privada 1 a 1 (`/mensajes`), selector de privacidad (*Cualquier usuario* / *Solo amistades*) en `/registro` y `/configuracion`, botón desde perfiles y contador de mensajes sin leer en la barra lateral.
  3. Implementado soporte de imágenes en publicaciones (`Post.imageUrl`) con vista previa, visualización en feed/perfiles y galería `/fotos` con filtros (*Todas*, *Amigos*, *Mis fotos*) y visor ampliado.

- **Pruebas ejecutadas y resultados:**
  - `pnpm typecheck`, `pnpm lint`, `pnpm test:run` (13 archivos, 79 tests) y `pnpm build`: todos pasando en verde.
  - Comprobación manual en navegador: mensajería, privacidad, contador de no leídos, publicación con foto y galería `/fotos`.

## Registro de trabajo - 17/11/2026 (cierre visual y E2E)

- **Tareas realizadas:**
  1. Añadidos nombre/avatar del usuario conectado y botón de **Cerrar sesión** en la barra lateral.
  2. Unificada la estética verde bosque oscuro en toda la aplicación (`globals.css`, acceso, registro, inicio, perfil, amigos, fotos, mensajes, notificaciones y configuración) y mejorado el diseño móvil.
  3. Configurado `webServer` en `playwright.config.ts` y creada prueba E2E completa en `tests/e2e/flujo-principal.spec.ts` con limpieza automática del usuario de prueba.
  4. Añadido script `postinstall` (`prisma generate`) en `package.json` para despliegue.

- **Pruebas ejecutadas y resultados:**
  - `pnpm typecheck`, `pnpm lint`, `pnpm test:run` (13 archivos, 79 tests), `pnpm build` y `pnpm test:e2e` (Playwright Chromium): todos pasando en verde.

- **Pendientes antes de publicar:**
  - Rotar la contraseña de Neon y actualizar `.env.local`.
  - Configurar variables de entorno (`DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`) en el proveedor de despliegue (p. ej. Vercel).

## Registro de trabajo - 14/12/2026 (Bloques 2, 3 y 4)

- **Tareas realizadas:**
  1. Integrada subida real de imágenes con Vercel Blob (compresión WebP en cliente, `/api/subir`, avatares, creación/edición de publicaciones y envío de imágenes en `/mensajes`).
  2. Añadido contador de notificaciones sin leer en la barra lateral y móvil, vista individual `/publicaciones/[id]` y enlaces directos desde `/notificaciones`.
  3. Añadido sistema de marcadores (`SavedPost`, botón Guardar y página `/guardados`), búsqueda en `/inicio` y paginación con "Cargar más".
  4. Añadido bloqueo de usuarios (`UserBlock`, `/api/usuarios/bloquear`, botón en perfiles y gestión en `/configuracion`, filtrando feed, fotos, búsquedas, solicitudes y mensajes).
  5. Añadido cambio de contraseña (`/api/usuarios/contrasena`), icono y manifest PWA (`app/icon.svg`, `app/manifest.ts`), migrado `vitest.config.mts` sin avisos y ampliada la prueba E2E.

- **Pruebas ejecutadas y resultados:**
  - `pnpm check` (`eslint .`, `tsc --noEmit`, `vitest run` con 19 archivos / 103 tests, `next build`) y `pnpm test:e2e` (Playwright Chromium): todos pasando en verde.

## Registro de trabajo - 15/12/2026 (Bloque 5 completo)

- **Tareas realizadas:**
  1. Limpieza automática de imágenes antiguas en Vercel Blob al editar/borrar publicaciones, cambiar avatar o borrar mensajes.
  2. Respuestas plegables en comentarios, botón **Compartir** (copiar enlace) en publicaciones y enlace **Ver publicación** en el visor de `/fotos`.
  3. Menciones `@usuario` con enlaces a perfiles y notificación automática `MENTION` en publicaciones, comentarios y respuestas.
  4. Estado `Leído / Enviado` y eliminación de mensajes propios en `/mensajes` (`/api/mensajes/mensaje/[mensajeId]`).

- **Pruebas ejecutadas y resultados:**
  - `pnpm check` (`eslint .`, `tsc --noEmit`, `vitest run` con 22 archivos / 111 tests, `next build` con 28 rutas) y `pnpm test:e2e` (Playwright Chromium): todos pasando en verde.

- **Estado actual y próximos pasos sugeridos para la siguiente sesión:**
  - Producción desplegada en Vercel (`https://paginita-ebon.vercel.app`) con Neon PostgreSQL y Vercel Blob.
  - Siguientes mejoras opcionales: avisos flotantes (*toasts*), botón "Eliminar cuenta" en `/configuracion`, indicador de nuevas publicaciones en `/inicio`, silenciar `stderr` de `crearNotificacion` en 4 tests antiguos y ampliar E2E (mensajes/bloqueos).

  ## Registro de trabajo - 16/12/2026 (Bloque 6 completo)

- **Tareas realizadas:**
  1. Limpiado el `stderr` de `crearNotificacion` añadiendo el mock de `notification` en los 4 tests unitarios antiguos (`me-gusta`, `solicitudes`, `comentarios` y `respuestas-comentarios`).
  2. Implementado sistema global de avisos flotantes (*toasts*) en `components/ui/toast.tsx` (`ToastProvider`, `useToast`) montado en `app/layout.tsx` e integrado en compartir enlace, guardar, editar/borrar publicaciones y cambio de contraseña.
  3. Añadido indicador de nuevas publicaciones en `/inicio` (`/api/publicaciones/nuevas`, `contarPublicacionesNuevas` y `AvisoNuevasPublicaciones` con comprobación en pestaña visible sin recargar ni perder el scroll).
  4. Implementada eliminación definitiva de cuenta en `/configuracion` (`DELETE /api/usuarios/cuenta` con verificación de contraseña actual, cierre de sesión y limpieza de blobs de avatar, publicaciones y mensajes en Vercel Blob).
  5. Ampliada la cobertura E2E en Playwright (`tests/e2e/mensajes-bloqueos-cuenta.spec.ts`) cubriendo mensajería 1 a 1 (`Enviado` / `Leído` y borrado), bloqueos/desbloqueos, toasts y eliminación de cuenta.
  6. Confirmada la rotación previa de credenciales de Neon.

- **Archivos principales creados/modificados:**
  - `tests/unit/api/me-gusta.test.ts`, `solicitudes.test.ts`, `comentarios.test.ts`, `respuestas-comentarios.test.ts`
  - `components/ui/toast.tsx`, `app/layout.tsx`, `tests/unit/toast.test.tsx`
  - `components/publicaciones/boton-compartir.tsx`, `boton-guardar.tsx`, `cuerpo-publicacion.tsx`, `components/perfil/formulario-cambiar-contrasena.tsx`
  - `features/publicaciones/consultar-publicaciones.ts`, `app/api/publicaciones/nuevas/route.ts`, `components/publicaciones/aviso-nuevas-publicaciones.tsx`, `app/(social)/inicio/page.tsx`, `tests/unit/api/publicaciones-nuevas.test.ts`
  - `app/api/usuarios/cuenta/route.ts`, `components/perfil/eliminar-cuenta.tsx`, `app/(social)/configuracion/page.tsx`, `tests/unit/api/eliminar-cuenta.test.ts`
  - `tests/e2e/mensajes-bloqueos-cuenta.spec.ts`

- **Pruebas ejecutadas y resultados:**
  - `pnpm check`: `eslint .`, `tsc --noEmit`, `vitest run` (24 suites / 118 tests) y `next build` todos en verde.
  - `pnpm test:e2e`: 2 suites E2E en Chromium (`flujo-principal.spec.ts` y `mensajes-bloqueos-cuenta.spec.ts`) pasando al 100%.

- **Estado actual:**
  - Todas las mejoras planificadas del Bloque 6 completadas y verificadas. Listo para `git push` y despliegue automático en Vercel.

  ## Registro de trabajo - 16/12/2026 (Bloque 7 completo)

- **Tareas realizadas:**
  1. Añadido polling ligero con control de visibilidad (`document.visibilityState === "visible"` y `visibilitychange`) en `ContadorNoLeidos`, `ContadorNotificaciones` (cada 25 s) y `BandejaMensajes` (cada 10 s con cancelación segura).
  2. Creado visor ampliado (lightbox) reutilizable `VisorImagen` (`components/ui/visor-imagen.tsx`) integrado en imágenes de publicaciones (`CuerpoPublicacion`) y de mensajes (`BandejaMensajes`), con enlace original y cierre con botón, fondo o `Escape`.
  3. Ampliado `TextoConMenciones` para convertir también hashtags `#etiqueta` en enlaces al buscador global (`/inicio?filtro=todos&q=...`), evitando falsos positivos en correos y URLs.
  4. Completada la integración de avisos flotantes (*toasts*) en edición de perfil, creación de publicaciones, subida de imágenes, bloqueos/desbloqueos y solicitudes de amistad.

- **Archivos principales creados/modificados:**
  - `components/mensajes/contador-no-leidos.tsx`, `components/notificaciones/contador-notificaciones.tsx`, `components/mensajes/bandeja-mensajes.tsx`, `tests/unit/contadores-polling.test.tsx`
  - `components/ui/visor-imagen.tsx`, `components/publicaciones/cuerpo-publicacion.tsx`, `tests/unit/visor-imagen.test.tsx`
  - `components/ui/texto-con-menciones.tsx`, `tests/unit/texto-enriquecido.test.tsx`
  - `components/perfil/formulario-editar-perfil.tsx`, `components/publicaciones/formulario-publicacion.tsx`, `components/ui/subir-imagen.tsx`, `components/perfil/boton-bloquear.tsx`, `components/perfil/lista-bloqueados.tsx`, `components/amigos/solicitudes-amistad.tsx`

- **Pruebas ejecutadas y resultados:**
  - `pnpm check`: `eslint .`, `tsc --noEmit`, `vitest run` (28 suites / 129 tests) y `next build` (30 rutas) todos en verde.
  - `pnpm test:e2e`: 2 suites E2E completas en Chromium pasando al 100%.

- **Siguientes mejoras opcionales:**
  - Pestañas **Publicaciones / Fotos** en `/perfil/[username]`.
  - Exportar mis datos en JSON desde `/configuracion`.
  - Recuperación de contraseña por correo (p. ej. Resend) si se desea.