"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FormularioComentario } from "@/components/publicaciones/formulario-comentarios";
import { formatearTiempo } from "@/features/fechas/formatear-tiempo";
import { FormularioRespuesta } from "@/components/publicaciones/formulario-respuesta";
import { MenuOpciones } from "@/components/ui/menu-opciones";
import { ModalConfirmacion } from "@/components/ui/modal-confirmacion";
import { TextoConMenciones } from "@/components/ui/texto-con-menciones";

type RespuestaComentario = {
  id: string;
  content: string;
  createdAt: Date;
  author: {
    id: string;
    displayName: string;
    username: string;
    avatarUrl: string | null;
  };
};

type Comentario = {
  id: string;
  content: string;
  createdAt: Date;
  author: {
    id: string;
    displayName: string;
    username: string;
    avatarUrl: string | null;
  };
  replies: RespuestaComentario[];
};

type ListaComentariosProps = {
  publicacionId: string;
  usuarioActualId: string;
  comentarios: Comentario[];
  abiertoPorDefecto?: boolean;
};

type ConfirmacionPendiente =
  | { tipo: "comentario"; comentarioId: string }
  | { tipo: "respuesta"; comentarioId: string; respuestaId: string };

export function ListaComentarios({
  publicacionId,
  usuarioActualId,
  comentarios,
  abiertoPorDefecto = false,
}: ListaComentariosProps) {
  const router = useRouter();
  const [comentariosAbiertos, setComentariosAbiertos] =
    useState(abiertoPorDefecto);
  const [respuestasAbiertas, setRespuestasAbiertas] = useState<
    Record<string, boolean>
  >({});
  const [comentarioEnEdicion, setComentarioEnEdicion] = useState<string | null>(
    null,
  );
  const [contenidoEditado, setContenidoEditado] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorEdicion, setErrorEdicion] = useState("");
  const [errorEliminacion, setErrorEliminacion] = useState("");
  const [respuestaEnEdicion, setRespuestaEnEdicion] = useState<string | null>(
    null,
  );
  const [contenidoRespuestaEditado, setContenidoRespuestaEditado] =
    useState("");
  const [errorEdicionRespuesta, setErrorEdicionRespuesta] = useState("");
  const [confirmacion, setConfirmacion] =
    useState<ConfirmacionPendiente | null>(null);
  const [respondiendoA, setRespondiendoA] = useState<string | null>(null);

  const totalComentarios = comentarios.length;
  const totalRespuestas = comentarios.reduce(
    (total, comentario) => total + comentario.replies.length,
    0,
  );

  const etiquetaContador =
    totalRespuestas > 0
      ? `Comentarios (${totalComentarios} · ${totalRespuestas} ${totalRespuestas === 1 ? "respuesta" : "respuestas"})`
      : `Comentarios (${totalComentarios})`;

  function actualizarComentarios() {
    router.refresh();
  }

  async function guardarComentario(comentarioId: string) {
    const texto = contenidoEditado.trim();

    if (!texto) {
      setErrorEdicion("El comentario no puede estar vacío.");
      return;
    }

    if (texto.length > 2000) {
      setErrorEdicion("El comentario no puede superar los 2000 caracteres.");
      return;
    }

    setGuardando(true);
    setErrorEdicion("");

    try {
      const respuesta = await fetch(
        `/api/publicaciones/${publicacionId}/comentarios/${comentarioId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content: texto }),
        },
      );

      const datos: unknown = await respuesta.json();

      if (
        !respuesta.ok ||
        typeof datos !== "object" ||
        datos === null ||
        !("comentario" in datos)
      ) {
        const mensaje =
          typeof datos === "object" &&
          datos !== null &&
          "error" in datos &&
          typeof datos.error === "string"
            ? datos.error
            : "No se ha podido actualizar el comentario.";

        throw new Error(mensaje);
      }

      setComentarioEnEdicion(null);
      setContenidoEditado("");
      router.refresh();
    } catch (errorDesconocido) {
      setErrorEdicion(
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : "Ha ocurrido un error al guardar el comentario.",
      );
    } finally {
      setGuardando(false);
    }
  }

  async function guardarRespuesta(comentarioId: string, respuestaId: string) {
    const texto = contenidoRespuestaEditado.trim();

    if (!texto) {
      setErrorEdicionRespuesta("La respuesta no puede estar vacía.");
      return;
    }

    if (texto.length > 2000) {
      setErrorEdicionRespuesta(
        "La respuesta no puede superar los 2000 caracteres.",
      );
      return;
    }

    setGuardando(true);
    setErrorEdicionRespuesta("");

    try {
      const respuesta = await fetch(
        `/api/publicaciones/${publicacionId}/comentarios/${comentarioId}/respuestas/${respuestaId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content: texto }),
        },
      );

      const datos: unknown = await respuesta.json();

      if (
        !respuesta.ok ||
        typeof datos !== "object" ||
        datos === null ||
        !("respuesta" in datos)
      ) {
        const mensaje =
          typeof datos === "object" &&
          datos !== null &&
          "error" in datos &&
          typeof datos.error === "string"
            ? datos.error
            : "No se ha podido actualizar la respuesta.";

        throw new Error(mensaje);
      }

      setRespuestaEnEdicion(null);
      setContenidoRespuestaEditado("");
      router.refresh();
    } catch (errorDesconocido) {
      setErrorEdicionRespuesta(
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : "Ha ocurrido un error al guardar la respuesta.",
      );
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarEliminacion() {
    if (!confirmacion) return;

    setErrorEliminacion("");
    setGuardando(true);

    const url =
      confirmacion.tipo === "comentario"
        ? `/api/publicaciones/${publicacionId}/comentarios/${confirmacion.comentarioId}`
        : `/api/publicaciones/${publicacionId}/comentarios/${confirmacion.comentarioId}/respuestas/${confirmacion.respuestaId}`;

    try {
      const respuesta = await fetch(url, { method: "DELETE" });
      const datos: unknown = await respuesta.json();

      if (
        !respuesta.ok ||
        typeof datos !== "object" ||
        datos === null ||
        !("eliminado" in datos) ||
        datos.eliminado !== true
      ) {
        const mensaje =
          typeof datos === "object" &&
          datos !== null &&
          "error" in datos &&
          typeof datos.error === "string"
            ? datos.error
            : "No se ha podido eliminar.";

        throw new Error(mensaje);
      }

      if (
        confirmacion.tipo === "comentario" &&
        comentarioEnEdicion === confirmacion.comentarioId
      ) {
        setComentarioEnEdicion(null);
        setContenidoEditado("");
      }

      if (
        confirmacion.tipo === "respuesta" &&
        respuestaEnEdicion === confirmacion.respuestaId
      ) {
        setRespuestaEnEdicion(null);
        setContenidoRespuestaEditado("");
      }

      setConfirmacion(null);
      router.refresh();
    } catch (errorDesconocido) {
      setErrorEliminacion(
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : "Ha ocurrido un error al eliminar.",
      );
      setConfirmacion(null);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section
      className="lista-comentarios"
      aria-label="Comentarios de la publicación"
    >
      <button
        type="button"
        className="btn-toggle-comentarios"
        aria-expanded={comentariosAbiertos}
        onClick={() => setComentariosAbiertos((prev) => !prev)}
      >
        <span>{etiquetaContador}</span>
        <span aria-hidden="true">{comentariosAbiertos ? "▾" : "▸"}</span>
      </button>

      {comentariosAbiertos && (
        <>
          {errorEliminacion && (
            <p role="alert" className="pg-alerta-error text-xs m-0">
              {errorEliminacion}
            </p>
          )}

          {comentarios.length === 0 ? (
            <p className="comentarios-vacios">
              Todavía no hay comentarios. ¡Sé la primera persona en comentar!
            </p>
          ) : (
            <ul>
              {comentarios.map((comentario) => {
                const respuestasDesplegadas = Boolean(
                  respuestasAbiertas[comentario.id],
                );

                return (
                  <li key={comentario.id} className="comentario">
                    <div className="comentario-cabecera">
                      <strong>{comentario.author.displayName}</strong>
                      <span>@{comentario.author.username}</span>
                      <time dateTime={comentario.createdAt.toISOString()}>
                        {formatearTiempo(comentario.createdAt)}
                      </time>

                      {comentario.author.id === usuarioActualId && (
                        <div className="ml-auto">
                          <MenuOpciones
                            etiquetaAria="Opciones del comentario"
                            opciones={[
                              {
                                etiqueta: "Editar",
                                deshabilitado: guardando,
                                onClick: () => {
                                  setComentarioEnEdicion(comentario.id);
                                  setContenidoEditado(comentario.content);
                                  setErrorEdicion("");
                                },
                              },
                              {
                                etiqueta: "Eliminar",
                                peligroso: true,
                                deshabilitado: guardando,
                                onClick: () =>
                                  setConfirmacion({
                                    tipo: "comentario",
                                    comentarioId: comentario.id,
                                  }),
                              },
                            ]}
                          />
                        </div>
                      )}
                    </div>

                    {comentarioEnEdicion === comentario.id ? (
                      <div className="comentario-edicion">
                        <textarea
                          value={contenidoEditado}
                          onChange={(evento) =>
                            setContenidoEditado(evento.target.value)
                          }
                          maxLength={2000}
                          rows={3}
                          aria-label="Editar comentario"
                          disabled={guardando}
                        />

                        {errorEdicion && <p role="alert">{errorEdicion}</p>}

                        <div className="comentario-edicion-acciones">
                          <button
                            type="button"
                            disabled={guardando}
                            onClick={() => {
                              setComentarioEnEdicion(null);
                              setContenidoEditado("");
                              setErrorEdicion("");
                            }}
                          >
                            Cancelar
                          </button>

                          <button
                            type="button"
                            disabled={guardando || !contenidoEditado.trim()}
                            onClick={() => guardarComentario(comentario.id)}
                          >
                            {guardando ? "Guardando..." : "Guardar"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p>
                        <TextoConMenciones texto={comentario.content} />
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      {comentario.replies.length > 0 && (
                        <button
                          type="button"
                          aria-expanded={respuestasDesplegadas}
                          onClick={() =>
                            setRespuestasAbiertas((prev) => ({
                              ...prev,
                              [comentario.id]: !prev[comentario.id],
                            }))
                          }
                          className="text-xs font-semibold text-[var(--accent)] hover:text-[var(--accent-strong)] bg-transparent border-0 p-0 cursor-pointer"
                        >
                          {respuestasDesplegadas
                            ? `Ocultar ${comentario.replies.length} ${comentario.replies.length === 1 ? "respuesta" : "respuestas"}`
                            : `Ver ${comentario.replies.length} ${comentario.replies.length === 1 ? "respuesta" : "respuestas"}`}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setRespondiendoA((prev) =>
                            prev === comentario.id ? null : comentario.id,
                          )
                        }
                        className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--accent-strong)] bg-transparent border-0 p-0 cursor-pointer"
                      >
                        {respondiendoA === comentario.id
                          ? "Cancelar respuesta"
                          : "Responder"}
                      </button>
                    </div>

                    {comentario.replies.length > 0 && respuestasDesplegadas && (
                      <ul className="lista-respuestas">
                        {comentario.replies.map((respuesta) => (
                          <li
                            key={respuesta.id}
                            className="respuesta-comentario"
                          >
                            <div className="comentario-cabecera">
                              <strong>{respuesta.author.displayName}</strong>
                              <span>@{respuesta.author.username}</span>
                              <time
                                dateTime={respuesta.createdAt.toISOString()}
                              >
                                {formatearTiempo(respuesta.createdAt)}
                              </time>

                              {respuesta.author.id === usuarioActualId && (
                                <div className="ml-auto">
                                  <MenuOpciones
                                    etiquetaAria="Opciones de la respuesta"
                                    opciones={[
                                      {
                                        etiqueta: "Editar",
                                        deshabilitado: guardando,
                                        onClick: () => {
                                          setRespuestaEnEdicion(respuesta.id);
                                          setContenidoRespuestaEditado(
                                            respuesta.content,
                                          );
                                          setErrorEdicionRespuesta("");
                                        },
                                      },
                                      {
                                        etiqueta: "Eliminar",
                                        peligroso: true,
                                        deshabilitado: guardando,
                                        onClick: () =>
                                          setConfirmacion({
                                            tipo: "respuesta",
                                            comentarioId: comentario.id,
                                            respuestaId: respuesta.id,
                                          }),
                                      },
                                    ]}
                                  />
                                </div>
                              )}
                            </div>

                            {respuestaEnEdicion === respuesta.id ? (
                              <div className="comentario-edicion">
                                <textarea
                                  value={contenidoRespuestaEditado}
                                  onChange={(evento) =>
                                    setContenidoRespuestaEditado(
                                      evento.target.value,
                                    )
                                  }
                                  maxLength={2000}
                                  rows={3}
                                  aria-label="Editar respuesta"
                                  disabled={guardando}
                                />

                                {errorEdicionRespuesta && (
                                  <p role="alert">{errorEdicionRespuesta}</p>
                                )}

                                <div className="comentario-edicion-acciones">
                                  <button
                                    type="button"
                                    disabled={guardando}
                                    onClick={() => {
                                      setRespuestaEnEdicion(null);
                                      setContenidoRespuestaEditado("");
                                      setErrorEdicionRespuesta("");
                                    }}
                                  >
                                    Cancelar
                                  </button>

                                  <button
                                    type="button"
                                    disabled={
                                      guardando ||
                                      !contenidoRespuestaEditado.trim()
                                    }
                                    onClick={() =>
                                      guardarRespuesta(
                                        comentario.id,
                                        respuesta.id,
                                      )
                                    }
                                  >
                                    {guardando ? "Guardando..." : "Guardar"}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p>
                                <TextoConMenciones texto={respuesta.content} />
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}

                    {respondiendoA === comentario.id && (
                      <FormularioRespuesta
                        publicacionId={publicacionId}
                        comentarioId={comentario.id}
                        alResponder={() => {
                          setRespondiendoA(null);
                          setRespuestasAbiertas((prev) => ({
                            ...prev,
                            [comentario.id]: true,
                          }));
                        }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <FormularioComentario
            publicacionId={publicacionId}
            alCrearComentario={actualizarComentarios}
          />

          <ModalConfirmacion
            abierto={confirmacion !== null}
            titulo={
              confirmacion?.tipo === "respuesta"
                ? "Eliminar respuesta"
                : "Eliminar comentario"
            }
            descripcion="¿Seguro que quieres eliminar este elemento? Esta acción no se puede deshacer."
            textoConfirmar="Eliminar"
            cargando={guardando}
            onConfirmar={() => void confirmarEliminacion()}
            onCancelar={() => setConfirmacion(null)}
          />
        </>
      )}
    </section>
  );
}