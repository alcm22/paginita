import Link from "next/link";
import type { ReactNode } from "react";

const REGEX_MENCION = /(^|[^a-zA-Z0-9_])(@([a-zA-Z0-9_]{3,30}))/g;

export function TextoConMenciones({ texto }: { texto: string }) {
  const partes: ReactNode[] = [];
  let ultimoIndice = 0;
  let indiceClave = 0;

  for (const match of texto.matchAll(REGEX_MENCION)) {
    const indiceInicio = match.index ?? 0;
    const prefijo = match[1] ?? "";
    const mencionCompleta = match[2] ?? "";
    const username = match[3] ?? "";

    const inicioMencion = indiceInicio + prefijo.length;

    if (inicioMencion > ultimoIndice) {
      partes.push(texto.slice(ultimoIndice, inicioMencion));
    }

    partes.push(
      <Link
        key={`m-${indiceClave++}-${username}`}
        href={`/perfil/${username.toLowerCase()}`}
        className="text-[var(--accent-strong)] font-semibold hover:underline"
      >
        {mencionCompleta}
      </Link>,
    );

    ultimoIndice = inicioMencion + mencionCompleta.length;
  }

  if (ultimoIndice < texto.length) {
    partes.push(texto.slice(ultimoIndice));
  }

  if (partes.length === 0) {
    return <>{texto}</>;
  }

  return <>{partes}</>;
}