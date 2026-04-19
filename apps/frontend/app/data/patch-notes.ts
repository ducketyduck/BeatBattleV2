export type PatchNoteEntry = {
  version: string;
  date: string;
  title: string;
  summary: string;
  highlights: readonly string[];
  fixes: readonly string[];
};

export const patchNotes = [
  {
    version: "0.0.1",
    date: "2026-04-19",
    title: "Main Page Build",
    summary: "We are live.",
    highlights: [
      "Highlight 1.",
      "Highlight 2.",
      "Highlight 3.",
    ],
    fixes: [
      "Fix 1.",
      "Fix 2.",
    ],
  },
] as const satisfies readonly PatchNoteEntry[];
