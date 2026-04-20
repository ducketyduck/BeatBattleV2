import type { AuthSession } from "../../lib/auth";
import { UserMenu } from "./user-menu";

type PlayMenuHeaderProps = {
  initialSession: AuthSession | null;
};

export function PlayMenuHeader({
  initialSession,
}: PlayMenuHeaderProps) {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between px-4 pt-6 pb-4 text-lg text-bb-accent md:px-6 md:pt-8 md:pb-6 md:text-xl">
      <div className="flex flex-col uppercase" />
      <UserMenu initialSession={initialSession} />
    </header>
  );
}
