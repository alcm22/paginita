"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { MenuOpciones } from "@/components/ui/menu-opciones";
import { ModalConfirmacion } from "@/components/ui/modal-confirmacion";
import { SubirImagen } from "@/components/ui/subir-imagen";
import { TextoConMenciones } from "@/components/ui/texto-con-menciones";
import { useToast } from "@/components/ui/toast";
import { VisorImagen } from "@/components/ui/visor-imagen";

type Props = {
  publicacionId: string;
  contenidoInicial: string;
  imagenUrl?: string | null;
  esAutor: boolean;
};

export function CuerpoPublicacion({
  publicacionId,
  contenidoInicial,
  imagenUrl,
  esAutor,
}: Props) {
  const router = useRouter();
  const { mostrarToast } = useToast();
  const [editando, setEditando] = useState(false);
  const [contenido, setContenido] = useState(contenidoInicial);
  const [imageUrlEditada, setImageUrlEditada] = useState(imagenUrl ?? "");
  const [guardando, setGuardando] = useState(false);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  const [verImagen, setVerImagen] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardarEdicion(e: React.FormEvent) {
    e.preventDefault();
    const limpio = contenido.trim();
    const imagenLimpia = imageUrlEditada.trim();
    if (!limpio && !imagenLimpia) return;

    setGuardando(true);
    setError(null);

    try {
      const res = await fetch(`/api/publicaciones/${publicacionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: limpio,
          imageUrl: imagenLimpia || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error al editar");
      }

      setEditando(false);
      mostrarToast("Publicación actualizada", "exito");
      router.refresh();
    } catch (err: unknown) {
      const mensaje = err instanceof Error ? err.message : "Error inesperado";
      setError(mensaje);
      mostrarToast(mensaje, "error");
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar() {
    setEliminando(true);
    setError(null);

    try {
      const res = await fetch(`/api/publicaciones/${publicacionId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error al eliminar");
      }

      setConfirmarEliminar(false);
      mostrarToast("Publicación eliminada", "exito");
      router.refresh();
    } catch (err: unknown) {
      const mensaje = err instanceof Error ? err.message : "Error al eliminar";
      setError(mensaje);
      mostrarToast(mensaje, "error");
      setConfirmarEliminar(false);
    } finally {
      setEliminando(false);
    }
  }

  if (editando) {
    return (
      <form onSubmit={guardarEdicion} className="mt-3 flex flex-col gap-3">
        <textarea
          value={contenido}
          onChange={(e) => setContenido(e.target.value)}
          rows={3}
          maxLength={5000}
          placeholder="Texto de la publicación..."
          className="pg-input"
        />

        <div className="flex flex-wrap items-center gap-2">
          <SubirImagen
            carpeta="publicaciones"
            maxLado={1600}
            etiqueta={imageUrlEditada ? "Cambiar imagen" : "Añadir imagen"}
            deshabilitado={guardando}
            alSubir={(url) => setImageUrlEditada(url)}
          />

          {imageUrlEditada && (
            <button
              type="button"
              disabled={guardando}
              onClick={() => setImageUrlEditada("")}
              className="pg-btn-secundario text-xs"
            >
              Quitar imagen
            </button>
          )}
        </div>

        {imageUrlEditada && (
          <div className="rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--background)] max-w-sm">
            <Image
              src={imageUrlEditada}
              alt="Vista previa al editar"
              width={400}
              height={300}
              unoptimized
              className="w-full max-h-52 object-cover"
            />
          </div>
        )}

        {error && <p className="text-xs text-[#f5b4b4] m-0">{error}</p>}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={guardando || (!contenido.trim() && !imageUrlEditada.trim())}
            className="pg-btn text-xs px-3 py-1.5"
          >
            {guardando ? "Guardando..." : "Guardar"}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditando(false);
              setContenido(contenidoInicial);
              setImageUrlEditada(imagenUrl ?? "");
              setError(null);
            }}
            className="pg-btn-secundario text-xs px-3 py-1.5"
          >
            Cancelar
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="mt-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {contenidoInicial && (
            <p className="texto-publicacion !mt-0"><TextoConMenciones texto={contenidoInicial} /></p>
          )}
        </div>

        {esAutor && (
          <MenuOpciones
            etiquetaAria="Opciones de la publicación"
            opciones={[
              {
                etiqueta: "Editar",
                onClick: () => {
                  setError(null);
                  setContenido(contenidoInicial);
                  setImageUrlEditada(imagenUrl ?? "");
                  setEditando(true);
                },
              },
              {
                etiqueta: "Eliminar",
                peligroso: true,
                deshabilitado: eliminando,
                onClick: () => setConfirmarEliminar(true),
              },
            ]}
          />
        )}
      </div>

      {imagenUrl && (
        <button
          type="button"
          onClick={() => setVerImagen(true)}
          aria-label="Ampliar imagen de la publicación"
          className="mt-3 block w-full p-0 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--background)] cursor-zoom-in hover:opacity-95 transition-opacity"
        >
          <Image
            src={imagenUrl}
            alt="Imagen de la publicación"
            width={800}
            height={600}
            unoptimized
            className="w-full max-h-[480px] object-cover"
          />
        </button>
      )}

      {error && (
        <p role="alert" className="pg-alerta-error text-xs mt-3 mb-0">
          {error}
        </p>
      )}

      <ModalConfirmacion
        abierto={confirmarEliminar}
        titulo="Eliminar publicación"
        descripcion="¿Seguro que quieres eliminar esta publicación? También se borrarán sus comentarios y me gusta."
        textoConfirmar="Eliminar"
        cargando={eliminando}
        onConfirmar={() => void eliminar()}
        onCancelar={() => setConfirmarEliminar(false)}
      />

      <VisorImagen
        url={verImagen && imagenUrl ? imagenUrl : null}
        alt="Imagen de la publicación"
        alCerrar={() => setVerImagen(false)}
      />
      
    </div>
  );
}