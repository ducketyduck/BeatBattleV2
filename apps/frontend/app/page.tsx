import Image from "next/image";
import { headers } from "next/headers";
import { ROOM_CODE_PARAM } from "@repo/api/rooms";
import { PlayMenuFooter } from "./components/play-menu-footer";
import { PlayMenuExperience } from "./components/play-menu-experience";
import { PlayMenuHeader } from "./components/play-menu-header";
import { PlayMenuShell } from "./components/play-menu-shell";
import { auth } from "../lib/auth";

const menuItems = [
  {
    label: "QUICK BATTLE",
    sublabel: "MATCHMAKE INSTANTLY",
    featured: true,
  },
  { label: "TOURNAMENT", sublabel: "RANKED BRACKETS" },
  {
    label: "LEADERBOARD",
    sublabel: "CLIMB THE RANKINGS",
  },
] as const;

type PlayMenuPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function PlayMenu({
  searchParams,
}: PlayMenuPageProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const roomCodeParam = resolvedSearchParams[ROOM_CODE_PARAM];
  const initialRoomCode =
    typeof roomCodeParam === "string"
      ? roomCodeParam
      : Array.isArray(roomCodeParam)
        ? roomCodeParam[0] ?? null
        : null;

  return (
    <PlayMenuShell>
      <PlayMenuHeader initialSession={session} />
      <section className="relative z-30 mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-4 pt-24 pb-28 md:px-8 md:pt-28 md:pb-32 lg:px-12">
        <div className="flex w-full flex-col gap-10 md:gap-12">
          <div className="flex flex-col items-center gap-3 md:gap-4">
            <div className="bb-chili-logo flex justify-center">
              <Image
                src="/images/chili_4x.png"
                alt=""
                width={360}
                height={360}
                priority
                className="h-24 w-auto max-w-[min(100%,280px)] [image-rendering:pixelated] sm:h-28 md:h-32 lg:h-36"
              />
            </div>
            <h1 className="bb-text-depth font-display whitespace-nowrap text-center text-3xl uppercase tracking-tight text-bb-ink sm:text-4xl md:text-5xl lg:text-6xl">
              Beat Battle
            </h1>
          </div>
          <PlayMenuExperience
            items={menuItems}
            initialSession={session}
            initialRoomCode={initialRoomCode}
          />
        </div>
      </section>
      <PlayMenuFooter />
    </PlayMenuShell>
  );
}
