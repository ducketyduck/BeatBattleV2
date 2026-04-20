"use client";

import { authClient } from "../../lib/auth-client";
import { useToast } from "../../lib/toast";

type DiscordSignInButtonProps = {
  callbackURL?: string;
  className?: string;
};

export function DiscordSignInButton({
  callbackURL = "/",
  className,
}: DiscordSignInButtonProps) {
  const sessionState = authClient.useSession();
  const toast = useToast();

  async function handleDiscordSignIn() {
    const result = await authClient.signIn.social({
      provider: "discord",
      callbackURL,
    });

    if (result.error) {
      toast.error(
        result.error.message ?? "Discord sign-in failed.",
        "Try again in a moment.",
      );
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
        {sessionState.isPending ? "CONTACTING DISCORD..." : "LOG IN WITH DISCORD"}
      </button>
    </div>
  );
}
