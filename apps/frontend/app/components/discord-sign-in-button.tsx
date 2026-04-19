"use client";

import { useState } from "react";
import { authClient } from "../../lib/auth-client";

type DiscordSignInButtonProps = {
  callbackURL?: string;
  className?: string;
};

export function DiscordSignInButton({
  callbackURL = "/",
  className,
}: DiscordSignInButtonProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const sessionState = authClient.useSession();

  async function handleDiscordSignIn() {
    setErrorMessage(null);

    const result = await authClient.signIn.social({
      provider: "discord",
      callbackURL,
    });

    if (result.error) {
      setErrorMessage(result.error.message ?? "Discord sign-in failed.");
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleDiscordSignIn}
        disabled={sessionState.isPending}
        className={className}
      >
        {sessionState.isPending ? "CONTACTING DISCORD..." : "SIGN IN WITH DISCORD"}
      </button>
      {errorMessage ? (
        <p className="font-sans text-lg text-[#ff9d95]">{errorMessage}</p>
      ) : null}
    </div>
  );
}
