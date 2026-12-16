import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContadorNoLeidos } from "@/components/mensajes/contador-no-leidos";
import { ContadorNotificaciones } from "@/components/notificaciones/contador-notificaciones";

vi.mock("next/navigation", () => ({
  usePathname: () => "/inicio",
}));

function definirVisibilidad(estado: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: estado,
  });
}

describe("Polling ligero en contadores", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    definirVisibilidad("visible");
  });

  afterEach(() => {
    cleanup();
    definirVisibilidad("visible");
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("ContadorNoLeidos actualiza cada 25s cuando la pestaña es visible", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ totalNoLeidos: 1 }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ totalNoLeidos: 4 }), { status: 200 }),
      );

    render(<ContadorNoLeidos inicial={0} />);

    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByLabelText("1 mensajes sin leer")).toHaveTextContent("1");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(25000);
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText("4 mensajes sin leer")).toHaveTextContent("4");
  });

  it("ContadorNotificaciones no consulta en segundo plano y refresca al volver a la pestaña", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ totalNoLeidos: 0 }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ totalNoLeidos: 3 }), { status: 200 }),
      );

    render(<ContadorNotificaciones inicial={0} />);

    await act(async () => {
      await Promise.resolve();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    definirVisibilidad("hidden");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(25000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    definirVisibilidad("visible");
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(
      screen.getByLabelText("3 notificaciones sin leer"),
    ).toHaveTextContent("3");
  });
});