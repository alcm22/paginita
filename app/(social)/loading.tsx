export default function SocialLoading() {
  return (
    <section
      aria-label="Cargando contenido"
      className="max-w-3xl mx-auto flex flex-col gap-5 animate-pulse"
    >
      <div className="pb-4 border-b border-[var(--border)] flex flex-col gap-2">
        <div className="h-3 w-24 rounded bg-[var(--surface-raised)]" />
        <div className="h-8 w-48 rounded-lg bg-[var(--surface-raised)]" />
        <div className="h-4 w-72 max-w-full rounded bg-[var(--surface-raised)]" />
      </div>

      <div className="pg-card p-5 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[var(--surface-raised)]" />
          <div className="flex flex-col gap-2 flex-1">
            <div className="h-3.5 w-36 rounded bg-[var(--surface-raised)]" />
            <div className="h-3 w-24 rounded bg-[var(--surface-raised)]" />
          </div>
        </div>
        <div className="h-4 w-full rounded bg-[var(--surface-raised)] mt-2" />
        <div className="h-4 w-4/5 rounded bg-[var(--surface-raised)]" />
      </div>

      <div className="pg-card p-5 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[var(--surface-raised)]" />
          <div className="flex flex-col gap-2 flex-1">
            <div className="h-3.5 w-40 rounded bg-[var(--surface-raised)]" />
            <div className="h-3 w-20 rounded bg-[var(--surface-raised)]" />
          </div>
        </div>
        <div className="h-4 w-11/12 rounded bg-[var(--surface-raised)] mt-2" />
      </div>
    </section>
  );
}