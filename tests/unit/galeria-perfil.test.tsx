import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GaleriaPerfil } from "@/components/perfil/galeria-perfil";

describe("GaleriaPerfil", () => {
  afterEach(() => {
    cleanup();
  });

  it("muestra estado vacío si no hay fotos", () => {
    render(<GaleriaPerfil fotos={[]} />);

    expect(
      screen.getByText("Este usuario todavía no ha subido ninguna foto."),
    ).toBeInTheDocument();
  });

  it("abre el visor ampliado con enlace a la publicación al pulsar una foto", () => {
    render(
      <GaleriaPerfil
        fotos={[
          {
            id: "post-1",
            imageUrl: "https://ejemplo.com/paisaje.webp",
            content: "Atardecer en la sierra",
            createdAt: "2026-12-16T10:00:00.000Z",
          },
        ]}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Ver foto: Atardecer/ }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Atardecer en la sierra",
    });
    expect(dialogo).toBeInTheDocument();

    const enlace = screen.getByRole("link", { name: "Ver publicación" });
    expect(enlace).toHaveAttribute("href", "/publicaciones/post-1");

    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});