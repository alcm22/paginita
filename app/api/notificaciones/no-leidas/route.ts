import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { contarNotificacionesNoLeidas } from "@/features/notificaciones/consultar-notificaciones";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  try {
    const totalNoLeidos = await contarNotificacionesNoLeidas(session.user.id);
    return NextResponse.json({ totalNoLeidos });
  } catch (error) {
    console.error("Error al contar notificaciones no leídas:", error);
    return NextResponse.json(
      { error: "No se ha podido obtener el contador." },
      { status: 500 },
    );
  }
}