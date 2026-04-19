type MenuItem = {
  label: string;
  sublabel: string;
};

type PlayMenuNavProps = {
  items: readonly MenuItem[];
  displayClassName: string;
  monoClassName: string;
};

export function PlayMenuNav({
  items,
  displayClassName,
  monoClassName,
}: PlayMenuNavProps) {
  return (
    <nav className="flex flex-1 flex-col gap-2">
      {items.map((item) => (
        <button
          key={item.label}
          className="bb-menu-item group relative flex w-full cursor-pointer flex-col items-start overflow-hidden border-l-4 border-transparent px-4 py-6 text-left uppercase"
        >
          <div className="flex items-center gap-6">
            <span
              className={`hidden text-4xl group-hover:inline-block group-hover:animate-pulse ${displayClassName}`}
            >
              {">"}
            </span>
            <span
              className={`text-3xl tracking-tight md:text-5xl lg:text-6xl ${displayClassName}`}
            >
              {item.label}
            </span>
          </div>
          <span
            className={`mt-2 text-xl text-bb-muted-strong transition-colors group-hover:text-bb-selection-ink md:text-3xl ${monoClassName}`}
          >
            [ {item.sublabel} ]
          </span>
        </button>
      ))}
    </nav>
  );
}
