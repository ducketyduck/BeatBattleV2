import Link from "next/link";
import { DiscordSignInButton } from "./discord-sign-in-button";

type LoginHeroProps = {
  displayClassName: string;
  monoClassName: string;
};

export function LoginHero({ displayClassName, monoClassName }: LoginHeroProps) {
  return (
    <section className="relative z-10 mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-6 py-10">
      <div className="relative w-full">
        <div className="absolute -inset-4 bg-[radial-gradient(circle_at_top,rgba(255,77,61,0.24),transparent_60%)] blur-2xl" />

        <div className="relative overflow-hidden border-4 border-bb-accent bg-bb-surface/95 p-8 text-center shadow-[16px_16px_0_0_var(--bb-shadow)] md:p-12">
          <div className="relative flex flex-col items-center space-y-10">
            <h1
              className={`text-4xl text-bb-ink md:text-5xl ${displayClassName}`}
            >
              SIGN IN
            </h1>

            <DiscordSignInButton
              monoClassName={monoClassName}
              className={`w-full border-2 border-bb-accent bg-bb-accent px-4 py-4 text-center text-xl uppercase text-bb-selection-ink transition-all hover:-translate-y-0.5 hover:bg-bb-accent-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bb-accent disabled:cursor-not-allowed disabled:opacity-60 md:text-3xl ${monoClassName}`}
            />

            <div
              className={`flex w-full justify-center border-t-2 border-bb-border pt-6 text-base uppercase md:text-xl ${monoClassName}`}
            >
              <Link
                href="/"
                className="text-bb-muted transition-colors hover:text-bb-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bb-accent"
              >
                BACK TO LOBBY
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
