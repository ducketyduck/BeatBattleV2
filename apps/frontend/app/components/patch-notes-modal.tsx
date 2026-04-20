"use client";

import { useEffect, useRef, useState } from "react";
import type { PatchNoteEntry } from "../data/patch-notes";

type PatchNotesModalProps = {
  isOpen: boolean;
  onClose: () => void;
  entries: readonly PatchNoteEntry[];
};

export function PatchNotesModal({
  isOpen,
  onClose,
  entries,
}: PatchNotesModalProps) {
  const [isRendered, setIsRendered] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }

    if (isOpen) {
      setIsRendered(true);
      setIsClosing(false);
      return;
    }

    setIsClosing(true);
    closeTimeoutRef.current = window.setTimeout(() => {
      setIsRendered(false);
      setIsClosing(false);
      closeTimeoutRef.current = null;
    }, 250);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isRendered) {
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
  }, [isRendered, onClose]);

  if (!isRendered) {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-[rgba(7,3,3,0.82)] px-4 py-8 ${
        isClosing
          ? "animate-[bb-overlay-dim-out_250ms_ease-out_forwards]"
          : "animate-[bb-overlay-dim-in_250ms_ease-out]"
      }`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl overflow-hidden border-2 border-bb-accent bg-bb-surface shadow-[10px_10px_0_0_var(--bb-shadow)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <div className="bb-red-grid absolute inset-0" />
        </div>

        <div className="relative z-10 border-b-2 border-bb-border px-4 py-3 md:px-5 md:py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl uppercase text-bb-ink md:text-3xl">
                Patch Notes
              </h2>
              <p className="font-mono text-[11px] pt-2 uppercase tracking-[0.18em] text-bb-muted-strong md:text-xs">
                CHANGES MADE IN EACH UPDATE.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="bb-menu-item flex h-9 w-9 items-center justify-center border-2 border-bb-border/60 bg-bb-surface/78 text-base text-bb-ink"
              aria-label="Close patch notes"
            >
              X
            </button>
          </div>
        </div>

        <div className="relative z-10 max-h-[68vh] overflow-y-auto px-4 py-4 md:px-5 md:py-5">
          <div className="space-y-4">
            {entries.map((entry) => (
              <article
                key={entry.version}
                className="border-2 border-bb-border/60 bg-bb-bg/55"
              >
                <div className="border-b-2 border-bb-border/60 px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className="font-display text-lg uppercase text-bb-ink md:text-xl">
                        {entry.version}
                      </h3>
                      <p className="font-display text-sm uppercase text-bb-ink md:text-base">
                        {entry.title}
                      </p>
                    </div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-bb-muted-strong md:text-xs">
                      {entry.date}
                    </p>
                  </div>
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.12em] text-bb-muted-strong md:text-xs">
                    {entry.summary}
                  </p>
                </div>

                <div className="grid gap-4 px-4 py-4 md:grid-cols-2">
                  <section className="space-y-2">
                    <h4 className="font-display text-sm uppercase text-bb-accent md:text-base">
                      Highlights
                    </h4>
                    <ul className="space-y-2">
                      {entry.highlights.map((item) => (
                        <li
                          key={item}
                          className="font-mono text-[11px] uppercase tracking-[0.12em] text-bb-ink md:text-xs"
                        >
                          + {item}
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="space-y-2">
                    <h4 className="font-display text-sm uppercase text-bb-accent md:text-base">
                      Fixes
                    </h4>
                    <ul className="space-y-2">
                      {entry.fixes.map((item) => (
                        <li
                          key={item}
                          className="font-mono text-[11px] uppercase tracking-[0.12em] text-bb-ink md:text-xs"
                        >
                          + {item}
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
