import type { ReactNode } from 'react';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-baseline justify-between px-6 py-5">
          <div>
            <p className="text-lg font-semibold tracking-tight">Visual Agent</p>
            <p className="mt-1 text-sm text-muted">Semantic activity timeline</p>
          </div>
          <nav className="flex gap-5 text-sm text-muted">
            <span className="text-ink">Timeline</span>
            <span>Search</span>
            <span>Insights</span>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  );
}
