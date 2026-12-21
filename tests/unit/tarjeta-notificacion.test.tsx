import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

const { refreshMock, fetchMock } = vi.hoisted(() => ({
  refreshMock: vi.fn(),
  fetchMock: vi.fn(),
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
    <a
      href={href}
      className={className}
      onClick={(evento) => evento.preventDefault()}
    >
      {children}
    </a>
  ),
}));

import {
  TarjetaNotificacion,
  type NotificacionItem,
} from "../../components/notificaciones/tarjeta-notificacion";

const notificacionBase: NotificacionItem = {
  id: "notif-1",
  type: "COMMENT",
  read: false,
  createdAt: new Date("2026-12-20T10:00:00.000Z"),
  actor: {
    id: "actor-1",
    displayName: "Ana",
    username: "ana",
    avatarUrl: null,
  },
  post: {
    id: "post-1",
    content: "Hola mundo",
    imageUrl: null,
  },
};

describe("TarjetaNotificacion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("marca la notificación como leída al pulsar sobre la tarjeta y refresca la página", async () => {
    const eventoSpy = vi.fn();
    window.addEventListener("paginita:notificaciones-actualizadas", eventoSpy);

    render(<TarjetaNotificacion notificacion={notificacionBase} />);

    fireEvent.click(screen.getByText("ha comentado en tu publicación."));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/notificaciones/notif-1/leer",
        expect.objectContaining({
          method: "POST",
          keepalive: true,
        }),
      );
      expect(eventoSpy).toHaveBeenCalledTimes(1);
      expect(refreshMock).toHaveBeenCalledTimes(1);
    });

    window.removeEventListener(
      "paginita:notificaciones-actualizadas",
      eventoSpy,
    );
  });

  it("marca como leída al pulsar el enlace de la publicación sin llamar a router.refresh", async () => {
    const eventoSpy = vi.fn();
    window.addEventListener("paginita:notificaciones-actualizadas", eventoSpy);

    render(<TarjetaNotificacion notificacion={notificacionBase} />);

    fireEvent.click(screen.getByRole("link", { name: "Ver publicación" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/notificaciones/notif-1/leer",
        expect.objectContaining({
          method: "POST",
          keepalive: true,
        }),
      );
      expect(eventoSpy).toHaveBeenCalledTimes(1);
    });

    expect(refreshMock).not.toHaveBeenCalled();

    window.removeEventListener(
      "paginita:notificaciones-actualizadas",
      eventoSpy,
    );
  });
});