import { Elysia, t } from "elysia";
import type { AuthenticatedUser } from "@repo/auth";

export type SessionUser = AuthenticatedUser;
export type SessionResolver = (
  request: Request,
) => Promise<AuthenticatedUser | null>;

export interface CreateApiOptions {
  resolveSession?: SessionResolver;
}

const unauthorizedResponse = {
  code: "UNAUTHORIZED",
  message: "You must be signed in to access this resource.",
} as const;

const forbiddenResponse = {
  code: "FORBIDDEN",
  message: "You can only access resources owned by your account.",
} as const;

const userScopedParams = t.Object({
  userId: t.String({ minLength: 1 }),
});

const battleParams = t.Object({
  userId: t.String({ minLength: 1 }),
  id: t.String({ minLength: 1 }),
});

export async function resolveSessionWithBetterAuth(request: Request) {
  const { getSessionUserFromHeaders } = await import("@repo/auth");

  return getSessionUserFromHeaders(request.headers);
}

export const createApi = ({
  resolveSession = resolveSessionWithBetterAuth,
}: CreateApiOptions = {}) =>
  new Elysia({ prefix: "/api" })
    .derive(async ({ request }) => ({
      currentUser: await resolveSession(request),
    }))
    .get("/health", () => ({
      service: "backend",
      status: "ok" as const,
      version: 1,
    }))
    .group("/users/:userId", (app) =>
      app
        .onBeforeHandle(({ currentUser, params, status }) => {
          if (!currentUser) {
            return status(401, unauthorizedResponse);
          }

          if (params.userId !== currentUser.id) {
            return status(403, forbiddenResponse);
          }
        })
        .get(
          "/battles/:id",
          ({ params, currentUser }) => ({
            id: params.id,
            ownerUserId: currentUser!.id,
            state: "scheduled" as const,
          }),
          {
            params: battleParams,
            response: {
              200: t.Object({
                id: t.String(),
                ownerUserId: t.String(),
                state: t.Literal("scheduled"),
              }),
              401: t.Object({
                code: t.Literal("UNAUTHORIZED"),
                message: t.String(),
              }),
              403: t.Object({
                code: t.Literal("FORBIDDEN"),
                message: t.String(),
              }),
            },
          },
        )
        .post(
          "/battles",
          ({ body, currentUser }) => ({
            battle: {
              id: body.id,
              ownerUserId: currentUser!.id,
              title: body.title,
              rounds: body.rounds,
            },
            created: true as const,
          }),
          {
            params: userScopedParams,
            body: t.Object({
              id: t.String({ minLength: 1 }),
              title: t.String({ minLength: 1 }),
              rounds: t.Integer({ minimum: 1 }),
            }),
            response: {
              200: t.Object({
                battle: t.Object({
                  id: t.String(),
                  ownerUserId: t.String(),
                  title: t.String(),
                  rounds: t.Integer(),
                }),
                created: t.Literal(true),
              }),
              401: t.Object({
                code: t.Literal("UNAUTHORIZED"),
                message: t.String(),
              }),
              403: t.Object({
                code: t.Literal("FORBIDDEN"),
                message: t.String(),
              }),
            },
          },
        ),
    );

export type App = ReturnType<typeof createApi>;
