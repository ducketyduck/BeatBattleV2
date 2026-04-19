"use client";

import { useState } from "react";
import { CreditsModal } from "./credits-modal";
import { PatchNotesModal } from "./patch-notes-modal";
import { patchNotes } from "../data/patch-notes";

const footerLinks = [
  { label: "PATCH NOTES", href: null },
  { label: "CREDITS", href: null },
  {
    label: "DONATE",
    href: "https://buymeacoffee.com/polystalgia",
  },
] as const;

const creditEntries = [
  {
    name: "PSYALYSIS",
    role: "Owner, Developer",
    username: "psyalysis",
  },
  {
    name: "EXTRA",
    role: "Developer",
    username: "extra",
  },
  {
    name: "ATOM",
    role: "Developer",
    username: "atom",
  },
  {
    name: "DRACO",
    role: "Network and Connections, Community Strategist",
    username: "draco",
  },
] as const;

export function PlayMenuFooter() {
  const [isCreditsOpen, setIsCreditsOpen] = useState(false);
  const [isPatchNotesOpen, setIsPatchNotesOpen] = useState(false);
  const latestPatch = patchNotes[0];

  return (
    <>
      <footer className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between border-t-2 border-bb-border bg-bb-bg/90 p-4 font-sans text-base uppercase md:p-6 md:text-lg">
        <div className="flex gap-4 md:gap-6">
          {footerLinks.map((link) =>
            link.href ? (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="decoration-2 underline-offset-[0.2em] transition-colors hover:text-bb-accent hover:underline"
              >
                {link.label}
              </a>
            ) : (
              <button
                key={link.label}
                type="button"
                onClick={
                  link.label === "CREDITS"
                    ? () => setIsCreditsOpen(true)
                    : link.label === "PATCH NOTES"
                      ? () => setIsPatchNotesOpen(true)
                      : undefined
                }
                className="decoration-2 underline-offset-[0.2em] transition-colors hover:text-bb-accent hover:underline"
              >
                {link.label}
              </button>
            ),
          )}
        </div>
        <div className="flex items-center gap-2 text-bb-muted-strong md:gap-3">
          <span>V {latestPatch.version}</span>
          <div className="h-2.5 w-2.5 animate-pulse bg-bb-accent" />
        </div>
      </footer>

      <PatchNotesModal
        isOpen={isPatchNotesOpen}
        onClose={() => setIsPatchNotesOpen(false)}
        entries={patchNotes}
      />

      <CreditsModal
        isOpen={isCreditsOpen}
        onClose={() => setIsCreditsOpen(false)}
        entries={creditEntries}
      />
    </>
  );
}
