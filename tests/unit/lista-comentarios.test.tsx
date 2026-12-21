import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const { refreshMock } = vi.hoisted(() => ({
  refreshMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: refreshMock,
  }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/publicaciones/formulario-comentarios", () => ({
  FormularioComentario: () => <div data-testid="formulario-comentario" />,
}));

vi.mock("@/components/publicaciones/formulario-respuesta", () => ({
  FormularioRespuesta: () => <div data-testid="formulario-respuesta" />,
}));

import { ListaComentarios } from "../../components/publicaciones/lista-comentarios";

const comentariosMock = [
  {
    id: "com-1",
    content: "Primer comentario",
    createdAt: new Date("2026-12-20T10:00:00.000Z"),
    author: {
      id: "user-1",
      displayName: "Ana",
      username: "ana",
      avatarUrl: null,
    },
    replies: [
      {
        id: "rep-1",
        content: "Primera respuesta",
        createdAt: new Date("2026-12-20T10:05:00.000Z"),
        author: {
          id: "user-2",
          displayName: "Luis",
          username: "luis",
          avatarUrl: null,
        },
      },
      {
        id: "rep-2",
        content: "Segunda respuesta",
        createdAt: new Date("2026-12-20T10:06:00.000Z"),
        author: {
          id: "user-1",
          displayName: "Ana",
          username: "ana",
          avatarUrl: null,
        },
      },
    ],
  },
];

describe("ListaComentarios", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("muestra el contador visible y mantiene comentarios y respuestas plegados al inicio", () => {
    render(
      <ListaComentarios
        publicacionId="post-1"
        usuarioActualId="user-1"
        comentarios={comentariosMock}
      />,
    );

    const botonComentarios = screen.getByRole("button", {
      name: /Comentarios \(1 · 2 respuestas\)/,
    });
    expect(botonComentarios.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Primer comentario")).toBeNull();

    fireEvent.click(botonComentarios);

    expect(botonComentarios.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Primer comentario")).toBeTruthy();
    expect(screen.queryByText("Primera respuesta")).toBeNull();

    const botonRespuestas = screen.getByRole("button", {
      name: "Ver 2 respuestas",
    });
    fireEvent.click(botonRespuestas);

    expect(screen.getByText("Primera respuesta")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Ocultar 2 respuestas" }),
    ).toBeTruthy();
  });

  it("muestra los comentarios desplegados cuando abiertoPorDefecto es true", () => {
    render(
      <ListaComentarios
        publicacionId="post-1"
        usuarioActualId="user-1"
        comentarios={comentariosMock}
        abiertoPorDefecto
      />,
    );

    expect(screen.getByText("Primer comentario")).toBeTruthy();
    expect(screen.queryByText("Primera respuesta")).toBeNull();
  });
});