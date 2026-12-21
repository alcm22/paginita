# Estado del proyecto: Paginita

Documento de referencia rápida para entender la estructura, las conexiones internas y el estado real de **Paginita** sin tener que explorar todo el repositorio en cada sesión.

- **Repositorio:** https://github.com/alcm22/paginita
- **Despliegue de producción (referencia histórica):** https://paginita-ebon.vercel.app

---

## 1. Stack y scripts principales

- **Framework:** Next.js 16 (App Router), React 19, TypeScript 5.
- **Base de datos:** PostgreSQL (Neon) con Prisma 7 (`@prisma/adapter-pg` + `pg`).
- **Autenticación:** NextAuth v4 (`CredentialsProvider` + estrategia JWT, contraseñas con `bcryptjs`).
- **Almacenamiento de imágenes:** Vercel Blob (`@vercel/blob`) con compresión WebP en cliente.
- **Estilos y UI:** Tailwind CSS v4 + variables de tema verde bosque oscuro en `app/globals.css`.
- **Validación:** Zod v4.
- **Pruebas:** Vitest + Testing Library + `jsdom` (unitarias/API) y Playwright Chromium (E2E).
- **Gestor:** `pnpm` (`pnpm-workspace.yaml`).

Comandos en `package.json`:

- `pnpm dev` / `pnpm build` / `pnpm start`
- `pnpm lint` (`eslint .`)
- `pnpm typecheck` (`tsc --noEmit`)
- `pnpm test:run` (`vitest run`)
- `pnpm test:e2e` (`playwright test`)
- `pnpm check` (`pnpm lint && pnpm typecheck && pnpm test:run && pnpm build`)

---

## 2. Mapa rápido del código

### Base de datos (`prisma/schema.prisma`)

12 modelos en PostgreSQL (14 migraciones en `prisma/migrations/`):

- **Usuarios y relaciones:** `User` (incluye `allowMessagesFrom`: `"EVERYONE" | "FRIENDS"`), `FriendRequest`, `Friendship`, `UserBlock`.
- **Contenido social:** `Post` (`content`, `imageUrl`), `PostLike`, `Comment`, `CommentReply`, `SavedPost`.
- **Actividad y chat:** `Notification` (`FRIEND_REQUEST`, `LIKE`, `COMMENT`, `REPLY`, `MENTION`), `Conversation`, `Message` (`content`, `imageUrl`, `read`).

### Rutas y páginas (`app/`)

- **Raíz:** `app/layout.tsx` (monta `ToastProvider`), `app/page.tsx` (redirige a `/inicio`), `app/icon.svg`, `app/manifest.ts` (PWA).
- **Autenticación (`app/(auth)/`):**
  - `/acceso` — formulario cliente con `signIn("credentials")`.
  - `/registro` — alta de usuario con `FormularioRegistro` (`useActionState`), Server Action `registrarUsuario` en `actions.ts` y validación `registerSchema`.
- **Área social (`app/(social)/`):**
  - `app/(social)/layout.tsx` verifica sesión con `getServerSession(authOptions)` (si falta sesión o usuario, redirige a `/acceso`) y carga los contadores iniciales en `AppShell`. Hay `loading.tsx` como esqueleto compartido.
  - `/inicio` — creador de posts, pestañas `Amigos` / `Todos`, buscador `q`, paginación por parámetro `limite`, aviso de publicaciones nuevas y feed.
  - `/perfil` — redirige a `/perfil/[username]` del usuario autenticado.
  - `/perfil/[username]` — cabecera, estado de amistad, bloqueo, enlace a `/mensajes?con=...` y pestañas `Publicaciones` / `Fotos` (`GaleriaPerfil`).
  - `/amigos` — buscador de usuarios, solicitudes recibidas/enviadas y lista de amistades.
  - `/fotos` — galería filtrable (`todas`, `amigos`, `mias`) con visor ampliado.
  - `/guardados` — publicaciones marcadas con `SavedPost` (paginación incremental por `limite`).
  - `/mensajes` — bandeja 1 a 1 (`BandejaMensajes`), soporta `?con=username`, adjunto de imagen, estado `Enviado`/`Leído` y borrado de mensajes propios.
  - `/notificaciones` — listado de notificaciones (paginación incremental por `limite`), marcado individual al pulsar (`TarjetaNotificacion`) y botón para marcar todas como leídas.
  - `/configuracion` — edición de perfil/avatar/privacidad de mensajes, cambio de contraseña, lista de bloqueados, exportación de datos en JSON y eliminación de cuenta.
  - `/publicaciones/[id]` — vista individual de una publicación (con comentarios desplegados por defecto).

