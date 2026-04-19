type PlayMenuFooterProps = {
  monoClassName: string;
};

const footerLinks = ["PATCH NOTES", "CREDITS"] as const;

export function PlayMenuFooter({ monoClassName }: PlayMenuFooterProps) {
  return (
    <footer
      className={`relative z-10 mt-12 flex items-end justify-between border-t-4 border-bb-border p-6 text-2xl uppercase md:p-12 ${monoClassName}`}
    >
      <div className="flex gap-8">
        {footerLinks.map((label) => (
          <button
            key={label}
            className="decoration-4 underline-offset-4 transition-colors hover:text-bb-accent hover:underline"
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-4 text-bb-muted-strong">
        <span>V 2.0.0_BUILD_89</span>
        <div className="h-4 w-4 animate-pulse bg-bb-accent" />
      </div>
    </footer>
  );
}
