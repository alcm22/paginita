"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type TipoToast = "exito" | "error" | "info";

type ToastItem = {
  id: string;
  mensaje: string;
  tipo: TipoToast;
};

type ToastContextValue = {
  mostrarToast: (mensaje: string, tipo?: TipoToast) => void;
};

const ToastContext = createContext<ToastContextValue>({
  mostrarToast: () => {},
});

const DURACION_MS = 3500;
const MAX_TOASTS = 3;

export function ToastProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const cerrarToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const mostrarToast = useCallback(
    (mensaje: string, tipo: TipoToast = "info") => {
      const limpio = mensaje.trim();
      if (!limpio) return;

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      setToasts((prev) => {
        const siguientes = [...prev, { id, mensaje: limpio, tipo }];
        if (siguientes.length > MAX_TOASTS) {
          const descartados = siguientes.slice(
            0,
            siguientes.length - MAX_TOASTS,
          );
          for (const viejo of descartados) {
            const timer = timersRef.current.get(viejo.id);
            if (timer) {
              clearTimeout(timer);
              timersRef.current.delete(viejo.id);
            }
          }
          return siguientes.slice(-MAX_TOASTS);
        }
        return siguientes;
      });

      const timer = setTimeout(() => {
        cerrarToast(id);
      }, DURACION_MS);
      timersRef.current.set(id, timer);
    },
    [cerrarToast],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const valor = useMemo(() => ({ mostrarToast }), [mostrarToast]);

  return (
    <ToastContext.Provider value={valor}>
      {children}

      {toasts.length > 0 && (
        <div
          aria-label="Avisos"
          className="fixed bottom-[76px] left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-sm z-50 flex flex-col gap-2 pointer-events-none"
        >
          {toasts.map((toast) => {
            const estilos =
              toast.tipo === "error"
                ? "border-[#6b3535] bg-[#2f1a1a]/95 text-[#f5b4b4]"
                : toast.tipo === "exito"
                  ? "border-[var(--accent)] bg-[#172b20]/95 text-[var(--accent-strong)]"
                  : "border-[var(--border)] bg-[var(--surface-raised)]/95 text-[var(--text)]";

            const icono =
              toast.tipo === "error" ? "!" : toast.tipo === "exito" ? "✓" : "•";

            return (
              <div
                key={toast.id}
                role={toast.tipo === "error" ? "alert" : "status"}
                aria-live={toast.tipo === "error" ? "assertive" : "polite"}
                className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium backdrop-blur-md shadow-[var(--shadow-card)] ${estilos}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span aria-hidden="true" className="font-bold shrink-0">
                    {icono}
                  </span>
                  <span className="break-words">{toast.mensaje}</span>
                </div>

                <button
                  type="button"
                  onClick={() => cerrarToast(toast.id)}
                  aria-label="Cerrar aviso"
                  className="shrink-0 opacity-75 hover:opacity-100 transition-opacity cursor-pointer px-1 text-xs"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}