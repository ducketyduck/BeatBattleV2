"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { authClient } from "../../lib/auth-client";
import type { AuthSession } from "../../lib/auth";

type UserMenuProps = {
  initialSession: AuthSession | null;
};

export function UserMenu({ initialSession }: UserMenuProps) {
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
        className="bb-menu-item bb-login-chip font-display inline-flex flex-col items-center justify-center border-2 border-bb-border/60 bg-transparent px-4 py-2.5 text-center text-base uppercase text-bb-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bb-accent md:text-lg"
      >
        LOG IN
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
        className="bb-menu-item bb-user-trigger group relative inline-flex min-w-[11rem] items-center justify-between gap-3 border-2 border-bb-border/60 bg-transparent px-4 py-2.5 text-left uppercase text-bb-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bb-accent md:min-w-[13rem]"
      >
        <span className="flex min-w-0 flex-col items-start gap-y-1">
          <span className="font-display truncate py-px leading-relaxed text-base md:text-lg">
            {session.user.name.toUpperCase()}
          </span>
          <span className="font-sans text-sm text-bb-muted-strong transition-colors group-hover:text-bb-selection-ink md:text-base">
            ACCOUNT
          </span>
        </span>
        <span
          className={`bb-user-chevron flex h-7 w-7 shrink-0 items-center justify-center border-2 border-bb-border/60 bg-bb-bg text-xs transition-[transform,border-color,color] duration-100 [transition-timing-function:steps(2,end)] group-hover:border-bb-selection-ink group-hover:text-bb-selection-ink ${isOpen ? "rotate-180 border-bb-selection-ink text-bb-selection-ink" : ""}`}
        >
          ▾
        </span>
      </button>

      <div
        id={dropdownId}
        className={`bb-user-dropdown absolute top-full right-0 z-20 mt-1.5 w-[11.5rem] origin-top-right border-2 border-bb-border bg-bb-surface p-1.5 shadow-[6px_6px_0_0_var(--bb-shadow)] transition-[opacity,transform] duration-100 [transition-timing-function:steps(2,end)] md:w-[13rem] ${isOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0"}`}
      >
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isPending}
          className="bb-menu-item w-full border-2 border-bb-border/60 bg-transparent px-3 py-2 text-left font-sans text-base uppercase text-bb-ink disabled:cursor-not-allowed disabled:opacity-60 md:text-lg"
        >
          {isPending ? "LOGGING OUT..." : "LOG OUT"}
        </button>
      </div>

      {errorMessage ? (
        <p className="max-w-[15rem] text-right font-sans text-sm text-[#ff9d95]">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
