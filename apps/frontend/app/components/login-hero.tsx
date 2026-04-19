import Link from "next/link";
import { DiscordSignInButton } from "./discord-sign-in-button";

export function LoginHero() {
  return (
    <section className="relative z-10 mx-auto flex h-full w-full max-w-md items-center justify-center px-4 pt-24 pb-28 md:pt-28 md:pb-32">
      <div className="relative w-full">
        <div className="absolute -inset-3 bg-[radial-gradient(circle_at_top,rgba(255,77,61,0.2),transparent_60%)] blur-xl" />

        <div className="relative overflow-hidden border-2 border-bb-accent bg-bb-surface/95 p-6 text-center shadow-[10px_10px_0_0_var(--bb-shadow)] md:p-8">
          <div className="relative flex flex-col items-center space-y-6 md:space-y-8">
            <h1 className="font-display text-3xl text-bb-ink md:text-4xl">
              SIGN IN
            </h1>

            <DiscordSignInButton className="w-full border-2 border-bb-accent bg-bb-accent px-4 py-3 text-center font-display text-lg uppercase text-bb-selection-ink transition-all hover:-translate-y-0.5 hover:bg-bb-accent-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bb-accent disabled:cursor-not-allowed disabled:opacity-60 md:text-xl" />

            <div className="flex w-full justify-center border-t-2 border-bb-border pt-4 font-sans text-sm uppercase md:text-base md:pt-5">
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