### API Routes (`app/api/`)

- **Auth:** `auth/[...nextauth]`
- **Publicaciones:** `publicaciones` (`POST`), `publicaciones/nuevas` (`GET`), `publicaciones/[id]` (`PATCH`, `DELETE`), `publicaciones/[id]/me-gusta` (`POST`), `publicaciones/[id]/guardar` (`POST`), `publicaciones/[id]/comentarios` (`POST`), `publicaciones/[id]/comentarios/[comentarioId]` (`PATCH`, `DELETE`), `publicaciones/[id]/comentarios/[comentarioId]/respuestas` (`POST`), `publicaciones/[id]/comentarios/[comentarioId]/respuestas/[respuestaId]` (`PATCH`, `DELETE`).
- **Amigos:** `amigos/lista` (`GET`), `amigos/[id]` (`DELETE`), `amigos/estado/[id]` (`GET`), `amigos/solicitudes` (`GET`, `POST`), `amigos/solicitudes/enviadas` (`GET`), `amigos/solicitudes/[id]/aceptar` (`POST`), `amigos/solicitudes/[id]/rechazar` (`POST`), `amigos/solicitudes/[id]/cancelar` (`DELETE`).
- **Mensajes:** `mensajes` (`GET`, `POST`), `mensajes/no-leidos` (`GET`), `mensajes/[conversacionId]` (`GET`, además marca leídos los mensajes del otro usuario), `mensajes/mensaje/[mensajeId]` (`DELETE`).
- **Notificaciones:** `notificaciones/no-leidas` (`GET`), `notificaciones/marcar-leidas` (`POST`), `notificaciones/[id]/leer` (`POST`).
- **Usuarios y archivos:** `usuarios/buscar` (`GET`), `usuarios/perfil` (`PATCH`), `usuarios/contrasena` (`PATCH`), `usuarios/bloquear` (`POST`, `DELETE`), `usuarios/exportar` (`GET`), `usuarios/cuenta` (`DELETE`), `subir` (`POST` a Vercel Blob, máximo 4 MB en `avatares`, `publicaciones` o `mensajes`).

### Lógica de dominio (`features/` y `lib/`)

- `lib/db.ts` — singleton de `PrismaClient` con `PrismaPg`.
- `lib/auth.ts` — `authOptions` de NextAuth.
- `lib/utils.ts` — helper `classNames`.
- `features/publicaciones/` — `consultar-publicaciones.ts` (`selectPublicacion`, `consultarFeedPaginado`, `consultarPublicacionPorId`, `consultarPublicacionesGuardadas` paginada, `contarPublicacionesNuevas`) y `validation.ts`.
- `features/perfiles/` — `consultar-perfil.ts` (`consultarPerfil` con relación de amistad, bloqueos, posts y fotos).
- `features/amigos/` — `consultar-datos-amigos.ts`.
- `features/bloqueos/` — `consultar-bloqueos.ts` (`obtenerIdsBloqueados`, `existeBloqueoEntre`, `consultarUsuariosBloqueados`).
- `features/fotos/` — `consultar-fotos.ts`.
- `features/mensajes/` — `consultar-mensajes.ts`, `permisos-mensajes.ts` (`puedeEnviarMensaje`, `ordenarParticipantes`).
- `features/notificaciones/` — `consultar-notificaciones.ts` (paginada), `crear-notificacion.ts`, `menciones.ts` (`extraerMenciones`, `notificarMenciones`).
- `features/imagenes/` — `comprimir-imagen.ts` (WebP en cliente), `borrar-blob.ts` (limpieza en Vercel Blob).
- `features/auth/validation.ts` y `features/fechas/formatear-tiempo.ts`.

### Componentes relevantes (`components/`)

