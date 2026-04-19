"use client";

import React from "react";
import { Press_Start_2P, VT323 } from "next/font/google";
import { PlayMenuFooter } from "./components/play-menu-footer";
import { PlayMenuHeader } from "./components/play-menu-header";
import { PlayMenuNav } from "./components/play-menu-nav";
import { PlayMenuShell } from "./components/play-menu-shell";

const pressStart = Press_Start_2P({ weight: "400", subsets: ["latin"] });
const vt323 = VT323({ weight: "400", subsets: ["latin"] });

const menuItems = [
  { label: "QUICK BATTLE", sublabel: "MATCHMAKE INSTANTLY" },
  { label: "TOURNAMENT", sublabel: "RANKED BRACKETS" },
  { label: "BEAT GARAGE", sublabel: "YOUR BEATS" },
  { label: "SETTINGS", sublabel: "AUDIO & DISPLAY" },
] as const;

export default function PlayMenu() {
  return (
    <PlayMenuShell displayClassName={pressStart.className}>
      <PlayMenuHeader monoClassName={vt323.className} />
      <section className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 md:px-12 lg:px-24">
        <div className="flex w-full flex-col gap-12 lg:flex-row">
          <PlayMenuNav
            items={menuItems}
            displayClassName={pressStart.className}
            monoClassName={vt323.className}
          />
        </div>
      </section>
      <PlayMenuFooter monoClassName={vt323.className} />
    </PlayMenuShell>
  );
}
