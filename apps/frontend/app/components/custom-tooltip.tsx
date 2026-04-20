"use client";

import type { ReactNode } from "react";

type CustomTooltipProps = {
  content: string;
  children: ReactNode;
  className?: string;
};

export function CustomTooltip({
  content,
  children,
  className = "",
}: CustomTooltipProps) {
  return (
    <span
      className={`group/tooltip relative inline-flex ${className}`.trim()}
      tabIndex={0}
    >
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 z-30 w-max max-w-[16rem] -translate-x-1/2 border-2 border-bb-accent bg-bb-surface px-3 py-2 font-sans text-[0.68rem] uppercase tracking-[0.12em] text-bb-ink opacity-0 shadow-[6px_6px_0_0_var(--bb-shadow)] transition-[opacity,transform] duration-100 [transition-timing-function:steps(2,end)] group-hover/tooltip:-translate-y-0.5 group-hover/tooltip:opacity-100 group-focus-visible/tooltip:-translate-y-0.5 group-focus-visible/tooltip:opacity-100"
      >
        {content}
      </span>
    </span>
  );
}