- `layout/`: `AppShell`, `Sidebar`, `MobileNav`, `NavLinks`, `BotonCerrarSesion`.
- `publicaciones/`: `TarjetaPublicacion`, `FormularioPublicacion`, `CuerpoPublicacion`, `AvisoNuevasPublicaciones`, `BotonMeGusta`, `BotonGuardar`, `BotonCompartir`, `ListaComentarios`, `FormularioComentario`, `FormularioRespuesta`.
- `perfil/`: `BotonAccionPerfil`, `BotonBloquear`, `GaleriaPerfil`, `FormularioEditarPerfil`, `FormularioCambiarContrasena`, `ListaBloqueados`, `ExportarDatos`, `EliminarCuenta`.
- `amigos/`, `fotos/`, `mensajes/`, `notificaciones/`: vistas interactivas de cada módulo más `ContadorNoLeidos`, `ContadorNotificaciones` y `TarjetaNotificacion`.
- `ui/`: `ToastProvider`/`useToast`, `VisorImagen`, `TextoConMenciones` (`@menciones` y `#hashtags`), `SubirImagen`, `MenuOpciones`, `ModalConfirmacion`, `Logo`.

---

## 3. Mecánicas transversales

- **Protección de rutas:** No existe `middleware.ts`. Las páginas sociales se protegen en `app/(social)/layout.tsx` y cada endpoint en `app/api/` valida `getServerSession(authOptions)`.
- **Bloqueos:** `UserBlock` impide ver perfiles, enviar mensajes o solicitudes (ni aceptarlas si existe bloqueo), aparecer en `/usuarios/buscar`, feed, `/guardados`, `/fotos`, notificaciones, interactuar con posts (me gusta, guardar, comentar o responder) y recibir menciones. Al bloquear se borran amistades y solicitudes entre ambos usuarios.
- **Imágenes y limpieza:** Se comprimen en cliente (`comprimirImagen`), se suben por `/api/subir` y se borran automáticamente con `borrarImagenBlob` al cambiar avatar, editar/eliminar post, borrar mensaje o eliminar cuenta.
- **Refresco en vivo:** Los contadores de mensajes y notificaciones hacen polling cada 25 s solo cuando `document.visibilityState === "visible"` y escuchan eventos `paginita:mensajes-actualizados` / `paginita:notificaciones-actualizadas`. El hilo activo de `/mensajes` hace polling cada 10 s y `/inicio` comprueba publicaciones nuevas cada 25 s.

---

## 4. Estado actual, mejoras detectadas y pendientes

### Completo y funcionando en código

- Registro, inicio/cierre de sesión y privacidad de mensajes (`EVERYONE` / `FRIENDS`).
- Feed en `/inicio` (Amigos/Todos, búsqueda, paginación, aviso de publicaciones nuevas).
- Publicaciones con texto e imagen, edición/borrado, me gusta, guardados (`/guardados` con paginación incremental), compartir enlace, comentarios y respuestas plegables con contador visible y edición/borrado.
- Menciones `@usuario` (con notificación `MENTION`) y `#hashtags` enlazados al buscador.
- Sistema de amistades completo y bloqueo bilateral de usuarios.
- Perfiles `/perfil/[username]` con estadísticas y pestañas `Publicaciones` / `Fotos`.
- Galería global `/fotos` y visor ampliado (`VisorImagen`) reutilizable.
- Mensajería privada 1 a 1 con imágenes, estado `Enviado`/`Leído` y borrado de mensajes propios.
- Notificaciones con contador en navegación, paginación incremental, marcado individual al pulsar y marcado masivo.
- Configuración: edición de perfil/avatar, cambio de contraseña, desbloqueo, exportación de datos en JSON (`/api/usuarios/exportar`) y eliminación definitiva de cuenta (`/api/usuarios/cuenta`).
- Avisos flotantes (`ToastProvider`) y base PWA (`icon.svg` y `manifest.ts`).

### Mejoras técnicas detectadas (pendientes de decidir)

- Sin pendientes técnicos críticos abiertos tras el Bloque 9.

### Próximo bloque planificado (Bloque 10)

- **Recuperación de contraseña por correo (Resend):**
  1. Modelo y migración en Prisma para tokens de restablecimiento con hash, caducidad y un solo uso.
  2. Configuración de envío de correo con Resend (variables en `.env.example` / `.env.local`) y plantilla de correo con enlace seguro.
  3. Endpoints `/api/auth/olvide-contrasena` (`POST`) y `/api/auth/restablecer-contrasena` (`POST`) con validación Zod y respuestas genéricas para no filtrar existencia de cuentas.
  4. Páginas en `app/(auth)/` (`/olvide-contrasena` y `/restablecer-contrasena`) + enlace desde `/acceso`.
  5. Tests unitarios/API en Vitest, verificación con `pnpm check` y cierre documental.

---

## 5. Método de trabajo

