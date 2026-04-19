import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "../../lib/auth";
import { LoginHero } from "../components/login-hero";
import { PlayMenuFooter } from "../components/play-menu-footer";
import { PlayMenuShell } from "../components/play-menu-shell";

export default async function LoginPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session) {
    redirect("/");
  }

  return (
    <PlayMenuShell>
      <LoginHero />
      <PlayMenuFooter />
    </PlayMenuShell>
  );
}
