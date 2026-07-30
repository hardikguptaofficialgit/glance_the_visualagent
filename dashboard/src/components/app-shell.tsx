import type { ReactNode } from 'react';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-40"
        style={{
          background:
            'radial-gradient(circle, rgba(110,231,183,0.18), transparent 65%)',
        }}
      />
      <header className="relative border-b border-line/80">
        <div className="mx-auto flex max-w-5xl items-baseline justify-between px-6 py-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted">Glance</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">Timeline</p>
            <p className="mt-1 text-sm text-muted">Your browsing, at a glance</p>
          </div>
          <nav className="flex gap-5 text-sm text-muted">
            <span className="text-ink">Live</span>
            <span>Search</span>
            <span>Insights</span>
          </nav>
        </div>
      </header>
      <main className="relative mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  );
}
