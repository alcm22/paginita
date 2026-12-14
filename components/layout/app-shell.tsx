import { Sidebar, type UsuarioSidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";

export function AppShell({
  children,
  mensajesNoLeidos = 0,
  notificacionesNoLeidos = 0,
  usuarioActual = null,
}: Readonly<{
  children: React.ReactNode;
  mensajesNoLeidos?: number;
  notificacionesNoLeidos?: number;
  usuarioActual?: UsuarioSidebar | null;
}>) {
  return (
    <div className="app-shell">
      <Sidebar
        mensajesNoLeidos={mensajesNoLeidos}
        notificacionesNoLeidos={notificacionesNoLeidos}
        usuarioActual={usuarioActual}
      />
      <MobileNav
        mensajesNoLeidos={mensajesNoLeidos}
        notificacionesNoLeidos={notificacionesNoLeidos}
        usuarioActual={usuarioActual}
      />
      <main className="app-main">{children}</main>
    </div>
  );
}