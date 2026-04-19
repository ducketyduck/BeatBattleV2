import type { AuthSession } from "../../lib/auth";
import { UserMenu } from "./user-menu";

type PlayMenuHeaderProps = {
  initialSession: AuthSession | null;
  monoClassName: string;
};

export function PlayMenuHeader({
  initialSession,
  monoClassName,
}: PlayMenuHeaderProps) {
  return (
    <header
      className={`relative z-10 flex items-start justify-between p-6 text-2xl text-bb-accent md:p-12 md:text-4xl ${monoClassName}`}
    >
      <div className="flex flex-col uppercase" />
      <UserMenu initialSession={initialSession} monoClassName={monoClassName} />
    </header>
  );
}
