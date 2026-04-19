import { Elysia, t } from "elysia";

export const createApi = () =>
  new Elysia({ prefix: "/api" })
    .get("/health", () => ({
      service: "backend",
      status: "ok" as const,
      version: 1,
    }))
    .get(
      "/battles/:id",
      ({ params }) => ({
        id: params.id,
        state: "scheduled" as const,
      }),
      {
        params: t.Object({
          id: t.String({ minLength: 1 }),
        }),
      },
    )
    .post(
      "/battles",
      ({ body }) => ({
        battle: {
          id: body.id,
          title: body.title,
          rounds: body.rounds,
        },
        created: true as const,
      }),
      {
        body: t.Object({
          id: t.String({ minLength: 1 }),
          title: t.String({ minLength: 1 }),
          rounds: t.Integer({ minimum: 1 }),
        }),
      },
    );

export type App = ReturnType<typeof createApi>;
