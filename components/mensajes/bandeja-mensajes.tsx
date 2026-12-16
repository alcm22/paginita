"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatearTiempo } from "@/features/fechas/formatear-tiempo";
import { SubirImagen } from "@/components/ui/subir-imagen";
import { ModalConfirmacion } from "@/components/ui/modal-confirmacion";
import { VisorImagen } from "@/components/ui/visor-imagen";

export type UsuarioChat = {
  id: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  allowMessagesFrom: string;
};

export type MensajeItem = {
  id: string;
  content: string;
  imageUrl?: string | null;
  senderId: string;
  read: boolean;
  createdAt: string;
};

export type ConversacionResumen = {
  id: string;
  updatedAt: string;
  otroUsuario: UsuarioChat;
  ultimoMensaje: MensajeItem | null;
  noLeidos: number;
};

export type DestinatarioInicial = UsuarioChat & {
  puedeEscribir: boolean;
  motivoBloqueo: string | null;
};

type UsuarioBusqueda = {
  id: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
};

type BandejaMensajesProps = {
  usuarioActualId: string;
  conversacionesIniciales: ConversacionResumen[];
  conversacionInicialId: string | null;
  destinatarioInicial: DestinatarioInicial | null;
};

export function BandejaMensajes({
  usuarioActualId,
  conversacionesIniciales,
  conversacionInicialId,
  destinatarioInicial,
}: BandejaMensajesProps) {
  const [conversaciones, setConversaciones] = useState<ConversacionResumen[]>(
    conversacionesIniciales,
  );
  const [conversacionActivaId, setConversacionActivaId] = useState<string | null>(
    conversacionInicialId,
  );
  const [destinatarioNuevo, setDestinatarioNuevo] =
    useState<DestinatarioInicial | null>(destinatarioInicial);

  const [otroUsuarioActivo, setOtroUsuarioActivo] = useState<UsuarioChat | null>(
    () => {
      if (conversacionInicialId) {
        return (
          conversacionesIniciales.find((c) => c.id === conversacionInicialId)
            ?.otroUsuario ?? null
        );
      }
      return destinatarioInicial;
    },
  );
  const [mensajes, setMensajes] = useState<MensajeItem[]>([]);
  const [puedeResponder, setPuedeResponder] = useState<boolean>(
    destinatarioInicial ? destinatarioInicial.puedeEscribir : true,
  );
  const [motivoBloqueo, setMotivoBloqueo] = useState<string | null>(
    destinatarioInicial?.motivoBloqueo ?? null,
  );

  const [cargandoHilo, setCargandoHilo] = useState(false);
  const [texto, setTexto] = useState("");
  const [imagenAdjunta, setImagenAdjunta] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  const [mensajeAEliminar, setMensajeAEliminar] = useState<string | null>(null);
  const [eliminandoMensaje, setEliminandoMensaje] = useState(false);
  const [imagenAmpliada, setImagenAmpliada] = useState<string | null>(null);

  const [busqueda, setBusqueda] = useState("");
  const [resultadosBusqueda, setResultadosBusqueda] = useState<UsuarioBusqueda[]>([]);
  const [buscando, setBuscando] = useState(false);

  const hiloRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hiloRef.current) {
      hiloRef.current.scrollTop = hiloRef.current.scrollHeight;
    }
  }, [mensajes.length, conversacionActivaId]);

  async function refrescarListaConversaciones() {
    try {
      const res = await fetch("/api/mensajes", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        conversaciones?: ConversacionResumen[];
      };
      if (data.conversaciones) {
        setConversaciones(data.conversaciones);
      }
    } catch {
      // Ignoramos errores puntuales de refresco
    }
  }

  async function abrirConversacion(convId: string) {
    setCargandoHilo(true);
    setErrorEnvio(null);
    setDestinatarioNuevo(null);
    setConversacionActivaId(convId);

    try {
      const res = await fetch(`/api/mensajes/${convId}`, { cache: "no-store" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setErrorEnvio(data.error ?? "No se pudo cargar la conversación.");
        return;
      }

      const data = (await res.json()) as {
        otroUsuario: UsuarioChat;
        puedeResponder: boolean;
        motivoBloqueo: string | null;
        mensajes: MensajeItem[];
      };

      setOtroUsuarioActivo(data.otroUsuario);
      setPuedeResponder(data.puedeResponder);
      setMotivoBloqueo(data.motivoBloqueo);
      setMensajes(data.mensajes);

      setConversaciones((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, noLeidos: 0 } : c)),
      );
      window.dispatchEvent(new Event("paginita:mensajes-actualizados"));
    } catch {
      setErrorEnvio("Error de conexión al cargar los mensajes.");
    } finally {
      setCargandoHilo(false);
    }
  }

  useEffect(() => {
    if (!conversacionInicialId) return;
    let cancelado = false;

    async function cargarInicial() {
      try {
        const res = await fetch(`/api/mensajes/${conversacionInicialId}`, {
          cache: "no-store",
        });
        if (!res.ok || cancelado) return;
        const data = (await res.json()) as {
          otroUsuario: UsuarioChat;
          puedeResponder: boolean;
          motivoBloqueo: string | null;
          mensajes: MensajeItem[];
        };
        if (cancelado) return;
        setOtroUsuarioActivo(data.otroUsuario);
        setPuedeResponder(data.puedeResponder);
        setMotivoBloqueo(data.motivoBloqueo);
        setMensajes(data.mensajes);
        setConversaciones((prev) =>
          prev.map((c) =>
            c.id === conversacionInicialId ? { ...c, noLeidos: 0 } : c,
          ),
        );
        window.dispatchEvent(new Event("paginita:mensajes-actualizados"));
      } catch {
        // Sin bloqueo
      }
    }

    void cargarInicial();
    return () => {
      cancelado = true;
    };
  }, [conversacionInicialId]);

  useEffect(() => {
    let cancelado = false;

    async function refrescarSiVisible() {
      if (document.visibilityState !== "visible") return;

      await refrescarListaConversaciones();
      if (cancelado || !conversacionActivaId) return;

      try {
        const res = await fetch(`/api/mensajes/${conversacionActivaId}`, {
          cache: "no-store",
        });
        if (!res.ok || cancelado) return;
        const data = (await res.json()) as {
          mensajes?: MensajeItem[];
          puedeResponder?: boolean;
          motivoBloqueo?: string | null;
        };
        if (cancelado || !data.mensajes) return;

        setMensajes(data.mensajes);
        if (typeof data.puedeResponder === "boolean") {
          setPuedeResponder(data.puedeResponder);
          setMotivoBloqueo(data.motivoBloqueo ?? null);
        }
        window.dispatchEvent(new Event("paginita:mensajes-actualizados"));
      } catch {
        // Ignoramos errores puntuales de refresco
      }
    }

    const intervalo = setInterval(() => {
      void refrescarSiVisible();
    }, 10000);

    function alCambiarVisibilidad() {
      if (document.visibilityState === "visible") {
        void refrescarSiVisible();
      }
    }

    document.addEventListener("visibilitychange", alCambiarVisibilidad);

    return () => {
      cancelado = true;
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, [conversacionActivaId]);

  useEffect(() => {
    const q = busqueda.trim();
    if (q.length < 2) return;

    let cancelado = false;
    const timer = setTimeout(async () => {
      setBuscando(true);
      try {
        const res = await fetch(
          `/api/usuarios/buscar?q=${encodeURIComponent(q)}`,
          { cache: "no-store" },
        );
        if (!res.ok || cancelado) return;
        const usuarios = (await res.json()) as UsuarioBusqueda[];
        if (!cancelado) {
          setResultadosBusqueda(usuarios);
        }
      } catch {
        // Ignoramos error puntual de búsqueda
      } finally {
        if (!cancelado) {
          setBuscando(false);
        }
      }
    }, 250);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [busqueda]);

  function seleccionarUsuarioDeBusqueda(usuario: UsuarioBusqueda) {
    setBusqueda("");
    setResultadosBusqueda([]);
    setErrorEnvio(null);
    setImagenAdjunta("");

    const existente = conversaciones.find(
      (c) => c.otroUsuario.id === usuario.id,
    );
    if (existente) {
      void abrirConversacion(existente.id);
      return;
    }

    const nuevoDestino: DestinatarioInicial = {
      ...usuario,
      allowMessagesFrom: "EVERYONE",
      puedeEscribir: true,
      motivoBloqueo: null,
    };

    setConversacionActivaId(null);
    setMensajes([]);
    setDestinatarioNuevo(nuevoDestino);
    setOtroUsuarioActivo(nuevoDestino);
    setPuedeResponder(true);
    setMotivoBloqueo(null);
  }

  async function handleEnviar(e: React.FormEvent) {
    e.preventDefault();
    const contenido = texto.trim();
    const imagen = imagenAdjunta.trim();
    const destinatarioId = otroUsuarioActivo?.id ?? destinatarioNuevo?.id;

    if ((!contenido && !imagen) || !destinatarioId) return;

    setEnviando(true);
    setErrorEnvio(null);

    try {
      const res = await fetch("/api/mensajes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinatarioId,
          contenido,
          imageUrl: imagen || null,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        mensaje?: MensajeItem;
        conversacionId?: string;
      };

      if (!res.ok) {
        setErrorEnvio(data.error ?? "No se pudo enviar el mensaje.");
        return;
      }

      setTexto("");
      setImagenAdjunta("");
      setDestinatarioNuevo(null);

      if (data.conversacionId) {
        await refrescarListaConversaciones();
        await abrirConversacion(data.conversacionId);
      } else if (data.mensaje) {
        setMensajes((prev) => [...prev, data.mensaje as MensajeItem]);
      }
    } catch {
      setErrorEnvio("Error de conexión al enviar el mensaje.");
    } finally {
      setEnviando(false);
    }
  }

  async function confirmarEliminarMensaje() {
    if (!mensajeAEliminar) return;

    const id = mensajeAEliminar;
    setEliminandoMensaje(true);
    setErrorEnvio(null);

    try {
      const res = await fetch(`/api/mensajes/mensaje/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "No se pudo eliminar el mensaje.");
      }

      setMensajes((prev) => prev.filter((m) => m.id !== id));
      setMensajeAEliminar(null);
      void refrescarListaConversaciones();
    } catch (err) {
      setErrorEnvio(
        err instanceof Error ? err.message : "Error al eliminar el mensaje.",
      );
      setMensajeAEliminar(null);
    } finally {
      setEliminandoMensaje(false);
    }
  }

  return (
    <div className="pg-card grid grid-cols-1 md:grid-cols-3 overflow-hidden min-h-[540px]">
      {/* Columna izquierda: buscador y conversaciones */}
      <aside className="md:col-span-1 border-b md:border-b-0 md:border-r border-[var(--border)] flex flex-col">
        <div className="p-3 border-b border-[var(--border)]">
          <input
            type="search"
            value={busqueda}
            onChange={(e) => {
              const valor = e.target.value;
              setBusqueda(valor);
              if (valor.trim().length < 2) {
                setResultadosBusqueda([]);
              }
            }}
            placeholder="Buscar usuario para escribir..."
            className="pg-input"
          />

          {buscando && (
            <p className="text-xs text-[var(--muted)] mt-2 mb-0">Buscando...</p>
          )}

          {resultadosBusqueda.length > 0 && (
            <ul className="mt-2 border border-[var(--border)] rounded-xl bg-[var(--surface-raised)] divide-y divide-[var(--border)] max-h-48 overflow-y-auto list-none p-0 mb-0">
              {resultadosBusqueda.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => seleccionarUsuarioDeBusqueda(u)}
                    className="w-full text-left px-3 py-2 hover:bg-[var(--surface-hover)] flex items-center gap-2 text-sm cursor-pointer"
                  >
                    <span className="font-medium text-[var(--text)] truncate">
                      {u.displayName}
                    </span>
                    <span className="text-xs text-[var(--muted)] truncate">
                      @{u.username}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)]">
          {conversaciones.length === 0 ? (
            <p className="p-4 text-sm text-[var(--muted)] text-center m-0">
              Aún no tienes conversaciones. Busca un usuario arriba para empezar.
            </p>
          ) : (
            conversaciones.map((conv) => {
              const activa = conv.id === conversacionActivaId;
              const vistaPrevia = conv.ultimoMensaje
                ? conv.ultimoMensaje.content ||
                  (conv.ultimoMensaje.imageUrl ? "📷 Imagen" : "")
                : "";

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => void abrirConversacion(conv.id)}
                  className={`w-full text-left p-3 flex items-center gap-3 hover:bg-[var(--surface-hover)] transition-colors cursor-pointer ${
                    activa ? "bg-[var(--surface-raised)]" : ""
                  }`}
                >
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-[var(--border)] bg-[#314f3d] flex items-center justify-center font-bold text-sm text-[#eaffdb] flex-shrink-0">
                    {conv.otroUsuario.avatarUrl ? (
                      <Image
                        src={conv.otroUsuario.avatarUrl}
                        alt={conv.otroUsuario.displayName}
                        width={40}
                        height={40}
                        unoptimized
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      conv.otroUsuario.displayName.charAt(0).toUpperCase()
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[var(--text)] truncate">
                        {conv.otroUsuario.displayName}
                      </span>
                      {conv.noLeidos > 0 && (
                        <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[var(--accent)] text-[#0e1c14] text-xs font-bold">
                          {conv.noLeidos}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--muted)] truncate m-0">
                      {conv.ultimoMensaje
                        ? `${conv.ultimoMensaje.senderId === usuarioActualId ? "Tú: " : ""}${vistaPrevia}`
                        : `@${conv.otroUsuario.username}`}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Columna derecha: hilo de mensajes */}
      <section className="md:col-span-2 flex flex-col">
        {!otroUsuarioActivo ? (
          <div className="flex-1 flex items-center justify-center p-6 text-center text-[var(--muted)] text-sm">
            Selecciona una conversación o busca un usuario para enviar un mensaje privado.
          </div>
        ) : (
          <>
            <header className="p-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
              <div>
                <Link
                  href={`/perfil/${otroUsuarioActivo.username}`}
                  className="font-semibold text-[var(--text)] hover:underline"
                >
                  {otroUsuarioActivo.displayName}
                </Link>
                <p className="text-xs text-[var(--muted)] m-0">
                  @{otroUsuarioActivo.username}
                </p>
              </div>

              {conversacionActivaId && (
                <button
                  type="button"
                  onClick={() => void abrirConversacion(conversacionActivaId)}
                  className="pg-btn-secundario text-xs"
                >
                  Actualizar
                </button>
              )}
            </header>

            <div
              ref={hiloRef}
              className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 max-h-[420px]"
            >
              {cargandoHilo ? (
                <p className="text-sm text-[var(--muted)]">Cargando mensajes...</p>
              ) : mensajes.length === 0 ? (
                <p className="text-sm text-[var(--muted)] text-center my-auto">
                  Todavía no hay mensajes. Escribe el primero abajo.
                </p>
              ) : (
                mensajes.map((msg) => {
                  const esMio = msg.senderId === usuarioActualId;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col max-w-[80%] ${
                        esMio ? "self-end items-end" : "self-start items-start"
                      }`}
                    >
                      <div
                        className={`px-3.5 py-2 rounded-xl text-sm whitespace-pre-wrap break-words ${
                          esMio
                            ? "bg-[var(--accent)] text-[#0e1c14] font-medium"
                            : "bg-[var(--surface-raised)] text-[var(--text)] border border-[var(--border)]"
                        }`}
                      >
                        {msg.imageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setImagenAmpliada(msg.imageUrl ?? null)
                            }
                            aria-label="Ampliar imagen del mensaje"
                            className="mb-1.5 block p-0 border-0 rounded-lg overflow-hidden bg-black/20 cursor-zoom-in hover:opacity-95 transition-opacity"
                          >
                            <Image
                              src={msg.imageUrl}
                              alt="Imagen adjunta en el mensaje"
                              width={360}
                              height={280}
                              unoptimized
                              className="max-h-60 w-auto object-cover"
                            />
                          </button>
                        )}
                        {msg.content && <span>{msg.content}</span>}
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[11px] text-[var(--muted)]">
                        <time>{formatearTiempo(new Date(msg.createdAt))}</time>
                        {esMio && (
                          <>
                            <span>{msg.read ? "· Leído" : "· Enviado"}</span>
                            <button
                              type="button"
                              onClick={() => setMensajeAEliminar(msg.id)}
                              className="bg-transparent border-0 p-0 text-[11px] text-[var(--muted)] hover:text-[#f5b4b4] cursor-pointer"
                            >
                              · Eliminar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-3 border-t border-[var(--border)] flex flex-col gap-2">
              {errorEnvio && (
                <p className="text-xs text-[#f5b4b4] m-0">{errorEnvio}</p>
              )}

              {imagenAdjunta && (
                <div className="flex items-center gap-3 p-2 rounded-lg bg-[var(--surface-raised)] border border-[var(--border)]">
                  <Image
                    src={imagenAdjunta}
                    alt="Vista previa de imagen a enviar"
                    width={56}
                    height={56}
                    unoptimized
                    className="w-14 h-14 rounded object-cover"
                  />
                  <span className="text-xs text-[var(--muted)] flex-1">
                    Imagen lista para enviar
                  </span>
                  <button
                    type="button"
                    onClick={() => setImagenAdjunta("")}
                    className="pg-btn-secundario text-xs"
                  >
                    Quitar
                  </button>
                </div>
              )}

              {puedeResponder ? (
                <form onSubmit={handleEnviar} className="flex flex-wrap gap-2 items-start">
                  <SubirImagen
                    carpeta="mensajes"
                    maxLado={1400}
                    etiqueta={imagenAdjunta ? "Cambiar" : "Foto"}
                    deshabilitado={enviando}
                    alSubir={(url) => setImagenAdjunta(url)}
                  />
                  <input
                    type="text"
                    maxLength={2000}
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    placeholder="Escribe un mensaje..."
                    className="pg-input flex-1 min-w-[160px]"
                  />
                  <button
                    type="submit"
                    disabled={enviando || (!texto.trim() && !imagenAdjunta)}
                    className="pg-btn"
                  >
                    {enviando ? "Enviando..." : "Enviar"}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-[var(--muted)] text-center py-2 m-0">
                  {motivoBloqueo ??
                    "Este usuario solo acepta mensajes de sus amistades."}
                </p>
              )}
            </div>
          </>
        )}
      </section>

      <ModalConfirmacion
        abierto={mensajeAEliminar !== null}
        titulo="Eliminar mensaje"
        descripcion="¿Seguro que quieres eliminar este mensaje de la conversación?"
        textoConfirmar="Eliminar"
        cargando={eliminandoMensaje}
        onConfirmar={() => void confirmarEliminarMensaje()}
        onCancelar={() => setMensajeAEliminar(null)}
      />

      <VisorImagen
        url={imagenAmpliada}
        alt="Imagen adjunta en el mensaje"
        alCerrar={() => setImagenAmpliada(null)}
      />
      
    </div>
  );
}