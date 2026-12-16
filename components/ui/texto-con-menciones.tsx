import Link from "next/link";
import type { ReactNode } from "react";

const REGEX_ENLACES =
  /(^|[^\p{L}\p{N}_])((@([a-zA-Z0-9_]{3,30}))|(#([\p{L}\p{N}_]{2,40})))/gu;

export function TextoConMenciones({ texto }: { texto: string }) {
  const partes: ReactNode[] = [];
  let ultimoIndice = 0;
  let indiceClave = 0;

  for (const match of texto.matchAll(REGEX_ENLACES)) {
    const indiceInicio = match.index ?? 0;
    const prefijo = match[1] ?? "";
    const tokenCompleto = match[2] ?? "";
    const username = match[4];
    const etiqueta = match[6];

    const inicioToken = indiceInicio + prefijo.length;

    if (inicioToken > ultimoIndice) {
      partes.push(texto.slice(ultimoIndice, inicioToken));
    }

    if (username) {
      partes.push(
        <Link
          key={`m-${indiceClave++}-${username}`}
          href={`/perfil/${username.toLowerCase()}`}
          className="text-[var(--accent-strong)] font-semibold hover:underline"
        >
          {tokenCompleto}
        </Link>,
      );
    } else if (etiqueta) {
      partes.push(
        <Link
          key={`h-${indiceClave++}-${etiqueta}`}
          href={`/inicio?filtro=todos&q=${encodeURIComponent(`#${etiqueta}`)}`}
          className="text-[var(--accent)] font-semibold hover:underline"
        >
          {tokenCompleto}
        </Link>,
      );
    }

    ultimoIndice = inicioToken + tokenCompleto.length;
  }

  if (ultimoIndice < texto.length) {
    partes.push(texto.slice(ultimoIndice));
  }

  if (partes.length === 0) {
    return <>{texto}</>;
  }

  return <>{partes}</>;
}