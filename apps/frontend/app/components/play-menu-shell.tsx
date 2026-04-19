import type { ReactNode } from "react";

type PlayMenuShellProps = {
  children: ReactNode;
};

export function PlayMenuShell({
  children,
}: PlayMenuShellProps) {
  return (
    <main className="bb-scanlines relative flex min-h-screen flex-col justify-between overflow-hidden border-[6px] border-bb-accent bg-bb-bg text-bb-ink selection:bg-bb-accent selection:text-bb-selection-ink md:border-[12px]">
      <div className="bb-red-grid pointer-events-none absolute inset-0 z-0" />
      {children}
    </main>
  );
}
