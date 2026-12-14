import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { obtenerIdsBloqueados } from "@/features/bloqueos/consultar-bloqueos";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Debes iniciar sesión." },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";

  if (q.length < 2) {
    return NextResponse.json([]);
  }

  try {
    const bloqueadosIds = await obtenerIdsBloqueados(session.user.id);

    const usuarios = await prisma.user.findMany({
      where: {
        id:
          bloqueadosIds.length > 0
            ? { notIn: [session.user.id, ...bloqueadosIds] }
            : { not: session.user.id },
        OR: [
          { username: { contains: q, mode: "insensitive" } },
          { displayName: { contains: q, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        displayName: true,
        username: true,
        avatarUrl: true,
      },
      take: 10,
    });

    return NextResponse.json(usuarios);
  } catch (error) {
    console.error("Error al buscar usuarios:", error);
    return NextResponse.json(
      { error: "Error interno al buscar usuarios." },
      { status: 500 },
    );
  }
}