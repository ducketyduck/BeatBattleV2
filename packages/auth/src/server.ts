import { betterAuth } from "better-auth";
import { createAuthOptions } from "./config";

export const auth = betterAuth(createAuthOptions());

export type AuthSession = typeof auth.$Infer.Session;

export type AuthenticatedUser = Pick<
  AuthSession["user"],
  "id" | "email" | "name" | "image"
>;

export async function getSessionFromHeaders(headers: Headers) {
  return auth.api.getSession({ headers });
}

export async function getSessionUserFromHeaders(
  headers: Headers,
): Promise<AuthenticatedUser | null> {
  const session = await getSessionFromHeaders(headers);

  if (!session) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    image: session.user.image,
  };
}
