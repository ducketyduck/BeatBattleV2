"use client";

import Image from "next/image";
import { useEffect } from "react";

type CreditEntry = {
  name: string;
  role: string;
  avatarUrl?: string;
  username?: string;
};

type CreditsModalProps = {
  isOpen: boolean;
  onClose: () => void;
  entries: readonly CreditEntry[];
};

export function CreditsModal({ isOpen, onClose, entries }: CreditsModalProps) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[rgba(7,3,3,0.82)] px-4 py-8"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl overflow-hidden border-2 border-bb-accent bg-bb-surface shadow-[10px_10px_0_0_var(--bb-shadow)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <div className="bb-red-grid absolute inset-0" />
        </div>

        <div className="relative z-10 border-b-2 border-bb-border px-4 py-3 md:px-5 md:py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl uppercase text-bb-ink md:text-3xl">
                Credits
              </h2>
              <p className="font-mono text-[11px] pt-2 uppercase tracking-[0.18em] text-bb-muted-strong md:text-xs">
                Core contributors behind Beat Battle.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="bb-menu-item flex h-9 w-9 items-center justify-center border-2 border-bb-border/60 bg-transparent text-base text-bb-ink"
              aria-label="Close credits"
            >
              X
            </button>
          </div>
        </div>

        <div className="relative z-10 max-h-[65vh] overflow-y-auto px-4 py-4 md:px-5 md:py-5">
          <ul className="space-y-2.5">
            {entries.map((entry) => {
              const fallback = entry.name.slice(0, 1).toUpperCase();

              return (
                <li
                  key={`${entry.name}-${entry.role}`}
                  className="flex items-center gap-3 border-2 border-bb-border/60 bg-bb-bg/55 px-3 py-2.5"
                >
                  {entry.avatarUrl ? (
                    <span className="h-11 w-11 shrink-0 overflow-hidden border-2 border-bb-accent">
                      <Image
                        src={entry.avatarUrl}
                        alt={`${entry.name} avatar`}
                        width={44}
                        height={44}
                        unoptimized
                        className="h-full w-full object-cover [image-rendering:auto]"
                        referrerPolicy="no-referrer"
                      />
                    </span>
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-bb-accent bg-bb-bg font-display text-base uppercase text-bb-muted">
                      {fallback}
                    </span>
                  )}

                  <div className="min-w-0 space-y-0.5">
                    {entry.username ? (
                      <a
                        href={`/@${entry.username}`}
                        className="font-display text-sm uppercase text-bb-ink underline decoration-transparent underline-offset-[0.18em] transition-colors hover:text-bb-accent hover:decoration-bb-accent md:text-base"
                      >
                        {entry.name}
                      </a>
                    ) : (
                      <p className="font-display text-sm uppercase text-bb-ink md:text-base">
                        {entry.name}
                      </p>
                    )}
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-bb-muted-strong md:text-xs">
                      {entry.role}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
