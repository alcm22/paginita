import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import {
  contarPublicacionesNuevas,
  type FiltroFeed,
} from "@/features/publicaciones/consultar-publicaciones";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(request.url);
  const desdeRaw = searchParams.get("desde")?.trim() ?? "";
  const filtroRaw = searchParams.get("filtro");
  const busqueda = (searchParams.get("q")?.trim() ?? "").slice(0, 100);

  if (!desdeRaw) {
    return NextResponse.json(
      { error: "Falta la fecha de referencia." },
      { status: 400 },
    );
  }

  const desde = new Date(desdeRaw);
  if (Number.isNaN(desde.getTime())) {
    return NextResponse.json(
      { error: "La fecha de referencia no es válida." },
      { status: 400 },
    );
  }

  const filtro: FiltroFeed = filtroRaw === "todos" ? "todos" : "amigos";

  try {
    const total = await contarPublicacionesNuevas(
      session.user.id,
      filtro,
      desde,
      busqueda,
    );

    return NextResponse.json({ total });
  } catch (error) {
    console.error("Error al comprobar publicaciones nuevas:", error);
    return NextResponse.json(
      { error: "No se pudieron comprobar las publicaciones nuevas." },
      { status: 500 },
    );
  }
}