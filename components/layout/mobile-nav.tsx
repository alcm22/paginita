"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { ContadorNoLeidos } from "@/components/mensajes/contador-no-leidos";
import { ContadorNotificaciones } from "@/components/notificaciones/contador-notificaciones";
import { BotonCerrarSesion } from "@/components/layout/boton-cerrar-sesion";
import type { UsuarioSidebar } from "@/components/layout/sidebar";

const mobileItems = [
  { href: "/inicio", label: "Inicio", icon: "⌂" },
  { href: "/amigos", label: "Amigos", icon: "♧" },
  { href: "/fotos", label: "Fotos", icon: "▧" },
  { href: "/mensajes", label: "Mensajes", icon: "✉" },
  { href: "/notificaciones", label: "Avisos", icon: "◌" },
];

export function MobileNav({
  mensajesNoLeidos = 0,
  notificacionesNoLeidos = 0,
  usuarioActual = null,
}: {
  mensajesNoLeidos?: number;
  notificacionesNoLeidos?: number;
  usuarioActual?: UsuarioSidebar | null;
}) {
  const pathname = usePathname();
  const nombre = usuarioActual?.displayName ?? "Tu perfil";

  return (
    <>
      <header className="mobile-topbar">
        <Logo />

        <div className="mobile-topbar-actions">
          <Link
            href="/configuracion"
            className={`mobile-icon-btn ${
              pathname.startsWith("/configuracion") ? "mobile-icon-btn-activa" : ""
            }`}
            aria-label="Configuración"
            title="Configuración"
          >
            ⚙
          </Link>

          <Link
            href="/perfil"
            className="mobile-avatar-link"
            aria-label={`Ir al perfil de ${nombre}`}
            title={nombre}
          >
            {usuarioActual?.avatarUrl ? (
              <Image
                src={usuarioActual.avatarUrl}
                alt={nombre}
                width={32}
                height={32}
                unoptimized
                className="w-full h-full object-cover"
              />
            ) : (
              nombre.charAt(0).toUpperCase()
            )}
          </Link>

          <BotonCerrarSesion />
        </div>
      </header>

      <nav className="mobile-bottom-nav" aria-label="Navegación móvil">
        {mobileItems.map((item) => {
          const activa =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`mobile-bottom-link ${
                activa ? "mobile-bottom-link-activa" : ""
              }`}
            >
              <span className="mobile-bottom-icon" aria-hidden="true">
                {item.icon}
                {item.href === "/mensajes" && (
                  <span className="mobile-badge-wrap">
                    <ContadorNoLeidos inicial={mensajesNoLeidos} />
                  </span>
                )}
                {item.href === "/notificaciones" && (
                  <span className="mobile-badge-wrap">
                    <ContadorNotificaciones inicial={notificacionesNoLeidos} />
                  </span>
                )}
              </span>
              <span className="mobile-bottom-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}