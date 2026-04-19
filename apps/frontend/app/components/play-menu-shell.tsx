import type { ReactNode } from "react";

type PlayMenuShellProps = {
  displayClassName: string;
  children: ReactNode;
};

export function PlayMenuShell({
  displayClassName,
  children,
}: PlayMenuShellProps) {
  return (
    <main className="bb-scanlines relative flex min-h-screen flex-col justify-between overflow-hidden border-[12px] border-bb-accent bg-bb-bg text-bb-ink selection:bg-bb-accent selection:text-bb-selection-ink md:border-[24px]">
      <div className="bb-red-grid pointer-events-none absolute inset-0 z-0" />
      <div className="pointer-events-none absolute top-[20%] left-0 z-0 flex w-[200%] mix-blend-screen opacity-10 text-bb-accent">
        <div
          className={`bb-marquee whitespace-nowrap text-[12rem] leading-none ${displayClassName}`}
        >
          BEAT BATTLE // NO FEAR // FULL COMBO // BEAT BATTLE // NO FEAR // FULL
          COMBO //
        </div>
      </div>
      {children}
    </main>
  );
}
