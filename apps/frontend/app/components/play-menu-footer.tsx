const footerLinks = ["PATCH NOTES", "CREDITS"] as const;

export function PlayMenuFooter() {
  return (
    <footer className="relative z-10 mt-6 flex items-end justify-between border-t-2 border-bb-border p-4 font-sans text-base uppercase md:mt-8 md:p-6 md:text-lg">
      <div className="flex gap-4 md:gap-6">
        {footerLinks.map((label) => (
          <button
            key={label}
            className="decoration-2 underline-offset-[0.2em] transition-colors hover:text-bb-accent hover:underline"
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 text-bb-muted-strong md:gap-3">
        <span>V 2.0.0_BUILD_89</span>
        <div className="h-2.5 w-2.5 animate-pulse bg-bb-accent" />
      </div>
    </footer>
  );
}
