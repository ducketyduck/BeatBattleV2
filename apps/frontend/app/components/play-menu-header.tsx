type PlayMenuHeaderProps = {
  monoClassName: string;
};

export function PlayMenuHeader({ monoClassName }: PlayMenuHeaderProps) {
  return (
    <header
      className={`relative z-10 flex items-start justify-between p-6 text-2xl text-bb-accent md:p-12 md:text-4xl ${monoClassName}`}
    >
      <div className="flex flex-col uppercase" />
      <div className="flex flex-col items-end text-right text-bb-ink">
        <span>USR_9942</span>
        <span className="text-bb-accent">DIAMOND II</span>
      </div>
    </header>
  );
}
