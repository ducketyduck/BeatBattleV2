import type { AuthSession } from "../../lib/auth";
import { UserMenu } from "./user-menu";

type PlayMenuHeaderProps = {
  initialSession: AuthSession | null;
};

export function PlayMenuHeader({
  initialSession,
}: PlayMenuHeaderProps) {
  return (
    <header className="relative z-10 flex items-start justify-between p-4 text-lg text-bb-accent md:p-6 md:text-xl">
      <div className="flex flex-col uppercase" />
      <UserMenu initialSession={initialSession} />
    </header>
  );
}