- Trabajar por **bloques**, divididos en tareas pequeñas, una cada vez.
- **Archivos y carpetas nuevos:** el usuario crea manualmente las rutas y archivos indicados y pega el código completo que se le proporcione (el asistente no los crea directamente salvo que el usuario lo pida).
- **Modificación de archivos existentes:** indicar al usuario exactamente qué **borrar** y qué **añadir** (o entregar el archivo completo si el cambio es amplio para sustituirlo entero), sin editar directamente salvo que el usuario lo pida.
- Explicar los cambios antes de realizarlos y esperar confirmación; no tomar decisiones importantes de arquitectura sin consultar.
- Ejecutar las pruebas correspondientes y comprobar en navegador cuando aplique; no dar un bloque por terminado sin verificarlo.
- **Cierre de bloque:** al terminar cada bloque, actualizar este `ESTADO_PROYECTO.md` (historial y apartados afectados) y hacer `git push`.

---

## 6. Historial resumido

- **10/11/2026:** Consolidación de búsqueda y solicitudes de amistad, feed *Amigos/Todos*, modelo y vista de notificaciones, perfiles dinámicos `/perfil/[username]`, edición/eliminación de publicaciones y edición de perfil en `/configuracion`.
- **17/11/2026:** Sincronización de migraciones en Neon, mensajería privada 1 a 1 con privacidad, soporte de imágenes en posts y galería `/fotos`, estética verde bosque oscuro unificada, `Cerrar sesión` en barra lateral y primera E2E con Playwright.
- **14/12/2026 (Bloques 2–4):** Integración de Vercel Blob con compresión WebP, contador de notificaciones, vista `/publicaciones/[id]`, guardados (`/guardados`), búsqueda y paginación en `/inicio`, bloqueo de usuarios (`UserBlock`), cambio de contraseña y PWA (`icon.svg`, `manifest.ts`).
- **15/12/2026 (Bloque 5):** Limpieza automática de blobs antiguos, respuestas plegables, botón Compartir, menciones `@usuario` con notificación `MENTION`, estado `Enviado`/`Leído` y borrado de mensajes propios.
- **16/12/2026 (Bloques 6–7):** Sistema global de *toasts*, indicador de publicaciones nuevas en `/inicio`, eliminación definitiva de cuenta con limpieza de blobs, polling con visibilidad en contadores y mensajes, `VisorImagen` reutilizable, `#hashtags` en `TextoConMenciones` y segunda suite E2E. *(Última verificación registrada en historial: `pnpm check` con 28 suites / 129 tests en Vitest y 2 suites E2E en Chromium en verde).*
- **Posterior al Bloque 7 (ya en código):** Pestañas `Publicaciones` / `Fotos` en `/perfil/[username]` (`GaleriaPerfil` + test) y exportación de datos del usuario en JSON desde `/configuracion` (`/api/usuarios/exportar` + `ExportarDatos` + test).
- **18/12/2026 (Bloque 8 — correcciones, consistencia y documentación):** Eliminación de `PagePlaceholder`, `tests/e2e/.gitkeep` y `consultarPublicaciones`; corrección de `case "MENTION":` en `/notificaciones`; errores controlados en `/registro` (`FormularioRegistro` + `registrarUsuario`); cierre de bloqueos en `/guardados`, `/notificaciones`, me gusta, guardar, comentarios y respuestas; notificaciones de menciones nuevas al editar posts; `$transaction` y control de bloqueos al aceptar solicitudes; unificación de `profileSchema`; extracción de `TarjetaPublicacion` y `selectPublicacion` compartido; actualización de `.env.example` y `README.md`. *(Verificado con `eslint`, `tsc --noEmit`, `vitest run` con 31 suites / 139 tests y `next build`).*
- **21/12/2026 (Bloque 9 — UX de comentarios, marcado individual y paginación):** Comentarios y respuestas plegables con contador visible antes de desplegar (`ListaComentarios`, abiertos por defecto en `/publicaciones/[id]`); marcado individual de notificaciones al pulsar (`POST /api/notificaciones/[id]/leer` + `TarjetaNotificacion` con actualización en vivo del contador); paginación incremental con `?limite=` en `/guardados` y `/notificaciones`; nuevos tests unitarios y actualización de E2E. *(Verificado con `pnpm check` —35 suites / 150 tests en Vitest— y `pnpm test:e2e` con 2 suites en Chromium en verde).*