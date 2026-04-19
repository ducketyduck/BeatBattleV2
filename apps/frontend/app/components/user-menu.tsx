"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { authClient } from "../../lib/auth-client";
import type { AuthSession } from "../../lib/auth";

type UserMenuProps = {
  initialSession: AuthSession | null;
  monoClassName: string;
};

export function UserMenu({ initialSession, monoClassName }: UserMenuProps) {
  const pathname = usePathname();
  const router = useRouter();
  const dropdownId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const sessionState = authClient.useSession();
  const session = sessionState.data ?? initialSession;

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function handleSignOut() {
    setErrorMessage(null);

    const result = await authClient.signOut();

    if (result.error) {
      setErrorMessage(result.error.message ?? "Sign-out failed.");
      return;
    }

    setIsOpen(false);
    startTransition(() => {
      router.push("/");
      router.refresh();
    });
  }

  if (!session) {
    return (
      <Link
        href="/login"
        className={`bb-login-chip inline-flex items-center gap-3 border-2 border-bb-accent bg-bb-accent px-4 py-3 text-lg uppercase text-bb-selection-ink transition-all hover:-translate-y-0.5 hover:bg-bb-accent-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bb-accent md:px-5 md:text-2xl ${monoClassName}`}
      >
        <span className="h-2 w-2 bg-bb-selection-ink shadow-[0_0_12px_rgba(20,8,8,0.55)]" />
        <span>LOG IN</span>
      </Link>
    );
  }

  return (
    <div ref={containerRef} className="relative flex flex-col items-end gap-2">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={dropdownId}
        onClick={() => setIsOpen((open) => !open)}
        className={`bb-user-trigger group inline-flex min-w-[13rem] items-center justify-end gap-4 border-2 border-bb-border bg-bb-surface/90 px-4 py-3 text-right uppercase text-bb-ink transition-all hover:border-bb-accent hover:text-bb-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bb-accent md:min-w-[15rem] md:px-5 ${monoClassName}`}
      >
        <span className="flex min-w-0 flex-col items-end">
          <span className="truncate text-lg md:text-2xl">
            {session.user.name.toUpperCase()}
          </span>
          <span className="text-base text-bb-muted-strong md:text-xl">
            ACCOUNT
          </span>
        </span>
        <span
          className={`bb-user-chevron flex h-8 w-8 items-center justify-center rounded-full border border-bb-border/80 bg-bb-bg/80 text-sm transition-all duration-200 ${isOpen ? "translate-y-0 rotate-180 border-bb-accent text-bb-accent" : "translate-y-0.5"}`}
        >
          ▾
        </span>
      </button>

      <div
        id={dropdownId}
        className={`bb-user-dropdown absolute top-full right-0 z-20 mt-2 w-[13rem] origin-top-right border-2 border-bb-border bg-bb-surface/95 p-2 shadow-[12px_12px_0_0_var(--bb-shadow)] backdrop-blur-sm transition-all duration-200 md:w-[15rem] ${isOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0"}`}
      >
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isPending}
          className={`w-full border border-transparent px-3 py-3 text-left text-lg uppercase text-bb-ink transition-colors hover:border-bb-accent hover:bg-bb-accent hover:text-bb-selection-ink disabled:cursor-not-allowed disabled:opacity-60 md:text-2xl ${monoClassName}`}
        >
          {isPending ? "LOGGING OUT..." : "LOG OUT"}
        </button>
      </div>

      {errorMessage ? (
        <p className={`max-w-[15rem] text-right text-sm text-[#ff9d95] ${monoClassName}`}>
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
