import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastProvider, useToast } from "@/components/ui/toast";

function DemoToasts() {
  const { mostrarToast } = useToast();

  return (
    <div>
      <button
        type="button"
        onClick={() => mostrarToast("Enlace copiado", "exito")}
      >
        Lanzar éxito
      </button>
      <button
        type="button"
        onClick={() => mostrarToast("Fallo de red", "error")}
      >
        Lanzar error
      </button>
      <button type="button" onClick={() => mostrarToast("Aviso 1")}>
        Lanzar 1
      </button>
      <button type="button" onClick={() => mostrarToast("Aviso 2")}>
        Lanzar 2
      </button>
      <button type="button" onClick={() => mostrarToast("Aviso 3")}>
        Lanzar 3
      </button>
      <button type="button" onClick={() => mostrarToast("Aviso 4")}>
        Lanzar 4
      </button>
    </div>
  );
}

describe("ToastProvider y useToast", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("muestra un toast y permite cerrarlo manualmente", () => {
    render(
      <ToastProvider>
        <DemoToasts />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Lanzar éxito" }));

    expect(screen.getByRole("status")).toHaveTextContent("Enlace copiado");

    fireEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));

    expect(screen.queryByText("Enlace copiado")).not.toBeInTheDocument();
  });

  it("cierra automáticamente el toast tras 3,5 segundos", () => {
    vi.useFakeTimers();

    render(
      <ToastProvider>
        <DemoToasts />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Lanzar error" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Fallo de red");

    act(() => {
      vi.advanceTimersByTime(3500);
    });

    expect(screen.queryByText("Fallo de red")).not.toBeInTheDocument();
  });

  it("mantiene un máximo de 3 avisos visibles a la vez", () => {
    render(
      <ToastProvider>
        <DemoToasts />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Lanzar 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Lanzar 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Lanzar 3" }));
    fireEvent.click(screen.getByRole("button", { name: "Lanzar 4" }));

    expect(screen.queryByText("Aviso 1")).not.toBeInTheDocument();
    expect(screen.getByText("Aviso 2")).toBeInTheDocument();
    expect(screen.getByText("Aviso 3")).toBeInTheDocument();
    expect(screen.getByText("Aviso 4")).toBeInTheDocument();
  });
});