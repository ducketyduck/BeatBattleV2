import { createAuthOptions } from "@repo/auth";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

export const auth = betterAuth({
  ...createAuthOptions(),
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
