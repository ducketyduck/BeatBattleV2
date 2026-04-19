type MenuItem = {
  label: string;
  sublabel: string;
};

type PlayMenuNavProps = {
  items: readonly MenuItem[];
};

export function PlayMenuNav({
  items,
}: PlayMenuNavProps) {
  return (
    <nav className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-1.5">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          className="bb-menu-item group relative flex w-full cursor-pointer flex-col items-center gap-y-2 overflow-hidden border-2 border-bb-border/60 bg-transparent px-4 py-2.5 text-center uppercase md:gap-y-2.5"
        >
          <span className="font-display text-lg tracking-tight md:text-2xl lg:text-3xl">
            {item.label}
          </span>
          <span className="font-sans text-sm text-bb-muted-strong transition-colors group-hover:text-bb-selection-ink md:text-lg">
            {item.sublabel}
          </span>
        </button>
      ))}
    </nav>
  );
}
