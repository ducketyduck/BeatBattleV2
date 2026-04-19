import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { Press_Start_2P, VT323 } from "next/font/google";
import { auth } from "../../lib/auth";
import { LoginHero } from "../components/login-hero";
import { PlayMenuFooter } from "../components/play-menu-footer";
import { PlayMenuShell } from "../components/play-menu-shell";

const pressStart = Press_Start_2P({ weight: "400", subsets: ["latin"] });
const vt323 = VT323({ weight: "400", subsets: ["latin"] });

export default async function LoginPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session) {
    redirect("/");
  }

  return (
    <PlayMenuShell displayClassName={pressStart.className}>
      <LoginHero
        displayClassName={pressStart.className}
        monoClassName={vt323.className}
      />
      <PlayMenuFooter monoClassName={vt323.className} />
    </PlayMenuShell>
  );
}
