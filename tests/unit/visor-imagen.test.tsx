import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VisorImagen } from "@/components/ui/visor-imagen";

describe("VisorImagen", () => {
  afterEach(() => {
    cleanup();
  });

  it("no renderiza nada si la url es null", () => {
    render(<VisorImagen url={null} alCerrar={vi.fn()} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("muestra la imagen ampliada y cierra con botón, fondo y tecla Escape", () => {
    const alCerrar = vi.fn();
    render(
      <VisorImagen
        url="https://ejemplo.com/foto.webp"
        alt="Foto de prueba"
        alCerrar={alCerrar}
      />,
    );

    const dialogo = screen.getByRole("dialog", { name: "Foto de prueba" });
    expect(dialogo).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Foto de prueba" })).toHaveAttribute(
      "src",
      "https://ejemplo.com/foto.webp",
    );

    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(alCerrar).toHaveBeenCalledTimes(1);

    fireEvent.click(dialogo);
    expect(alCerrar).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(alCerrar).toHaveBeenCalledTimes(3);
  });
});