type MenuItem = {
  label: string;
  sublabel: string;
  featured?: boolean;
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
          className={`bb-menu-item group relative flex w-full cursor-pointer flex-col items-center gap-y-2 overflow-hidden border-2 px-4 text-center uppercase md:gap-y-2.5 ${
            item.featured
              ? "border-bb-accent bg-bb-accent/12 py-3.5 shadow-[0_0_0_2px_rgba(255,77,61,0.16)]"
              : "border-bb-border/60 bg-transparent py-2.5"
          }`}
        >
          <span
            className={`font-display tracking-tight ${
              item.featured
                ? "text-xl md:text-3xl lg:text-4xl"
                : "text-lg md:text-2xl lg:text-3xl"
            }`}
          >
            {item.label}
          </span>
          <span
            className={`font-sans transition-colors group-hover:text-bb-selection-ink ${
              item.featured
                ? "text-[0.8rem] text-bb-muted md:text-xl"
                : "text-sm text-bb-muted-strong md:text-lg"
            }`}
          >
            {item.sublabel}
          </span>
        </button>
      ))}
    </nav>
  );
}
