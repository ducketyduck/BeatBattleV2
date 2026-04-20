"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { authClient } from "../../lib/auth-client";
import type { AuthSession } from "../../lib/auth";

type UserMenuProps = {
  initialSession: AuthSession | null;
};

export function UserMenu({ initialSession }: UserMenuProps) {
  const pathname = usePathname();
  const dropdownId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const sessionState = authClient.useSession();
  const session = sessionState.data ?? initialSession;
  const avatarUrl = session?.user.image ?? null;
  const avatarFallback = session?.user.name.slice(0, 1).toUpperCase() ?? "?";
  const isOpen = openPathname === pathname;

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpenPathname(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenPathname(null);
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

    const result = await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          setOpenPathname(null);
          startTransition(() => {
            window.location.href = "/";
          });
        },
      },
    });

    if (result.error) {
      setErrorMessage(result.error.message ?? "Sign-out failed.");
    }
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
    <div
      ref={containerRef}
      className="pointer-events-auto relative flex flex-col items-end gap-2"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={dropdownId}
        onClick={() =>
          setOpenPathname((currentPathname) =>
            currentPathname === pathname ? null : pathname,
          )
        }
        className="bb-menu-item bb-user-trigger group relative inline-flex min-w-[13rem] items-center justify-between gap-3 border-2 border-bb-border/60 bg-transparent px-3 py-2.5 text-left uppercase text-bb-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bb-accent md:min-w-[15rem]"
      >
        <span className="flex min-w-0 items-center gap-3">
          {avatarUrl ? (
            <span className="mt-1 aspect-square h-full max-h-[3rem] shrink-0 self-stretch overflow-hidden border-2 border-bb-accent transition-[filter,border-color] duration-100 [transition-timing-function:steps(2,end)] group-hover:invert group-hover:border-bb-selection-ink md:max-h-[3.25rem]">
              <Image
                src={avatarUrl}
                alt={`${session.user.name} avatar`}
                width={52}
                height={52}
                unoptimized
                className="h-full w-full object-cover [image-rendering:auto]"
                referrerPolicy="no-referrer"
              />
            </span>
          ) : (
            <span className="mt-1 flex aspect-square h-full max-h-[3rem] shrink-0 self-stretch items-center justify-center border-2 border-bb-accent bg-bb-surface font-display text-sm text-bb-muted transition-[filter,border-color,color,background-color] duration-100 [transition-timing-function:steps(2,end)] group-hover:invert group-hover:border-bb-selection-ink md:max-h-[3.25rem]">
              {avatarFallback}
            </span>
          )}
          <span className="flex min-w-0 flex-col items-start gap-y-1">
            <span className="font-display truncate py-px leading-relaxed text-base md:text-lg">
              {session.user.name.toUpperCase()}
            </span>
            <span className="font-sans text-sm text-bb-muted-strong transition-colors group-hover:text-bb-selection-ink md:text-base">
              ACCOUNT
            </span>
          </span>
        </span>
        <span
          className="bb-user-chevron flex h-7 w-7 shrink-0 items-center justify-center border-2 border-bb-border/60 bg-bb-bg text-bb-accent group-hover:border-bb-accent group-hover:text-bb-accent"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            className={`h-3.5 w-3.5 transition-transform duration-200 ease-out ${isOpen ? "rotate-180" : "rotate-0"}`}
            fill="none"
          >
            <path
              d="M2.5 4.5L6 8L9.5 4.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="square"
              shapeRendering="crispEdges"
            />
          </svg>
        </span>
      </button>

      <div
        id={dropdownId}
        className={`bb-user-dropdown absolute top-full right-0 z-20 mt-1.5 w-[11.5rem] origin-top-right border-2 border-bb-border bg-bb-surface p-1.5 shadow-[6px_6px_0_0_var(--bb-shadow)] transition-[opacity,transform] duration-100 [transition-timing-function:steps(2,end)] md:w-[13rem] ${isOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0"}`}
      >
        <button
          type="button"
          className="bb-menu-item w-full border-2 border-bb-border/60 bg-transparent px-3 py-2 text-left font-sans text-base uppercase text-bb-ink md:text-lg"
        >
          PROFILE
        </button>
        <button
          type="button"
          className="bb-menu-item mt-1.5 w-full border-2 border-bb-border/60 bg-transparent px-3 py-2 text-left font-sans text-base uppercase text-bb-ink md:text-lg"
        >
          SETTINGS
        </button>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isPending}
          className="bb-menu-item mt-1.5 w-full border-2 border-bb-border/60 bg-transparent px-3 py-2 text-left font-sans text-base uppercase text-bb-ink disabled:cursor-not-allowed disabled:opacity-60 md:text-lg"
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
